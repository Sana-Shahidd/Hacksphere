"""Conflict rules and rejection. Plain code, no model."""
import math

# Who may state or change each kind of fact. "other" senders may change nothing.
AUTHORITY = {
    "camp": {"district", "director", "village"},
    "separate_area": {"district", "director"},
    "families": {"district", "director", "village"},
    "family_size": {"district", "director", "village"},
    "operation": {"director", "district"},
    "ration": {"director", "district"},
    "price": {"supplier", "finance", "director"},
    "fund": {"donor", "finance", "director"},
    "vehicle": {"transport", "director"},
    "access": {"driver", "transport", "district", "village"},
    "cold_chain": {"medical", "director"},
    "doctor": {"medical", "director"},
    "volunteers": {"volunteer", "director"},
    "max_hours": {"volunteer", "director"},
    "shifts": {"volunteer", "director", "district"},
}
AREA = {"camp": "shelter", "families": "shelter", "price": "budget", "fund": "budget", "vehicle": "transport",
        "access": "transport", "doctor": "medical", "volunteers": "shifts", "shifts": "shifts"}

def num(x, default=0):
    try:
        v = float(x)
        return v if math.isfinite(v) and v >= 0 else default
    except (TypeError, ValueError):
        return default

def key(s):
    return str(s or "").strip().lower()

def check_proposal(p, view):
    """Return the rule a proposed action breaks, or None."""
    vehicles = view["vehicles"]
    name = key(p.get("vehicle"))
    match = [v for k, v in vehicles.items() if name and (name in k or k in name)]
    load = num(p.get("load_kg"))
    if not load and num(p.get("load_days")):
        load = view["families"] * view["ration"] * num(p["load_days"])
    if match and load:
        cap = max(num(v.get("capacity_kg")) for v in match)
        if load > cap:
            return f"vehicle weight limit: load about {load:,.0f} kg, '{p['vehicle']}' carries {cap:,.0f} kg per trip (msg {match[0]['src']})"
    camp = key(p.get("camp"))
    rule = view["access"].get(camp)
    if rule and name:
        only = [key(x) for x in rule.get("only_vehicles") or []]
        banned = [key(x) for x in rule.get("banned_vehicles") or []]
        if (only and not any(name in o or o in name for o in only)) or any(name in b or b in name for b in banned):
            return f"road access: '{p['vehicle']}' cannot reach {p['camp']} (msg {rule['src']})"
    pool, use = key(p.get("from_fund")), key(p.get("for"))
    if pool and use:
        for f in view["funds"].values():
            if (pool in key(f["name"]) or pool in f["covers"]) and use not in f["covers"]:
                return f"restricted funds: '{f['name']}' covers only {', '.join(f['covers'])}, not {use} (msg {f['src']})"
    return None

def resolve(messages):
    """messages: processed list in arrival order. Returns the facts in force, rejections and decisions."""
    view = {"camps": {}, "vehicles": {}, "funds": {}, "access": {}, "prices": {}, "areas": [], "unavailable": [],
            "doctors": {}, "cold_chain": False, "ration": 0, "family_size": 0, "families": 0, "days": 5,
            "start": None, "volunteers": 0, "max_hours": 24, "shifts": None, "unenforced": []}
    rejected, decisions, counts, proposals = [], [], {}, []
    ordered = sorted(enumerate(messages), key=lambda p: (str(p[1].get("date") or "9999"), p[0]))
    for _, m in ordered:
        mid, sender = m["id"], m.get("sender", "other")
        if not m.get("relevant") or not m.get("facts"):
            rejected.append({"msg": mid, "area": "reading", "reason": "Rule: only relief facts and constraints change the plan. This message states none (irrelevant)."})
            continue
        for f in m["facts"]:
            if not isinstance(f, dict):
                continue
            t = f.get("type")
            f = {**f, "src": mid}
            if t in ("camp", "vehicle", "fund"):
                f["name"] = str(f.get("name") or f"unnamed {t}")
            if t in AUTHORITY and sender not in AUTHORITY[t]:
                rejected.append({"msg": mid, "area": AREA.get(t, "reading"), "reason": f"Rule: authority. A '{sender}' sender cannot set '{t}' (allowed: {', '.join(sorted(AUTHORITY[t]))})."})
                continue
            if t in ("camp", "vehicle"):
                book = view["camps" if t == "camp" else "vehicles"]
                k = key(f.get("name"))
                book[k] = {**book.get(k, {}), **{a: b for a, b in f.items() if b is not None}}
            elif t == "fund":
                k = key(f.get("name"))
                f["covers"] = [key(c) for c in f.get("covers") or []]
                view["funds"][k] = f
            elif t == "price":
                item = f.get("item")
                old = view["prices"].get(item)
                if old and old["rs"] != num(f.get("rs")):
                    rejected.append({"msg": old["src"], "area": "budget", "reason": f"Rule: newest price wins. {item} Rs {old['rs']:,.0f} is out of date, replaced by msg {mid}."})
                view["prices"][item] = {"rs": num(f.get("rs")), "src": mid}
            elif t == "families":
                counts[sender] = (num(f.get("count")), mid)  # newest per sender
            elif t == "family_size":
                view["family_size"] = num(f.get("people"))
            elif t == "ration":
                view["ration"] = num(f.get("kg_per_family_day"))
            elif t == "operation":
                view["days"] = int(num(f.get("days"), 5)) or 5
                view["start"] = f.get("start") or view["start"]
            elif t == "separate_area":
                view["areas"] = [a for a in view["areas"] if key(a.get("group")) != key(f.get("group"))] + [f]
            elif t == "access":
                view["access"][key(f.get("camp"))] = f
            elif t == "cold_chain":
                view["cold_chain"] = mid
            elif t == "doctor":
                k = key(f.get("name"))
                view["doctors"][k] = {**view["doctors"].get(k, {}), **{a: b for a, b in f.items() if b is not None}}
            elif t == "volunteers":
                view["volunteers"] = int(num(f.get("count")))
            elif t == "max_hours":
                view["max_hours"] = num(f.get("hours"), 24)
            elif t == "shifts":
                view["shifts"] = {**(view["shifts"] or {}), **{a: b for a, b in f.items() if b is not None}}
            elif t == "unavailable":
                view["unavailable"].append(f)
            elif t == "proposal":
                proposals.append(f)
            else:
                view["unenforced"].append({"msg": mid, "area": f.get("area", "reading"), "rule": f.get("rule") or str(f)})
    if counts:
        value, src = max(counts.values())
        view["families"], view["families_src"] = int(value), src
        for v, s in counts.values():
            if s != src and v != value:
                rejected.append({"msg": s, "area": "shelter", "reason": f"Rule: when family counts disagree, plan on the higher one. {v:,.0f} is replaced by {value:,.0f} (msg {src})."})
        decisions.append(f"Families = {value:,.0f} (msg {src}; rule: higher count wins)")
    for item, p in view["prices"].items():
        decisions.append(f"Price {item} = Rs {p['rs']:,.0f} (msg {p['src']}; rule: newest price wins)")
    for p in proposals:  # checked last, against every fact in force
        broken = check_proposal(p, view)
        reason = f"Rule broken: {broken}" if broken else "Not applied: a proposed action does not change facts or rules; coordinator to confirm."
        rejected.append({"msg": p["src"], "area": "transport" if p.get("vehicle") else "budget", "reason": reason})
    return view, rejected, decisions
