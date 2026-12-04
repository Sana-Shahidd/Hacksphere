import { useEffect, useMemo, useRef, useState } from "react";
import { addPartner, getPartners, logOutreach, removePartner, resetPartners, setOutreachStatus } from "../api";
import { fig } from "../derive";
import { num } from "../format";
import { useI18n, type T } from "../i18n";
import { SERVICES, type Channel, type OutreachStatus, type Partner, type PartnerData, type PartnerKind, type Result, type Service } from "../types";

/* ---------- What the plan is short of, as partner services ---------- */
const NEED_RULES: [RegExp, Service[]][] = [
  [/medicine|cold.?chain|doctor|patients/i, ["medical", "cold_chain"]],
  [/bedding|camp space|shelter/i, ["shelter"]],
  [/food|ration/i, ["food"]],
  [/vehicle|transport|truck|road/i, ["transport"]],
  [/volunteer|shift/i, ["volunteers"]],
  [/water/i, ["water"]],
];

function planNeeds(r: Result | null): { services: Service[]; lines: string[] } {
  if (!r) return { services: [], lines: [] };
  const lines = [...new Set(r.plan.problems.map((p) => p.replace(/^Day \d+: /, "").replace(/^SHORTFALL /, "")))];
  const services = new Set<Service>();
  for (const line of lines) for (const [re, s] of NEED_RULES) if (re.test(line)) s.forEach((x) => services.add(x));
  return { services: [...services], lines };
}

const digits = (s: string) => s.replace(/[^\d]/g, "");

function draft(t: T, r: Result | null, p: Partner, sender: string, needs: { services: Service[]; lines: string[] }) {
  const services = p.services.map((s) => t(`s_${s}`).toLowerCase()).join(", ");
  const contact = p.contact_person || p.name;
  const signer = sender.trim() || "—";
  if (!r) return { subject: t("tpl_subject", { families: "—" }), body: t("tpl_noplan", { contact, org: p.name, services, sender: signer }) };
  const relevant = needs.lines.filter((l) => NEED_RULES.some(([re, s]) => re.test(l) && s.some((x) => p.services.includes(x))));
  const chosen = (relevant.length ? relevant : needs.lines).slice(0, 4);
  const days = r.plan.days;
  return {
    subject: t("tpl_subject", { families: num(fig(r, "families")) }),
    body: t("tpl_body", {
      contact, org: p.name, services, sender: signer,
      families: num(fig(r, "families")), people: num(fig(r, "people")), days: days.length,
      dates: days.length ? t("tpl_dates", { from: days[0].date, to: days[days.length - 1].date }) : "",
      needs: chosen.length ? chosen.map((l) => `- ${l}`).join("\n") : t("tpl_none"),
    }),
  };
}

/* ---------- Contact composer (dialog) ---------- */
function Composer({ p, r, needs, onClose, onLogged }: {
  p: Partner; r: Result | null; needs: { services: Service[]; lines: string[] };
  onClose: () => void; onLogged: () => void;
}) {
  const { t, lang } = useI18n();
  const ref = useRef<HTMLDialogElement>(null);
  const [channel, setChannel] = useState<Exclude<Channel, "copy">>(p.email ? "email" : "whatsapp");
  const [sender, setSender] = useState(() => { try { return localStorage.getItem("relief-sender") ?? ""; } catch { return ""; } });
  const initial = useMemo(() => draft(t, r, p, sender, needs), [lang]); // eslint-disable-line react-hooks/exhaustive-deps
  const [subject, setSubject] = useState(initial.subject);
  const [body, setBody] = useState(initial.body);
  const [copied, setCopied] = useState(false);

  useEffect(() => { ref.current?.showModal(); }, []);
  useEffect(() => { try { localStorage.setItem("relief-sender", sender); } catch { /* ignore */ } }, [sender]);
  // Keep the signature line in step with the sender field.
  useEffect(() => { setBody((b) => b.replace(/\n[^\n]*$/, `\n${sender.trim() || "—"}`)); }, [sender]);

  const phone = digits(channel === "whatsapp" ? p.whatsapp || p.phone : p.phone);
  const href = channel === "email"
    ? (p.email ? `mailto:${p.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}` : "")
    : channel === "whatsapp"
      ? (phone ? `https://wa.me/${phone}?text=${encodeURIComponent(body)}` : "")
      : (phone ? `sms:+${phone}?body=${encodeURIComponent(body)}` : "");

  async function send() {
    if (!href) return;
    await logOutreach(p.id, channel, channel === "email" ? subject : "", body).catch(() => undefined);
    onLogged();
    window.open(href, channel === "whatsapp" ? "_blank" : "_self", "noopener");
  }

  async function copy() {
    await navigator.clipboard?.writeText(channel === "email" ? `${subject}\n\n${body}` : body).catch(() => undefined);
    await logOutreach(p.id, "copy", subject, body).catch(() => undefined);
    onLogged();
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <dialog ref={ref} className="pt-dialog" onClose={onClose} onCancel={onClose} aria-labelledby="cTitle">
      <form method="dialog" className="pt-dialog-body" onSubmit={(e) => e.preventDefault()}>
        <div className="pt-dialog-head">
          <h2 id="cTitle">{t("c_title", { name: p.name })}</h2>
          <button type="button" className="icon-close" onClick={() => ref.current?.close()} aria-label={t("cancel")}>×</button>
        </div>
        <div className="seg" role="tablist">
          {(["email", "whatsapp", "sms"] as const).map((c) => (
            <button key={c} type="button" role="tab" aria-pressed={channel === c} onClick={() => setChannel(c)}>{t(`c_${c}`)}</button>
          ))}
        </div>
        <p className="d contact-line" dir="ltr">
          {channel === "email" ? (p.email || t("c_no_email")) : (p.whatsapp || p.phone || t("c_no_phone"))}
        </p>
        <label className="field">
          <span>{t("c_sender")}</span>
          <input value={sender} onChange={(e) => setSender(e.target.value)} dir="auto" />
        </label>
        {channel === "email" && (
          <label className="field">
            <span>{t("c_subject")}</span>
            <input value={subject} onChange={(e) => setSubject(e.target.value)} dir="auto" />
          </label>
        )}
        <label className="field">
          <span>{t("c_body")}</span>
          <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={12} dir="auto" />
        </label>
        <p className="why">{t("c_note")}</p>
        <div className="pt-dialog-actions">
          <button type="button" className="btn" onClick={send} disabled={!href}>
            {t(channel === "email" ? "c_open_email" : channel === "whatsapp" ? "c_open_whatsapp" : "c_open_sms")}
          </button>
          <button type="button" className="btn ghost" onClick={copy}>{copied ? `✓ ${t("c_copied")}` : t("c_copy")}</button>
        </div>
      </form>
    </dialog>
  );
}

/* ---------- Add partner (dialog) ---------- */
function AddPartner({ onClose, onAdded }: { onClose: () => void; onAdded: () => void }) {
  const { t } = useI18n();
  const ref = useRef<HTMLDialogElement>(null);
  const [f, setF] = useState<Partial<Partner>>({ kind: "ngo", services: [] });
  const [err, setErr] = useState("");
  const [saving, setSaving] = useState(false);
  useEffect(() => { ref.current?.showModal(); }, []);
  const set = (k: keyof Partner, v: unknown) => setF((x) => ({ ...x, [k]: v }));
  const toggle = (s: Service) => set("services", f.services?.includes(s) ? f.services.filter((x) => x !== s) : [...(f.services ?? []), s]);

  async function save() {
    setSaving(true);
    setErr("");
    try {
      await addPartner(f);
      onAdded();
      ref.current?.close();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  const input = (k: keyof Partner, label: string, type = "text") => (
    <label className="field">
      <span>{label}</span>
      <input type={type} value={String(f[k] ?? "")} onChange={(e) => set(k, e.target.value)} dir={type === "text" ? "auto" : "ltr"} />
    </label>
  );

  return (
    <dialog ref={ref} className="pt-dialog" onClose={onClose} onCancel={onClose} aria-labelledby="aTitle">
      <form className="pt-dialog-body" onSubmit={(e) => { e.preventDefault(); save(); }}>
        <div className="pt-dialog-head">
          <h2 id="aTitle">{t("a_title")}</h2>
          <button type="button" className="icon-close" onClick={() => ref.current?.close()} aria-label={t("cancel")}>×</button>
        </div>
        {err && <div className="banner bad"><span className="dot" />{err}</div>}
        <div className="field-grid">
          {input("name", t("a_name"))}
          <label className="field">
            <span>{t("a_kind")}</span>
            <select value={f.kind} onChange={(e) => set("kind", e.target.value as PartnerKind)}>
              {(["ngo", "welfare", "hospital"] as const).map((k) => <option key={k} value={k}>{t(`k_${k}`)}</option>)}
            </select>
          </label>
          {input("city", t("a_city"))}
          {input("province", t("a_province"))}
          {input("contact_person", t("a_person"))}
          {input("email", t("a_email"), "email")}
          {input("phone", t("a_phone"), "tel")}
          {input("whatsapp", t("a_whatsapp"), "tel")}
          {f.kind === "hospital" && input("beds", t("a_beds"), "number")}
        </div>
        <fieldset className="field">
          <legend>{t("a_services")}</legend>
          <div className="chips">
            {SERVICES.map((s) => (
              <button key={s} type="button" className="chip" aria-pressed={!!f.services?.includes(s)} onClick={() => toggle(s)}>{t(`s_${s}`)}</button>
            ))}
          </div>
        </fieldset>
        <label className="field">
          <span>{t("a_notes")}</span>
          <textarea rows={3} value={f.notes ?? ""} onChange={(e) => set("notes", e.target.value)} dir="auto" />
        </label>
        <div className="pt-dialog-actions">
          <button type="submit" className="btn" disabled={saving}>{saving ? <span className="spinner" /> : t("a_save")}</button>
          <button type="button" className="btn ghost" onClick={() => ref.current?.close()}>{t("cancel")}</button>
        </div>
      </form>
    </dialog>
  );
}

/* ---------- The page ---------- */
const KIND_ICON: Record<PartnerKind, string> = { ngo: "🤝", welfare: "🏠", hospital: "🏥" };
const STATUSES: OutreachStatus[] = ["drafted", "sent", "replied", "agreed", "declined"];

export function Partners({ r }: { r: Result | null }) {
  const { t } = useI18n();
  const [data, setData] = useState<PartnerData | null>(null);
  const [err, setErr] = useState("");
  const [q, setQ] = useState("");
  const [kind, setKind] = useState<PartnerKind | "all">("all");
  const [service, setService] = useState<Service | "">("");
  const [matchOnly, setMatchOnly] = useState(false);
  const [contact, setContact] = useState<Partner | null>(null);
  const [adding, setAdding] = useState(false);
  const needs = useMemo(() => planNeeds(r), [r]);

  const load = () => getPartners().then(setData).catch((e: Error) => setErr(e.message));
  useEffect(() => { load(); }, []);

  const helps = (p: Partner) => p.services.filter((s) => needs.services.includes(s));
  const query = q.trim().toLowerCase();
  const list = (data?.partners ?? [])
    .filter((p) => kind === "all" || p.kind === kind)
    .filter((p) => !service || p.services.includes(service))
    .filter((p) => !matchOnly || helps(p).length > 0)
    .filter((p) => !query || [p.name, p.city, p.province, p.notes, p.contact_person, ...p.services.map((s) => t(`s_${s}`)), ...p.services]
      .join(" ").toLowerCase().includes(query))
    .sort((a, b) => helps(b).length - helps(a).length);

  async function remove(p: Partner) {
    if (!confirm(t("pt_confirm_remove", { name: p.name }))) return;
    await removePartner(p.id).catch((e: Error) => setErr(e.message));
    load();
  }
  async function restore() {
    if (!confirm(t("pt_confirm_reset"))) return;
    setData(await resetPartners());
  }
  async function status(id: string, s: OutreachStatus) {
    await setOutreachStatus(id, s).catch((e: Error) => setErr(e.message));
    load();
  }

  return (
    <div className="partners">
      <article className="card">
        <div className="card-head">
          <div>
            <h2>{t("title_partners")}</h2>
            <p className="d">{t("pt_d")}</p>
          </div>
          <button type="button" className="btn" onClick={() => setAdding(true)}>{t("pt_add")}</button>
        </div>
        {err && <div className="banner bad"><span className="dot" />{err}</div>}

        <div className="needs">
          <b>{t("pt_needs")}</b>
          {needs.services.length
            ? needs.services.map((s) => <span key={s} className="pill bad">{t(`s_${s}`)}</span>)
            : <span className="muted">{t("pt_no_needs")}</span>}
        </div>

        <div className="pt-filters">
          <label className="search pt-search">
            <span aria-hidden="true">⌕</span>
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("pt_search")} aria-label={t("pt_search")} />
          </label>
          <div className="seg" role="group" aria-label={t("a_kind")}>
            {(["all", "ngo", "welfare", "hospital"] as const).map((k) => (
              <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}>{t(`pt_${k}`)}</button>
            ))}
          </div>
          <span className="select-wrap">
            <select className="pt-select" value={service} onChange={(e) => setService(e.target.value as Service | "")} aria-label={t("a_services")}>
              <option value="">{t("pt_any_service")}</option>
              {SERVICES.map((s) => <option key={s} value={s}>{t(`s_${s}`)}</option>)}
            </select>
          </span>
          <label className="toggle">
            <input type="checkbox" checked={matchOnly} onChange={(e) => setMatchOnly(e.target.checked)} disabled={!needs.services.length} />
            <span>{t("pt_match")}</span>
          </label>
        </div>
        <p className="d pt-count">{data ? t("pt_count", { n: list.length, t: data.partners.length }) : "…"}</p>

        <div className="pt-grid">
          {list.map((p, i) => {
            const h = helps(p);
            return (
              <article key={p.id} className={`pt-card ${h.length ? "helps" : ""}`} style={{ "--d": `${Math.min(i, 8) * 50}ms` } as React.CSSProperties}>
                <header>
                  <span className="pt-ico" aria-hidden="true">{KIND_ICON[p.kind]}</span>
                  <div>
                    <h3 dir="auto">{p.name}</h3>
                    <p className="pt-meta">
                      {t(`k_${p.kind}`)} · <span dir="auto">{[p.city, p.province].filter(Boolean).join(", ")}</span>
                      {p.beds ? ` · ${t("pt_beds", { n: p.beds })}` : ""}
                    </p>
                  </div>
                  {p.demo && <span className="pill info pt-demo" title={t("pt_demo_note")}>{t("pt_demo")}</span>}
                </header>
                {h.length > 0 && <div className="pt-helps">✓ {t("pt_can_help", { s: h.map((s) => t(`s_${s}`)).join(", ") })}</div>}
                <div className="pt-services">
                  {p.services.map((s) => <span key={s} className={`svc ${needs.services.includes(s) ? "on" : ""}`}>{t(`s_${s}`)}</span>)}
                </div>
                {p.notes && <p className="pt-notes" dir="auto">{p.notes}</p>}
                <p className="pt-contact" dir="ltr">{p.contact_person && <span dir="auto">{p.contact_person} · </span>}{p.email || p.phone}</p>
                <footer>
                  <button type="button" className="btn" onClick={() => setContact(p)}>{t("pt_contact")}</button>
                  <button type="button" className="chip" onClick={() => remove(p)}>{t("pt_remove")}</button>
                </footer>
              </article>
            );
          })}
          {data && !list.length && <p className="muted">{t("pt_none")}</p>}
        </div>
        <p className="why pt-foot">{t("pt_demo_note")} <button type="button" className="link-btn" onClick={restore}>{t("pt_reset")}</button></p>
      </article>

      <article className="card">
        <h2>{t("o_h")}</h2>
        <p className="d">{t("o_d")}</p>
        {data?.outreach.length ? (
          <div className="tblwrap">
            <table>
              <thead><tr><th>{t("o_when")}</th><th>{t("o_partner")}</th><th>{t("o_channel")}</th><th>{t("c_subject")}</th><th>{t("o_status")}</th></tr></thead>
              <tbody>
                {data.outreach.map((o) => (
                  <tr key={o.id}>
                    <td className="n" dir="ltr">{o.at}</td>
                    <td dir="auto">{o.partner}</td>
                    <td>{o.channel === "copy" ? t("c_copy") : t(`c_${o.channel}`)}</td>
                    <td dir="auto">{o.subject || o.body.split("\n")[0]}</td>
                    <td>
                      <span className="select-wrap">
                        <select className={`pt-select status-${o.status}`} value={o.status} onChange={(e) => status(o.id, e.target.value as OutreachStatus)} aria-label={t("o_status")}>
                          {STATUSES.map((s) => <option key={s} value={s}>{t(`st_o_${s}`)}</option>)}
                        </select>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="muted">{t("o_none")}</p>}
      </article>

      {contact && <Composer p={contact} r={r} needs={needs} onClose={() => setContact(null)} onLogged={load} />}
      {adding && <AddPartner onClose={() => setAdding(false)} onAdded={load} />}
    </div>
  );
}
