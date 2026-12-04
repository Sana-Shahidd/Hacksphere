"""Partner directory for collaboration: NGOs, welfare societies and hospitals, plus an outreach log.

Seed listings (fictional, marked demo) live in data/partners.json. Partners you add and every outreach you
log are kept in data/partners.local.json (git-ignored), so clearing an operation keeps them. Nothing here sends email or messages: the app opens
your own mail / WhatsApp / SMS app with the drafted text, and records that you did.
"""
import json, os, re, threading, time, uuid

ROOT = os.path.dirname(os.path.abspath(__file__))
SEED = os.path.join(ROOT, "data", "partners.json")
STORE = os.path.join(ROOT, "data", "partners.local.json")  # your additions + outreach log (git-ignored)
KINDS = ("ngo", "welfare", "hospital")
SERVICES = ("food", "shelter", "water", "medical", "trauma", "maternity", "women_children", "cold_chain",
            "blood", "ambulance", "transport", "volunteers")
CHANNELS = ("email", "whatsapp", "sms", "copy")
STATUSES = ("drafted", "sent", "replied", "agreed", "declined")
_lock = threading.Lock()


class PartnerError(ValueError):
    pass


def _load():
    if os.path.exists(STORE):
        with open(STORE, encoding="utf-8") as f:
            return json.load(f)
    with open(SEED, encoding="utf-8") as f:
        return {"partners": json.load(f), "outreach": []}


def _save(data):
    os.makedirs(os.path.dirname(STORE), exist_ok=True)
    tmp = STORE + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
    os.replace(tmp, STORE)


def get_all():
    with _lock:
        return _load()


def _clean(s, limit=300):
    return re.sub(r"\s+", " ", str(s or "")).strip()[:limit]


def add_partner(p):
    name = _clean(p.get("name"), 120)
    kind = p.get("kind")
    if not name:
        raise PartnerError("Name is required.")
    if kind not in KINDS:
        raise PartnerError(f"Type must be one of: {', '.join(KINDS)}.")
    email = _clean(p.get("email"), 160)
    phone = _clean(p.get("phone"), 40)
    if email and not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email):
        raise PartnerError("That email address does not look right.")
    if phone and not re.fullmatch(r"\+?[\d\s\-()]{7,20}", phone):
        raise PartnerError("Phone numbers may use digits, spaces, dashes and a leading +.")
    if not email and not phone:
        raise PartnerError("Give at least an email or a phone number.")
    services = [s for s in p.get("services") or [] if s in SERVICES]
    beds = p.get("beds")
    entry = {
        "id": "p-" + uuid.uuid4().hex[:10], "name": name, "kind": kind,
        "city": _clean(p.get("city"), 60), "province": _clean(p.get("province"), 60), "services": services,
        "contact_person": _clean(p.get("contact_person"), 80), "email": email, "phone": phone,
        "whatsapp": _clean(p.get("whatsapp"), 40) or phone, "notes": _clean(p.get("notes"), 400), "demo": False,
    }
    if kind == "hospital" and str(beds or "").isdigit():
        entry["beds"] = int(beds)
    with _lock:
        data = _load()
        data["partners"].append(entry)
        _save(data)
    return entry


def remove_partner(pid):
    with _lock:
        data = _load()
        before = len(data["partners"])
        data["partners"] = [p for p in data["partners"] if p["id"] != pid]
        if len(data["partners"]) == before:
            raise PartnerError("Partner not found.")
        _save(data)
    return {"removed": pid}


def log_outreach(pid, channel, subject, body):
    if channel not in CHANNELS:
        raise PartnerError(f"Channel must be one of: {', '.join(CHANNELS)}.")
    with _lock:
        data = _load()
        partner = next((p for p in data["partners"] if p["id"] == pid), None)
        if not partner:
            raise PartnerError("Partner not found.")
        entry = {"id": "o-" + uuid.uuid4().hex[:10], "partner_id": pid, "partner": partner["name"], "channel": channel,
                 "subject": _clean(subject, 200), "body": str(body or "")[:4000], "status": "sent" if channel != "copy" else "drafted",
                 "at": time.strftime("%Y-%m-%d %H:%M")}
        data["outreach"].insert(0, entry)
        _save(data)
    return entry


def set_status(oid, status):
    if status not in STATUSES:
        raise PartnerError(f"Status must be one of: {', '.join(STATUSES)}.")
    with _lock:
        data = _load()
        entry = next((o for o in data["outreach"] if o["id"] == oid), None)
        if not entry:
            raise PartnerError("Outreach entry not found.")
        entry["status"] = status
        _save(data)
    return entry


def reset_demo():
    """Forget local additions and outreach; go back to the demo seed."""
    with _lock:
        if os.path.exists(STORE):
            os.remove(STORE)
        return _load()
