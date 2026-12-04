"""One command for everything:  python relief.py <file.txt>
The same pipeline is exposed as run(text) for the web server (server.py)."""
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
    if os.path.exists(path) and kind == "UPDATE":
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


def run(text, mode="auto", out=OUT):
    """Read messages, resolve facts, plan, save everything to `out`. Returns the result dict.
    mode: "auto" (6+ messages = new operation), "new" (always start over), "update" (add to current)."""
    parts = split(text)
    if not parts:
        raise RunError("No messages found: the text is empty.")
    os.makedirs(out, exist_ok=True)
    path = os.path.join(out, "state.json")
    state = {"messages": [], "trace": [], "runs": [], "plan": None}
    update = {"new": False, "update": True}.get(mode, len(parts) < PACK_SIZE)
    if update:
        if not os.path.exists(path):
            update = False
        else:
            with open(path, encoding="utf-8") as f:
                state = json.load(f)
    seen = {m["text"] for m in state["messages"]}
    fresh = [p for p in parts if p not in seen]
    if not fresh:
        raise RunError("No new messages: these messages are already in the plan.")
    first_id = len(state["messages"]) + 1
    new = [{"id": first_id + i, "text": t} for i, t in enumerate(fresh)]
    view = resolve(state["messages"])[0]
    known = {"camps": [c["name"] for c in view["camps"].values()], "vehicles": [v["name"] for v in view["vehicles"].values()],
             "funds": [f["name"] for f in view["funds"].values()]}
    first_call = len(state["trace"])
    kind = "UPDATE" if update else "FULL RUN"
    try:
        read = llm.read_messages(new, known, state["trace"], timeout=25 if update else 55)
    except Exception as e:
        trace = save_failure(state, kind, first_call, out)
        raise RunError(f"MODEL ERROR: {e}\nThe last valid plan is unchanged.", trace)
    by_id = {str(r.get("id")): r for r in read if isinstance(r, dict)}
    for m in new:
        r = by_id.get(str(m["id"]), {})
        facts = r.get("facts") if isinstance(r.get("facts"), list) else []
        state["messages"].append({**m, "sender": str(r.get("sender", "other")).lower(), "date": r.get("date"),
                                  "relevant": bool(r.get("relevant")), "facts": facts, "live": update})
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
    for m in new:
        if str(m["id"]) not in by_id:
            rejected.append({"msg": m["id"], "area": "reading", "reason": "Model returned nothing for this message; coordinator must read it."})
    changes = []
    old = state["plan"]
    if update and old:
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
              "messages": state["messages"], "trace": state["trace"], "runs": state["runs"], "trace_text": full}
    write(out, {"trace.txt": full, "plan.json": json.dumps(plan, indent=1, ensure_ascii=False),
                "report.html": report.html(plan, state["trace"], rejected, decisions, state["messages"], changes, trace_txt),
                "state.json": json.dumps(state, ensure_ascii=False),
                "result.json": json.dumps(result, ensure_ascii=False)})
    return result


def main():
    if len(sys.argv) != 2:
        sys.exit("Usage: python relief.py <file.txt>")
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    with open(sys.argv[1], encoding="utf-8-sig", errors="replace") as f:
        text = f.read()
    try:
        result = run(text)
    except RunError as e:
        if e.trace_text:
            print(e.trace_text)
        sys.exit("\n" + str(e))
    print(result["trace_text"])
    print(f"\nSaved: {OUT}/report.html, {OUT}/trace.txt, {OUT}/plan.json")


if __name__ == "__main__":
    main()
