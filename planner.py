"""Five-day plan and validation. Plain arithmetic, no model."""
import math, datetime as dt
from itertools import combinations_with_replacement
from rules import key, num

PRIORITY = "Priority when short: medicine run first, then food, then shelter; larger camps first."

def same(a, names):
    return any(a in key(n) or key(n) in a for n in names if key(n))

def can_reach(view, vehicle, camp):
    r = view["access"].get(camp)
    if not r:
        return True
    only = r.get("only_vehicles") or []
    return (not only or same(vehicle, only)) and not same(vehicle, r.get("banned_vehicles") or [])

def off(view, what, name, date):
    return any(u.get("what") == what and same(name, [u.get("name")]) and (not u.get("dates") or date in u["dates"])
               for u in view["unavailable"])

def cheapest(load, options, max_trips=4):
    """Lowest-cost set of trips that carries the load."""
    best = None
    for n in range(1, max_trips + 1):
        for combo in combinations_with_replacement(options, n):
            if sum(num(v.get("capacity_kg")) for _, v in combo) >= load:
                cost = sum(num(v.get("rs_per_trip")) for _, v in combo)
                if best is None or cost < best[0]:
                    best = (cost, combo)
    return best

def clock(h):
    return f"{int(h) % 24:02d}:{int(round(h % 1 * 60)):02d}"

def hours(s, default):
    try:
        h, m = str(s).split(":")
        return int(h) + int(m) / 60
    except ValueError:
        return default

def make_plan(view):
    problems, days = [], []
    size, fam = view["family_size"], view["families"]
    for label, value in [("family count", fam), ("family size", size), ("camps", len(view["camps"])), ("ration per family", view["ration"])]:
        if not value:
            problems.append(f"MISSING FACT: {label} not found in the messages")
    try:
        start = dt.date.fromisoformat(view["start"])
    except (TypeError, ValueError):
        start = None
        problems.append("MISSING FACT: operation start date")
    funds = {k: {**f, "spent": 0.0} for k, f in view["funds"].items()}
    price = {k: p["rs"] for k, p in view["prices"].items()}
    for item in ("ration_kg", "bedding_family", "medicine_person"):
        if item not in price:
            problems.append(f"MISSING FACT: price of {item}")
    bedded, medicated = {}, {}

    def pay(use, units, unit_cost, date):
        """Buy up to `units` whole units from funds that cover `use` and are released by `date`."""
        bought, spent = 0, 0
        for f in funds.values():
            if use not in f["covers"]:
                continue  # money never crosses pools
            released = num(f.get("amount"))
            if f.get("releases") and date:
                released = sum(num(r.get("amount")) for r in f["releases"] if str(r.get("date")) <= date)
            room = max(0, released - f["spent"])
            take = units - bought if not unit_cost else min(units - bought, int(room // unit_cost))
            f["spent"] += take * unit_cost
            spent += take * unit_cost
            bought += take
        return bought, spent

    for d in range(view["days"]):
        date = (start + dt.timedelta(d)).isoformat() if start else ""
        day = {"day": d + 1, "date": date, "shelter": [], "food": [], "transport": [], "medical": [], "budget": [], "shifts": []}
        camps = [(k, c) for k, c in view["camps"].items() if not off(view, "camp", k, date)]
        # Unrestricted camps fill first, then larger ones.
        camps.sort(key=lambda p: (p[0] in view["access"], -num(p[1].get("capacity_people"))))
        left, placed = fam, []
        for k, c in camps:
            n = min(left, int(num(c.get("capacity_people")) // size)) if size else 0
            left -= n
            people = int(n * size)
            row = {"camp": c["name"], "families": n, "people": people, "capacity": int(num(c.get("capacity_people"))), "msg": c["src"]}
            for a in view["areas"]:
                share = num(a.get("share"))
                row[f"separate area: {a.get('group')}"] = math.ceil(people * share) if share else "required"
            day["shelter"].append(row)
            if n:
                placed.append((k, c, n, people))
        if left:
            problems.append(f"Day {d+1}: SHORTFALL shelter, {left} families have no camp space")
        placed.sort(key=lambda p: -p[2])

        vehicles = [(k, v) for k, v in view["vehicles"].items() if not off(view, "vehicle", k, date)]
        spend = {"food": 0, "medical": 0, "shelter": 0, "transport": 0}

        # Medical first. One powered vehicle makes one round of the camps it can reach.
        cold = [(k, v) for k, v in vehicles if v.get("powered_cold_box")]
        carriers = cold if view["cold_chain"] else vehicles
        run = None
        if carriers:
            run = max(carriers, key=lambda p: (sum(can_reach(view, p[0], c[0]) for c in placed), -num(p[1].get("rs_per_trip"))))
            reach = [c[1]["name"] for c in placed if can_reach(view, run[0], c[0])]
            if reach:
                _, cost = pay("transport", 1, num(run[1].get("rs_per_trip")), date)
                if _:
                    spend["transport"] += cost
                    day["transport"].append({"vehicle": run[1]["name"], "to": ", ".join(reach), "carries": "medicines", "kg": "-", "rs": cost, "msg": run[1]["src"]})
                else:
                    problems.append(f"Day {d+1}: SHORTFALL transport money for the medicine run")
                    run = None
        for k, c, n, people in placed:
            want = people - medicated.get(k, 0)  # medicine pack: once per person
            got, cost = pay("medical", max(0, want), price.get("medicine_person", 0), date) if "medicine_person" in price else (0, 0)
            medicated[k] = medicated.get(k, 0) + got
            spend["medical"] += cost
            reachable = bool(run) and can_reach(view, run[0], k)
            note = "delivered by " + run[1]["name"] if reachable else "NOT DELIVERABLE: no suitable vehicle reaches this camp"
            day["medical"].append({"camp": c["name"], "new packs": got, "rs": cost, "cold-chain": note})
            if got < want:
                problems.append(f"Day {d+1}: SHORTFALL medicine for {want-got} people at {c['name']}")
            if view["cold_chain"] and not reachable:
                problems.append(f"Day {d+1}: {c['name']} cannot get cold-chain medicine (msg {view['cold_chain']}); refer patients to a reachable camp")

        # Food, then the trips that carry it.
        for k, c, n, people in placed:
            want_kg = n * view["ration"]
            options = [(vk, v) for vk, v in vehicles if can_reach(view, vk, k)]
            trip = cheapest(want_kg, options) if want_kg else None
            if want_kg and not trip:
                problems.append(f"Day {d+1}: SHORTFALL no vehicle can carry food to {c['name']}")
                continue
            kg_price = price.get("ration_kg", 0)
            transport_ok = bool(trip) and pay("transport", 1, trip[0], date)[0]
            if trip and not transport_ok:
                problems.append(f"Day {d+1}: SHORTFALL transport money for {c['name']}")
                continue
            got, cost = pay("food", int(want_kg), kg_price, date) if kg_price else (0, 0)
            spend["food"] += cost
            day["food"].append({"camp": c["name"], "families": n, "kg": got, "needed kg": want_kg, "rs": cost})
            if got < int(want_kg):
                problems.append(f"Day {d+1}: SHORTFALL {want_kg-got:,.0f} kg food at {c['name']} (released funds)")
            if trip:
                spend["transport"] += trip[0]
                remaining = got
                for vk, v in trip[1]:
                    kg = min(remaining, num(v.get("capacity_kg")))
                    remaining -= kg
                    day["transport"].append({"vehicle": v["name"], "to": c["name"], "carries": "food", "kg": kg, "rs": num(v.get("rs_per_trip")), "msg": v["src"]})

        # Bedding: once per family.
        for k, c, n, people in placed:
            want = max(0, n - bedded.get(k, 0))
            got, cost = pay("shelter", want, price.get("bedding_family", 0), date) if "bedding_family" in price else (0, 0)
            bedded[k] = bedded.get(k, 0) + got
            spend["shelter"] += cost
            if got < want:
                problems.append(f"Day {d+1}: SHORTFALL bedding for {want-got} families at {c['name']}")

        # Volunteer shifts and doctor hours.
        s = view["shifts"]
        if s:
            length, count = num(s.get("hours")), int(num(s.get("per_day"), 1))
            need = int(num(s.get("min_per_camp")))
            per_person = int(view["max_hours"] // length) if length else 0
            pool = view["volunteers"]
            if per_person < 1:
                problems.append(f"Day {d+1}: shift length exceeds the maximum hours per volunteer")
                pool = 0
            used, next_id = {}, 0
            for i in range(count):
                begin = hours(s.get("start"), 8) + i * length
                busy = set()
                for k, c, n, people in placed:
                    ids = []
                    while len(ids) < need and pool:
                        free = [v for v in range(1, pool + 1) if used.get(v, 0) < per_person and v not in busy]
                        if not free:
                            break
                        v = min(free, key=lambda x: used.get(x, 0))
                        ids.append(v)
                        busy.add(v)
                        used[v] = used.get(v, 0) + 1
                    day["shifts"].append({"time": f"{clock(begin)}-{clock(begin+length)}", "camp": c["name"], "who": ", ".join(f"V{v}" for v in ids), "assigned": len(ids), "needed": need})
                    if len(ids) < need:
                        problems.append(f"Day {d+1}: SHORTFALL {need-len(ids)} volunteers at {c['name']} from {clock(begin)}")
        else:
            problems.append(f"Day {d+1}: MISSING FACT: shift rules")
        for dk, doc in view["doctors"].items():
            if off(view, "doctor", dk, date) or not placed:
                continue
            a = hours(doc.get("from"), hours((s or {}).get("start"), 8))
            b = hours(doc.get("until"), a + 8)
            slot = (b - a) / len(placed)
            for i, (k, c, n, people) in enumerate(placed):
                day["shifts"].append({"time": f"{clock(a+i*slot)}-{clock(a+(i+1)*slot)}", "camp": c["name"], "who": doc.get("name"), "assigned": "doctor", "needed": f"until {clock(b)} (msg {doc['src']})"})

        for use, rs in spend.items():
            day["budget"].append({"use": use, "spent today": rs})
        days.append(day)

    ledger = [{"fund": f["name"], "covers": ", ".join(f["covers"]), "amount": num(f.get("amount")), "spent": f["spent"],
               "left": num(f.get("amount")) - f["spent"], "msg": f["src"]} for f in funds.values()]
    total_kg = sum(r["kg"] for d in days for r in d["food"])
    truck = max((num(v.get("capacity_kg")) for v in view["vehicles"].values()), default=0)
    figures = {"families": fam, "people": int(fam * size), "ration kg per day": fam * view["ration"],
               "ration kg planned": total_kg, "largest-vehicle loads for that total": math.ceil(total_kg / truck) if truck else 0,
               "vehicle trips per day": len(days[0]["transport"]) if days else 0}
    return {"figures": figures, "days": days, "funds": ledger, "problems": problems,
            "unenforced": view["unenforced"], "checks": validate(view, days, ledger), "priority": PRIORITY}

def validate(view, days, ledger):
    trips = [t for d in days for t in d["transport"]]
    names = {key(v["name"]): k for k, v in view["vehicles"].items()}
    camp_keys = {c["name"]: k for k, c in view["camps"].items()}
    checks = {
        "Camp capacity kept": all(r["people"] <= r["capacity"] for d in days for r in d["shelter"]),
        "No fund overspent": all(f["left"] >= -0.01 for f in ledger),
        "Vehicle weight limits kept": all(t["kg"] == "-" or t["kg"] <= num(view["vehicles"][names[key(t["vehicle"])]].get("capacity_kg")) for t in trips),
        "Road restrictions kept": all(can_reach(view, names[key(t["vehicle"])], camp_keys[c]) for t in trips for c in t["to"].split(", ") if c in camp_keys),
        "Medicines in powered cold box": not view["cold_chain"] or all(view["vehicles"][names[key(t["vehicle"])]].get("powered_cold_box") for t in trips if t["carries"] == "medicines"),
        "Volunteer daily hours kept": all(
            list(w for r in d["shifts"] if r["assigned"] != "doctor" for w in r["who"].split(", ")).count(v) * num((view["shifts"] or {}).get("hours")) <= view["max_hours"]
            for d in days for v in {w for r in d["shifts"] if r["assigned"] != "doctor" for w in r["who"].split(", ") if w}),
    }
    return checks
