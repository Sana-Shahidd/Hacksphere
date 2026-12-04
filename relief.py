"""One command for everything:  python relief.py <file.txt>
The same pipeline is exposed as run(text) and edit_message(id, text) for the web server (server.py)."""
import json, os, re, sys
import llm, report
from rules import resolve
from planner import make_plan

OUT = "out"
PACK_SIZE = 6  # a file with this many messages or more starts a new operation; fewer is an update


class RunError(Exception):
    """A run that failed. `trace_text` holds the trace saved for the coordinator."""
    def __init__(self, message, trace_text=""):
        super().__init__(message)
        self.trace_text = trace_text


def split(text):
    """Split into messages: entries numbered 1, 2, 3..., else blank-line blocks, else lines."""
    text = text.replace("\r\n", "\n").strip()
    starts, expected = [], 1
    for m in re.finditer(r"(?m)^[ \t]*(\d{1,3})(?:[.):|]|[ \t])", text):
        if int(m.group(1)) == expected:
            starts.append(m.start())
            expected += 1
    if len(starts) > 1:
        parts = [text[a:b] for a, b in zip(starts, starts[1:] + [len(text)])]
    else:
        parts = re.split(r"\n\s*\n", text)
        if len(parts) == 1:
            parts = text.split("\n")
    return [p.strip() for p in parts if p.strip()]


def write(out, files):
    for name, content in files.items():
        with open(os.path.join(out, name), "w", encoding="utf-8") as f:
            f.write(content)


def save_failure(state, kind, first_call, out):
    """Failed calls stay in the trace; messages and plan are left as they were. Returns the trace text."""
    path = os.path.join(out, "state.json")
    old = {"messages": [], "trace": [], "runs": [], "plan": None}
    if os.path.exists(path) and kind != "FULL RUN":
        with open(path, encoding="utf-8") as f:
            old = json.load(f)
    old["trace"] = state["trace"]
    old["runs"] = old["runs"] + [(kind + " FAILED", first_call, len(state["trace"]))]
    plan = old["plan"] or {"priority": "", "problems": [], "unenforced": [], "checks": {}}
    text = report.trace_text(old["trace"], old["runs"], [], [], plan)
    files = {"state.json": json.dumps(old), "trace.txt": text}
    result_path = os.path.join(out, "result.json")
    if os.path.exists(result_path):
        with open(result_path, encoding="utf-8") as f:
            result = json.load(f)
        result.update(trace=old["trace"], runs=old["runs"])
        files["result.json"] = json.dumps(result, ensure_ascii=False)
    write(out, files)
    return text


def load_result(out=OUT):
    """The last saved result, or None if nothing has been planned yet."""
    path = os.path.join(out, "result.json")
    if not os.path.exists(path):
        return None
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def _load_state(out):
    path = os.path.join(out, "state.json")
    if not os.path.exists(path):
        return None
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def _known(state):
    view = resolve(state["messages"])[0]
    return {"camps": [c["name"] for c in view["camps"].values()], "vehicles": [v["name"] for v in view["vehicles"].values()],
            "funds": [f["name"] for f in view["funds"].values()]}


def _read(state, new, kind, out, provider):
    """Send `new` messages to the model. On failure the trace is saved and RunError raised."""
    first_call = len(state["trace"])
    try:
        read, info = llm.read_messages(new, _known(state), state["trace"], timeout=25 if kind != "FULL RUN" else 55, provider=provider)
    except Exception as e:
        trace = save_failure(state, kind, first_call, out)
        raise RunError(f"MODEL ERROR: {e}\nThe last valid plan is unchanged.", trace)
    return {str(r.get("id")): r for r in read if isinstance(r, dict)}, info, first_call


def _apply(m, r, live):
    """Copy what the model read for one message onto the stored message."""
    facts = r.get("facts") if isinstance(r.get("facts"), list) else []
    m.update(sender=str(r.get("sender", "other")).lower(), date=r.get("date"), relevant=bool(r.get("relevant")), facts=facts, live=live)


def _finish(state, kind, first_call, read_ids, by_id, info, out, compare):
    """Resolve facts, plan, compare with the old plan, and save every output file."""
    # Live messages are always newer than the pack, whatever date they carry.
    for m in state["messages"]:
        if m.get("live"):
            m["date"] = None
    try:
        view, rejected, decisions = resolve(state["messages"])
        plan = make_plan(view)
    except Exception as e:
        trace = save_failure(state, kind, first_call, out)
        raise RunError(f"BAD MODEL OUTPUT ({type(e).__name__}: {e}). The last valid plan is unchanged.", trace)
    for mid in read_ids:
        if str(mid) not in by_id:
            rejected.append({"msg": mid, "area": "reading", "reason": "Model returned nothing for this message; coordinator must read it."})
    changes = []
    old = state["plan"]
    if compare and old:
        for k, v in plan["figures"].items():
            if old["figures"].get(k) != v:
                changes.append(f"{k}: {old['figures'].get(k)} -> {v}")
        for area in report.AREAS:
            if [d[area] for d in old["days"]] != json.loads(json.dumps([d[area] for d in plan["days"]])):
                changes.append(f"{area} plan changed")
        changes = changes or ["No change to the plan (see Rejected for the reason)."]
    state["plan"] = plan
    state["runs"].append((kind, first_call, len(state["trace"])))
    trace_txt = report.trace_text(state["trace"], state["runs"], rejected, decisions, plan)
    summary = ["", "=== PLAN", *[f"{k}: {v:,.0f}" for k, v in plan["figures"].items()]]
    for d in plan["days"]:
        summary.append(f"\n--- Day {d['day']} {d['date']}")
        for area in report.AREAS:
            summary.append(f"  [{area}]")
            summary += ["    " + ", ".join(f"{k}={v}" for k, v in row.items()) for row in d[area]]
    if changes:
        summary += ["", "=== CHANGES", *changes]
    full = trace_txt + "\n" + "\n".join(summary)
    result = {"kind": kind, "plan": plan, "rejected": rejected, "decisions": decisions, "changes": changes,
              "messages": state["messages"], "trace": state["trace"], "runs": state["runs"], "trace_text": full,
              "answered_by": info}
    write(out, {"trace.txt": full, "plan.json": json.dumps(plan, indent=1, ensure_ascii=False),
                "report.html": report.html(plan, state["trace"], rejected, decisions, state["messages"], changes, trace_txt),
                "state.json": json.dumps(state, ensure_ascii=False),
                "result.json": json.dumps(result, ensure_ascii=False)})
    return result


def run(text, mode="auto", out=OUT, provider="groq"):
    """Read messages, resolve facts, plan, save everything to `out`. Returns the result dict.
    mode: "auto" (6+ messages = new operation), "new" (always start over), "update" (add to current)."""
    parts = split(text)
    if not parts:
        raise RunError("No messages found: the text is empty.")
    os.makedirs(out, exist_ok=True)
    state = {"messages": [], "trace": [], "runs": [], "plan": None}
    update = {"new": False, "update": True}.get(mode, len(parts) < PACK_SIZE)
    if update:
        saved = _load_state(out)
        if saved is None:
            update = False
        else:
            state = saved
    seen = {m["text"] for m in state["messages"]}
    fresh = [p for p in parts if p not in seen]
    if not fresh:
        raise RunError("No new messages: these messages are already in the plan.")
    first_id = len(state["messages"]) + 1
    new = [{"id": first_id + i, "text": t} for i, t in enumerate(fresh)]
    kind = "UPDATE" if update else "FULL RUN"
    by_id, info, first_call = _read(state, new, kind, out, provider)
    for m in new:
        msg = dict(m)
        _apply(msg, by_id.get(str(m["id"]), {}), live=update)
        state["messages"].append(msg)
    return _finish(state, kind, first_call, [m["id"] for m in new], by_id, info, out, compare=update)


def edit_message(msg_id, text, out=OUT, provider="groq"):
    """Replace one message's text, re-read only that message, and re-plan. Other messages keep their facts."""
    text = text.strip()
    if not text:
        raise RunError("The edited message is empty.")
    state = _load_state(out)
    if state is None:
        raise RunError("There is no plan to edit yet.")
    msg = next((m for m in state["messages"] if m["id"] == msg_id), None)
    if msg is None:
        raise RunError(f"Message {msg_id} was not found.")
    if msg["text"] == text:
        raise RunError("The message text did not change.")
    by_id, info, first_call = _read(state, [{"id": msg_id, "text": text}], "EDIT", out, provider)
    msg["text"], msg["edited"] = text, True
    _apply(msg, by_id.get(str(msg_id), {}), live=msg.get("live", False))
    return _finish(state, "EDIT", first_call, [msg_id], by_id, info, out, compare=True)


def main():
    if len(sys.argv) != 2:
        sys.exit("Usage: python relief.py <file.txt>")
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    with open(sys.argv[1], encoding="utf-8-sig", errors="replace") as f:
        text = f.read()
    try:
        result = run(text, provider=os.environ.get("LLM_PROVIDER", "groq"))
    except RunError as e:
        if e.trace_text:
            print(e.trace_text)
        sys.exit("\n" + str(e))
    print(result["trace_text"])
    print(f"\nSaved: {OUT}/report.html, {OUT}/trace.txt, {OUT}/plan.json")


if __name__ == "__main__":
    main()
