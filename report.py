"""Terminal output, saved trace and one self-contained HTML page."""
from html import escape

AREAS = ["shelter", "food", "transport", "medical", "budget", "shifts"]

def usage(c):
    u = c["usage"] or {}
    return u.get("prompt_tokens"), u.get("completion_tokens"), u.get("total_tokens")

def total(calls):
    values = [usage(c)[2] for c in calls]
    text = f"{sum(v for v in values if v is not None)}"
    missing = sum(v is None for v in values)
    return text + (f" ({missing} call(s) reported no token count)" if missing else "")

def show(v):
    return "not reported" if v is None else v

def trace_text(trace, runs, rejected, decisions, plan):
    out = []
    for c in trace:
        i, o, t = usage(c)
        out += [f"=== CALL {c['n']} | model: {c['model']} | area: {c['area']}", "INPUT:", c["input"], "OUTPUT:", c["output"],
                f"TOKENS: input={show(i)} output={show(o)} total={show(t)}", ""]
    out += ["=== DECISIONS", *decisions, plan["priority"], "", "=== REJECTED"]
    out += [f"msg {r['msg']} [{r['area']}]: {r['reason']}" for r in rejected] or ["none"]
    out += ["", "=== WARNINGS", *plan["problems"], *[f"NOT ENFORCED (coordinator must check), msg {u['msg']}: {u['rule']}" for u in plan["unenforced"]],
            "", "=== CHECKS", *[f"{'PASS' if ok else 'FAIL'}: {name}" for name, ok in plan["checks"].items()], "", "=== TOKEN TOTALS"]
    for n, (kind, first, last) in enumerate(runs):
        out.append(f"{kind} (run {n+1}): {total(trace[first:last])}")
    out.append(f"ALL CALLS TOTAL: {total(trace)}")
    return "\n".join(out)

def table(rows):
    if not rows:
        return "<p>Nothing planned.</p>"
    cols = list(dict.fromkeys(k for r in rows for k in r))
    head = "".join(f"<th>{escape(str(c))}</th>" for c in cols)
    body = "".join("<tr>" + "".join(f"<td>{escape(str(r.get(c, '')))}</td>" for c in cols) + "</tr>" for r in rows)
    return f"<div class=s><table><tr>{head}</tr>{body}</table></div>"

def html(plan, trace, rejected, decisions, messages, changes, trace_txt):
    e = lambda x: escape(str(x))
    tabs = ["overview", *AREAS, "rejected", "trace"]
    key_figs = "".join(f"<div class=k><b>{v:,.0f}</b>{e(k)}</div>" for k, v in plan["figures"].items())
    items = lambda xs, cls="": "".join(f"<li class='{cls}'>{e(x)}</li>" for x in xs)
    views = {"overview": f"<div class=g>{key_figs}</div>"
             + (f"<h3>Changed in the last update</h3><ul>{items(changes)}</ul>" if changes else "")
             + f"<h3>Checks</h3><ul>{''.join(f'<li class={chr(103) if ok else chr(98)}>' + ('PASS' if ok else 'FAIL') + ': ' + e(n) + '</li>' for n, ok in plan['checks'].items())}</ul>"
             + f"<h3>Warnings</h3><ul>{items(plan['problems'], 'b')}</ul>"
             + "<ul>" + items([f"Not enforced (check by hand), msg {u['msg']}: {u['rule']}" for u in plan["unenforced"]], "b") + "</ul>"
             + f"<h3>Decisions</h3><ul>{items(decisions + [plan['priority']])}</ul>"}
    for a in AREAS:
        views[a] = "".join(f"<h3>Day {d['day']} {e(d['date'])}</h3>{table(d[a])}" for d in plan["days"])
    views["budget"] = "<h3>Fund balances</h3>" + table(plan["funds"]) + views["budget"]
    text_of = {m["id"]: m["text"] for m in messages}
    views["rejected"] = table([{"msg": r["msg"], "message": text_of.get(r["msg"], ""), "why": r["reason"]} for r in rejected])
    views["trace"] = "".join(
        f"<details><summary>#{c['n']} {e(c['model'])} | {e(c['area'])} | tokens in {show(usage(c)[0])}, out {show(usage(c)[1])}, total {show(usage(c)[2])}</summary><h4>Input</h4><pre>{e(c['input'])}</pre><h4>Output</h4><pre>{e(c['output'])}</pre></details>"
        for c in trace) + f"<p><b>Total tokens: {e(total(trace))}</b></p><details><summary>Full text trace</summary><pre>{e(trace_txt)}</pre></details>"
    nav = "".join(f"<button onclick=\"show('{t}')\" id=b-{t}>{t.title()}</button>" for t in tabs)
    body = "".join(f"<section id={t}><h2>{t.title()}</h2>{views[t]}</section>" for t in tabs)
    return f"""<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Relief Plan</title>
<style>body{{font:15px system-ui;margin:auto;max-width:1000px;padding:16px;background:#f5f7f6}}button{{margin:3px;padding:8px 12px;border:1px solid #14614a;border-radius:6px;background:#fff;cursor:pointer}}button.on{{background:#14614a;color:#fff}}
section{{display:none}}table{{border-collapse:collapse;background:#fff;width:100%}}td,th{{border:1px solid #ccd5d1;padding:6px;text-align:left}}.s{{overflow-x:auto}}pre{{white-space:pre-wrap;word-break:break-word;background:#fff;padding:10px}}
.g{{display:flex;flex-wrap:wrap;gap:8px}}.k{{background:#fff;padding:12px;border-radius:8px;min-width:140px}}.k b{{display:block;font-size:24px}}li.g{{display:list-item;color:#0b6b35}}li.b{{color:#b3261e}}</style>
<h1>Flood Relief Plan</h1><nav>{nav}</nav>{body}
<script>function show(t){{document.querySelectorAll('section').forEach(s=>s.style.display=s.id==t?'block':'none');document.querySelectorAll('nav button').forEach(b=>b.className=b.id=='b-'+t?'on':'')}}show('overview')</script>"""
