import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type Lang = "en" | "ur" | "rm";
export const LANGS: { id: Lang; label: string; speech: string }[] = [
  { id: "en", label: "EN", speech: "en-US" },
  { id: "ur", label: "اردو", speech: "ur-PK" },
  { id: "rm", label: "Roman", speech: "en-IN" },
];

type Dict = Record<string, string>;

const en: Dict = {
  brand: "Flood Relief Planner",
  // Toolbar
  theme_light: "Light", theme_dark: "Dark", theme_to_dark: "Switch to dark theme", theme_to_light: "Switch to light theme",
  read: "Read aloud", stop: "Stop reading", no_voice: "No Urdu voice is installed on this device, so the summary is read in English.",
  no_speech: "This browser cannot read aloud.",
  download: "Download", dl_report: "Full report (HTML)", dl_pdf: "Print / save as PDF", dl_csv: "Daily plan (CSV)",
  dl_json: "Plan data (JSON)", dl_trace: "Model trace (TXT)", language: "Language",
  // Nav
  nav_overview: "Overview", nav_ops: "Operations", nav_budget: "Budget", nav_dec: "Decisions", nav_intro: "← Animated intro",
  title_overview: "Relief overview", title_ops: "Operations", title_budget: "Budget", title_dec: "Decisions",
  kicker: "Flood relief operations", search: "Search messages and trace", search_count: "{m} msg · {t} trace",
  side_none: "No operation yet", side_days: "{n}-day operation", side_reads: "Reads with {model}", side_state: "Live state from out/state.json",
  runs_one: "{n} run", runs_many: "{n} runs", open_menu: "Open menu", close_menu: "Close menu", views: "Views",
  // Banner
  b_none: "No active plan. Paste field messages below or load the demo pack to build one.",
  b_ok: "Plan valid · {p}/{c} checks pass · {how} from {n} messages", how_built: "built", how_updated: "updated",
  b_fail: "Plan has failures: {list}", b_busy: "Reading messages and re-planning…", fail_trace: "Failure trace",
  pass: "PASS", fail: "FAIL",
  "Camp capacity kept": "Camp capacity kept", "No fund overspent": "No fund overspent", "Vehicle weight limits kept": "Vehicle weight limits kept",
  "Road restrictions kept": "Road restrictions kept", "Medicines in powered cold box": "Medicines in powered cold box", "Volunteer daily hours kept": "Volunteer daily hours kept",
  // Metrics
  m_families: "Families planned", m_people: "{n} people", m_noplan: "No active plan", m_spent: "Budget spent", m_left: "{x} left",
  m_load: "Load messages below", m_ration: "Ration per day", m_trips: "{n} trips / day", m_checks: "Checks",
  m_warn: "{n} shortfall warnings", m_nowarn: "No shortfalls", kg: "kg",
  // Charts
  ch_h: "At a glance", ch_d: "The plan in three pictures. Hover any bar for exact numbers.",
  ch_camps: "Camp occupancy · day {d}", ch_camps_d: "People sheltered against each camp's capacity",
  ch_spend: "Spending by day", ch_spend_d: "Rupees spent each day, split by use",
  ch_out: "What happened to each message", ch_out_d: "{n} messages read",
  ch_table: "Show as table", ch_chart: "Show as chart", people: "people", capacity: "capacity", full: "full", day: "Day", total: "Total",
  // Feed
  feed_h: "Feed the planner",
  feed_d: "Paste field messages (English or Roman Urdu), drop a .txt, or load the demo pack. 6+ messages start a new operation; fewer update the plan.",
  mode: "Run mode", mode_auto: "Auto", mode_new: "New operation", mode_update: "Update", try: "Try:",
  try1: "Ration price rises", try2: "Roman Urdu headcount", try3: "Overloaded van",
  count_one: "{n} message", count_many: "{n} messages", will_new: "will start a new operation", will_update: "will update the current plan",
  ctrl_enter: "Ctrl + Enter to run", loaded: "Loaded {f}", demo_loaded: "Demo pack loaded: 13 messages",
  btn_demo: "Load demo", btn_upload: "Upload .txt", btn_reset: "Reset", btn_build: "Build plan", btn_update: "Update plan", planning: "Planning…",
  confirm_reset: "Clear the current operation? Its plan, messages and trace will be deleted.", messages: "Messages",
  // Warnings
  att_h: "Needs attention", att_d: "Shortfalls in the plan, and rules no code can enforce.", last_update: "Last update:",
  plan: "Plan", msg: "Msg", check_hand: "Check by hand",
  // Story
  story_h: "From message to plan", story_hint: "Scroll to pull the plan apart, layer by layer.",
  s1_t: "Read", s1_d: "One model call reads every message, English or Roman Urdu, and picks out typed facts. Nothing is calculated by the model.",
  s2_t: "Check", s2_d: "Plain code resolves conflicts: the higher family count wins, the newest price wins, and each sender may change only what they own.",
  s3_t: "Plan", s3_d: "Shelter, food, transport, medicine and volunteer shifts are planned camp by camp, day by day, inside each fund pool.",
  s4_t: "Lock", s4_d: "The plan stands only when all six checks pass: capacity, funds, vehicle weight, roads, cold chain and volunteer hours.",
  lay1: "Messages", lay2: "Headcount", lay3: "Committed", lay4: "Plan", lay_read: "{n} read", lay_fam: "{n} families", lay_checks: "{p}/{c} checks",
  // Daily plan
  dp_h: "Daily plan", all: "All", shelter: "Shelter", food: "Food", transport: "Transport", medical: "Medical", budget: "Budget", shifts: "Shifts",
  day_issues: "{n} issue(s) on day {d}:", nothing: "Nothing planned.",
  "Priority when short: medicine run first, then food, then shelter; larger camps first.": "Priority when short: medicine run first, then food, then shelter; larger camps first.",
  // Trace
  tr_h: "Trace", tr_d: "Every model call, numbered, with its area, input, output and tokens.", call: "Call", failed: "failed",
  read_raw: "Read full raw trace ▾", hide_raw: "Hide raw trace ▴", extracted: "Extracted {f} facts from {m} messages (JSON validated)",
  tot_tokens: "Total tokens", calls_one: "{n} call", calls_many: "{n} calls",
  tr_demo: "Token counts are reported directly by the provider API (prompt / completion / total).",
  no_trace: "No trace entries yet.", no_trace_q: "No trace entries match \"{q}\"",
  // Budget
  fp_h: "Fund pools", fp_d: "Money never crosses pools; released instalments are respected.", total_committed: "Total committed",
  where_h: "Where the money goes", where_d: "Spending by use across all {n} days.", left_all: "Left in all pools", by_day_h: "Spending by day", use: "Use",
  // Decisions
  dec_h: "Decisions", dec_d: "How conflicting facts were settled.", msgs_h: "Messages", msgs_d: "What each message did to the plan, and why.",
  c_from: "From", c_msg: "Message", c_status: "Status", live_update: "live update", no_msgs: "No messages yet.", no_msgs_q: "No messages match \"{q}\"",
  st_applied: "Applied", st_rejected: "Rejected", st_superseded: "Superseded", st_manual: "Check by hand", st_ignored: "Not relevant",
  why_ignored: "Not about the relief operation; no facts taken from it.", why_manual: "No rule can enforce this; the coordinator must check it.",
  why_applied_one: "1 fact read: {types}.", why_applied_many: "{n} facts read: {types}.",
  // Column headers
  col_camp: "Camp", col_families: "Families", col_people: "People", col_capacity: "Capacity", col_msg: "Source msg", col_kg: "Kg",
  "col_needed kg": "Needed kg", col_rs: "Cost (Rs)", col_vehicle: "Vehicle", col_to: "To", col_carries: "Carries", "col_new packs": "New packs",
  "col_cold-chain": "Cold chain", col_use: "Use", "col_spent today": "Spent today", col_time: "Time", col_who: "Who", col_assigned: "Assigned",
  col_needed: "Needed", col_separate: "Separate area ({g})",
  // Read-aloud summary
  sp_intro: "Flood relief plan summary.", sp_none: "There is no active plan yet.",
  sp_main: "{families} families, {people} people, planned over {days} days.",
  sp_money: "Budget spent {spent}. {left} left in all fund pools.",
  sp_checks_ok: "All {c} safety checks pass.", sp_checks_bad: "{f} of {c} checks fail: {list}.",
  sp_warn: "{n} shortfall warnings. The first is: {first}.", sp_nowarn: "There are no shortfalls.",
  sp_rej: "{n} messages were rejected or superseded.", rs: "Rs",
  // Intro
  i_skip: "Skip Intro →", i_replay: "Replay Intro", i_open: "Open planner", i_tag: "Agentic · Rule-checked",
  i_nav1: "Signal Vortex", i_nav2: "Live Plan", i_nav3: "Validator", i_nav4: "Launch",
  i_eyebrow: "Autonomous flood relief intelligence", i_t1: "Turn Field Messages", i_t2: "Into", i_t3: "Relief Plans",
  i_sub: "Messages in. Valid plan out. District orders, supplier quotes and Roman Urdu updates from the villages converge into a five-day plan that passes six hard checks.",
  i_b1: "District · Family count", i_b2: "Supplier · Ration price", i_b3: "Roman Urdu · Kal raat update", i_b4: "Transport · Trucks & van",
  i_b5: "Donor · Fund release", i_b6: "Medical · Doctor hours", i_b7: "Village · Bridge closed",
  i_s2_eyebrow: "Relief execution engine", i_s2_t1: "Where Messy Signals Meet", i_s2_t2: "Intelligence",
  i_s2_sub: "One model call reads English and Roman Urdu updates. Plain Python resolves who may change what, plans every camp and day, and blocks unsafe proposals.",
  i_core: "Relief Core", i_pipeline: "Pipeline", i_m1: "Plan Overview", i_m2: "Daily Operations", i_m3: "Model Trace ({n})", i_m4: "Rejection Guard",
  i_synced: "State synced · out/state.json", i_checks: "{p} / {c} checks pass", i_checks_bad: "{p} / {c} checks — see failures",
  i_plan_t: "{n}-Day Relief Plan", i_plan_t0: "Autonomous Relief Plan", i_plan_sub: "{m} messages · {f} families · {p} people",
  i_plan_sub0: "Families · camps · funds · vehicles · volunteers", i_toast0: "Newest price wins; higher family count wins",
  i_k1: "Families Sheltered", i_k1d: "Camp capacity never exceeded", i_k1v: "Camp Fit", i_k2: "Ration per Day", i_k2d: "Families × kg per family", i_k2v: "Auto-Sized",
  i_k3: "Funds Left", i_k3d: "Money never crosses pools", i_k3v: "Within Pools", i_k4: "Rejected Updates", i_k4d: "Each with the rule it broke", i_k4v: "Guarded",
  i_s3_eyebrow: "Platform capabilities", i_s3_t: "Built for Zero-Hallucination Planning",
  i_stream: "Live Signal Stream", i_conflict: "Conflict Intercepted", i_conflict_ex: "3,000 kg load > 1,500 kg truck", i_rejected: "REJECTED",
  i_c1_t: "Real-Time Conflict Guard", i_c1_d: "Proposals never change facts. Each is checked against weight, road and fund rules and rejected with the exact rule it broke.",
  i_math: "100% Code Math", i_zero: "Zero LLM arithmetic", i_formula: "Food + Medical + Shelter + Transport",
  i_c2_t: "Deterministic Arithmetic", i_c2_d: "The model only reads. Pure Python sizes rations, trips, medicine packs, shifts and fund balances, every day of the plan.",
  i_o1: "Capacity ✓", i_o2: "Cold chain ✓", i_o3: "Funds ✓",
  i_c3_t: "Six Hard Checks", i_c3_d: "Camp capacity, fund pools, vehicle weight, road access, cold-chain medicine and volunteer hours are verified on every run.",
  i_f_title: "Messages in. Valid plan out.", i_f_sub: "Every constraint verified. Every conflict logged. Ready to run your relief operation.",
  i_cta: "Build your relief plan", i_doc_title: "Messages in, valid plan out",
  model_lbl: "Model", model_runs_on: "Runs on {fb}", ch_area_shelter: "People sheltered against camp capacity", ch_area_food: "Ration delivered against need (kg)", ch_area_transport: "Cost of each trip", ch_area_medical: "Medicine packs per camp", ch_area_budget: "Spent today, by use", ch_area_shifts: "Staff assigned against staff needed", short_by: "short by {n}", ch_not_deliverable: "cold-chain medicine cannot reach", no_key: "no key yet", model_uses: "Answers come from {fb} until this key is added", answered: "Answered by {label} · {model}",
  edit: "Edit", save_reprocess: "Save & re-process", cancel: "Cancel", edited: "edited", reprocessing: "Re-processing…",
  edit_hint: "Only this message is re-read by the model; the rest of the plan is reused.", how_edited: "re-processed after an edit",
  edit_label: "Edit message {n}",
  nav_partners: "Partners", title_partners: "Collaboration partners",
  pt_d: "Find NGOs, welfare societies and hospitals, and ask them to help with what your plan is short of.",
  pt_search: "Search by name, city, service or note", pt_all: "All", pt_ngo: "NGOs", pt_welfare: "Welfare societies", pt_hospital: "Hospitals",
  k_ngo: "NGO", k_welfare: "Welfare society", k_hospital: "Hospital", pt_any_service: "Any service", pt_match: "Matches plan needs",
  pt_needs: "Your plan is short of:", pt_no_needs: "No shortfalls in the current plan.", pt_can_help: "Can help with {s}",
  pt_demo: "Demo", pt_demo_note: "Demo listings are fictional. Add the real organisations you work with.",
  pt_count: "{n} of {t} partners", pt_none: "No partners match.", pt_add: "+ Add partner", pt_contact: "Contact", pt_remove: "Remove",
  pt_beds: "{n} beds", pt_confirm_remove: "Remove {name} from your partners?", pt_reset: "Restore demo list",
  pt_confirm_reset: "Forget partners you added and the outreach log, and restore the demo list?",
  s_food: "Food", s_shelter: "Shelter", s_water: "Clean water", s_medical: "Medical", s_trauma: "Trauma care", s_maternity: "Maternity",
  s_women_children: "Women & children", s_cold_chain: "Cold chain", s_blood: "Blood bank", s_ambulance: "Ambulance", s_transport: "Transport", s_volunteers: "Volunteers",
  c_title: "Contact {name}", c_email: "Email", c_whatsapp: "WhatsApp", c_sms: "SMS", c_subject: "Subject", c_body: "Message",
  c_sender: "Your name / organisation", c_open_email: "Open in email app", c_open_whatsapp: "Open WhatsApp", c_open_sms: "Open SMS app",
  c_copy: "Copy text", c_copied: "Copied", c_note: "Your own email, WhatsApp or SMS app opens with this text. Nothing is sent until you press send there.",
  c_no_email: "No email address on file.", c_no_phone: "No phone number on file.",
  tpl_subject: "Collaboration request: flood relief for {families} families",
  tpl_body: "Dear {contact},\n\nWe are coordinating flood relief for {families} displaced families ({people} people) over {days} days{dates}. Our plan currently has these gaps:\n{needs}\n\n{org} offers {services}, which would help directly. Could we talk this week about support: supplies, staff or referrals?\n\nEvery part of our plan is checked against six rules: camp capacity, fund limits, vehicle loads, road access, cold chain and volunteer hours.\n\nThank you,\n{sender}",
  tpl_noplan: "Dear {contact},\n\nWe are organising flood relief and would like to work with {org} on {services}. Could we talk this week?\n\nThank you,\n{sender}",
  tpl_dates: " from {from} to {to}", tpl_none: "- none at the moment",
  o_h: "Outreach log", o_d: "Requests you have sent, and where each one stands.", o_none: "No outreach yet.",
  o_when: "When", o_partner: "Partner", o_channel: "Channel", o_status: "Status",
  st_o_drafted: "Drafted", st_o_sent: "Sent", st_o_replied: "Replied", st_o_agreed: "Agreed", st_o_declined: "Declined",
  a_title: "Add a partner", a_name: "Name", a_kind: "Type", a_city: "City", a_province: "Province", a_services: "Services",
  a_person: "Contact person", a_email: "Email", a_phone: "Phone", a_whatsapp: "WhatsApp (if different)", a_beds: "Beds", a_notes: "Notes", a_save: "Save partner",
  install: "Install app", installed: "Installed", offline: "Offline: showing the last saved plan.",
};

const ur: Dict = {
  brand: "سیلاب امداد پلانر",
  theme_light: "روشن", theme_dark: "تاریک", theme_to_dark: "تاریک تھیم پر جائیں", theme_to_light: "روشن تھیم پر جائیں",
  read: "بلند آواز میں سنیں", stop: "سننا بند کریں", no_voice: "اس ڈیوائس پر اردو آواز موجود نہیں، اس لیے خلاصہ انگریزی میں پڑھا جا رہا ہے۔",
  no_speech: "یہ براؤزر بلند آواز میں نہیں پڑھ سکتا۔",
  download: "ڈاؤن لوڈ", dl_report: "مکمل رپورٹ (HTML)", dl_pdf: "پرنٹ / PDF محفوظ کریں", dl_csv: "روزانہ منصوبہ (CSV)",
  dl_json: "منصوبے کا ڈیٹا (JSON)", dl_trace: "ماڈل ٹریس (TXT)", language: "زبان",
  nav_overview: "جائزہ", nav_ops: "کارروائیاں", nav_budget: "بجٹ", nav_dec: "فیصلے", nav_intro: "تعارف ←",
  title_overview: "امداد کا جائزہ", title_ops: "کارروائیاں", title_budget: "بجٹ", title_dec: "فیصلے",
  kicker: "سیلاب امدادی کارروائیاں", search: "پیغامات اور ٹریس تلاش کریں", search_count: "{m} پیغام · {t} ٹریس",
  side_none: "ابھی کوئی آپریشن نہیں", side_days: "{n} دن کا آپریشن", side_reads: "{model} سے پڑھتا ہے", side_state: "out/state.json سے تازہ حالت",
  runs_one: "{n} رن", runs_many: "{n} رن", open_menu: "مینو کھولیں", close_menu: "مینو بند کریں", views: "حصے",
  b_none: "ابھی کوئی منصوبہ نہیں۔ نیچے فیلڈ پیغامات ڈالیں یا ڈیمو لوڈ کریں۔",
  b_ok: "منصوبہ درست · {c} میں سے {p} جانچیں کامیاب · {n} پیغامات سے {how}", how_built: "بنایا گیا", how_updated: "اپ ڈیٹ کیا گیا",
  b_fail: "منصوبے میں خامیاں: {list}", b_busy: "پیغامات پڑھے جا رہے ہیں اور منصوبہ دوبارہ بن رہا ہے…", fail_trace: "ناکامی کا ٹریس",
  pass: "کامیاب", fail: "ناکام",
  "Camp capacity kept": "کیمپ کی گنجائش برقرار", "No fund overspent": "کوئی فنڈ حد سے زیادہ خرچ نہیں", "Vehicle weight limits kept": "گاڑیوں کی وزن کی حد برقرار",
  "Road restrictions kept": "سڑک کی پابندیاں برقرار", "Medicines in powered cold box": "دوائیں بجلی والے کولڈ باکس میں", "Volunteer daily hours kept": "رضاکاروں کے روزانہ اوقات برقرار",
  m_families: "منصوبے میں خاندان", m_people: "{n} افراد", m_noplan: "کوئی فعال منصوبہ نہیں", m_spent: "خرچ شدہ بجٹ", m_left: "{x} باقی",
  m_load: "نیچے پیغامات ڈالیں", m_ration: "روزانہ راشن", m_trips: "روزانہ {n} چکر", m_checks: "جانچیں",
  m_warn: "{n} کمی کی وارننگز", m_nowarn: "کوئی کمی نہیں", kg: "کلو",
  ch_h: "ایک نظر میں", ch_d: "منصوبہ تین تصویروں میں۔ درست اعداد کے لیے کسی بھی بار پر کرسر لائیں۔",
  ch_camps: "کیمپوں کی گنجائش · دن {d}", ch_camps_d: "ہر کیمپ کی گنجائش کے مقابلے میں پناہ لینے والے افراد",
  ch_spend: "روزانہ اخراجات", ch_spend_d: "ہر دن خرچ ہونے والے روپے، استعمال کے لحاظ سے",
  ch_out: "ہر پیغام کا نتیجہ", ch_out_d: "{n} پیغامات پڑھے گئے",
  ch_table: "جدول میں دکھائیں", ch_chart: "چارٹ میں دکھائیں", people: "افراد", capacity: "گنجائش", full: "بھرا ہوا", day: "دن", total: "کل",
  feed_h: "پلانر کو پیغامات دیں",
  feed_d: "فیلڈ پیغامات (انگریزی یا رومن اردو) ڈالیں، .txt فائل ڈالیں یا ڈیمو لوڈ کریں۔ 6 یا زیادہ پیغامات نیا آپریشن شروع کرتے ہیں؛ کم پیغامات منصوبہ اپ ڈیٹ کرتے ہیں۔",
  mode: "طریقہ", mode_auto: "خودکار", mode_new: "نیا آپریشن", mode_update: "اپ ڈیٹ", try: "آزمائیں:",
  try1: "راشن کی قیمت میں اضافہ", try2: "رومن اردو میں تعداد", try3: "زیادہ لدی وین",
  count_one: "{n} پیغام", count_many: "{n} پیغامات", will_new: "نیا آپریشن شروع ہوگا", will_update: "موجودہ منصوبہ اپ ڈیٹ ہوگا",
  ctrl_enter: "چلانے کے لیے Ctrl + Enter", loaded: "{f} لوڈ ہو گئی", demo_loaded: "ڈیمو لوڈ ہو گیا: 13 پیغامات",
  btn_demo: "ڈیمو لوڈ کریں", btn_upload: ".txt اپ لوڈ کریں", btn_reset: "صاف کریں", btn_build: "منصوبہ بنائیں", btn_update: "منصوبہ اپ ڈیٹ کریں", planning: "منصوبہ بن رہا ہے…",
  confirm_reset: "موجودہ آپریشن صاف کریں؟ اس کا منصوبہ، پیغامات اور ٹریس حذف ہو جائیں گے۔", messages: "پیغامات",
  att_h: "توجہ طلب", att_d: "منصوبے میں کمیاں، اور وہ اصول جو کوڈ نافذ نہیں کر سکتا۔", last_update: "آخری اپ ڈیٹ:",
  plan: "منصوبہ", msg: "پیغام", check_hand: "خود جانچیں",
  story_h: "پیغام سے منصوبے تک", story_hint: "منصوبے کی تہیں الگ ہوتے دیکھنے کے لیے نیچے اسکرول کریں۔",
  s1_t: "پڑھنا", s1_d: "ایک ماڈل کال ہر پیغام پڑھتی ہے، انگریزی ہو یا رومن اردو، اور حقائق نکالتی ہے۔ ماڈل کوئی حساب نہیں کرتا۔",
  s2_t: "جانچ", s2_d: "سادہ کوڈ تضادات حل کرتا ہے: خاندانوں کی زیادہ تعداد مانی جاتی ہے، تازہ ترین قیمت مانی جاتی ہے، اور ہر بھیجنے والا صرف اپنی چیز بدل سکتا ہے۔",
  s3_t: "منصوبہ", s3_d: "پناہ، خوراک، ٹرانسپورٹ، دوائیں اور رضاکاروں کی شفٹیں ہر کیمپ اور ہر دن کے لیے، ہر فنڈ کی حد میں رہ کر طے کی جاتی ہیں۔",
  s4_t: "تصدیق", s4_d: "منصوبہ تبھی قائم رہتا ہے جب چھ جانچیں کامیاب ہوں: گنجائش، فنڈ، وزن، سڑکیں، کولڈ چین اور رضاکاروں کے اوقات۔",
  lay1: "پیغامات", lay2: "تعداد", lay3: "خرچ", lay4: "منصوبہ", lay_read: "{n} پڑھے گئے", lay_fam: "{n} خاندان", lay_checks: "{c} میں سے {p}",
  dp_h: "روزانہ منصوبہ", all: "سب", shelter: "پناہ", food: "خوراک", transport: "ٹرانسپورٹ", medical: "طبی", budget: "بجٹ", shifts: "شفٹیں",
  day_issues: "دن {d} پر {n} مسائل:", nothing: "کچھ طے نہیں۔",
  "Priority when short: medicine run first, then food, then shelter; larger camps first.": "کمی کی صورت میں ترجیح: پہلے دوائیں، پھر خوراک، پھر پناہ؛ بڑے کیمپ پہلے۔",
  tr_h: "ٹریس", tr_d: "ہر ماڈل کال، نمبر کے ساتھ، اس کا حصہ، ان پٹ، آؤٹ پٹ اور ٹوکن۔", call: "کال", failed: "ناکام",
  read_raw: "مکمل ٹریس پڑھیں ▾", hide_raw: "ٹریس چھپائیں ▴", extracted: "{m} پیغامات سے {f} حقائق نکالے گئے (JSON تصدیق شدہ)",
  tot_tokens: "کل ٹوکن", calls_one: "{n} کال", calls_many: "{n} کالیں",
  tr_demo: "ٹوکن کی تعداد براہ راست فراہم کنندہ کی API سے آتی ہے۔",
  no_trace: "ابھی کوئی ٹریس نہیں۔", no_trace_q: "\"{q}\" سے کوئی ٹریس نہیں ملا",
  fp_h: "فنڈ", fp_d: "رقم ایک فنڈ سے دوسرے میں نہیں جاتی؛ جاری شدہ قسطوں کا خیال رکھا جاتا ہے۔", total_committed: "کل خرچ",
  where_h: "رقم کہاں جاتی ہے", where_d: "تمام {n} دنوں میں استعمال کے لحاظ سے اخراجات۔", left_all: "تمام فنڈز میں باقی", by_day_h: "روزانہ اخراجات", use: "استعمال",
  dec_h: "فیصلے", dec_d: "متضاد حقائق کیسے طے ہوئے۔", msgs_h: "پیغامات", msgs_d: "ہر پیغام نے منصوبے پر کیا اثر ڈالا، اور کیوں۔",
  c_from: "بھیجنے والا", c_msg: "پیغام", c_status: "حالت", live_update: "تازہ اپ ڈیٹ", no_msgs: "ابھی کوئی پیغام نہیں۔", no_msgs_q: "\"{q}\" سے کوئی پیغام نہیں ملا",
  st_applied: "نافذ", st_rejected: "مسترد", st_superseded: "تبدیل شدہ", st_manual: "خود جانچیں", st_ignored: "غیر متعلق",
  why_ignored: "امدادی آپریشن سے متعلق نہیں؛ اس سے کوئی حقیقت نہیں لی گئی۔", why_manual: "کوئی اصول اسے نافذ نہیں کر سکتا؛ رابطہ کار خود جانچے۔",
  why_applied_one: "1 حقیقت پڑھی گئی: {types}۔", why_applied_many: "{n} حقائق پڑھے گئے: {types}۔",
  col_camp: "کیمپ", col_families: "خاندان", col_people: "افراد", col_capacity: "گنجائش", col_msg: "پیغام نمبر", col_kg: "کلو",
  "col_needed kg": "درکار کلو", col_rs: "لاگت (روپے)", col_vehicle: "گاڑی", col_to: "منزل", col_carries: "سامان", "col_new packs": "نئے پیک",
  "col_cold-chain": "کولڈ چین", col_use: "استعمال", "col_spent today": "آج کا خرچ", col_time: "وقت", col_who: "کون", col_assigned: "مقرر",
  col_needed: "درکار", col_separate: "علیحدہ جگہ ({g})",
  sp_intro: "سیلاب امدادی منصوبے کا خلاصہ۔", sp_none: "ابھی کوئی فعال منصوبہ نہیں۔",
  sp_main: "{days} دنوں کے لیے {families} خاندان، {people} افراد۔",
  sp_money: "خرچ شدہ بجٹ {spent}۔ تمام فنڈز میں {left} باقی۔",
  sp_checks_ok: "تمام {c} حفاظتی جانچیں کامیاب ہیں۔", sp_checks_bad: "{c} میں سے {f} جانچیں ناکام: {list}۔",
  sp_warn: "{n} کمی کی وارننگز۔ پہلی یہ ہے: {first}۔", sp_nowarn: "کوئی کمی نہیں۔",
  sp_rej: "{n} پیغامات مسترد یا تبدیل ہوئے۔", rs: "روپے",
  i_skip: "تعارف چھوڑیں ←", i_replay: "دوبارہ دیکھیں", i_open: "پلانر کھولیں", i_tag: "خودکار · اصولوں سے جانچا",
  i_nav1: "پیغامات", i_nav2: "زندہ منصوبہ", i_nav3: "جانچ", i_nav4: "آغاز",
  i_eyebrow: "سیلاب امداد کی خودکار ذہانت", i_t1: "فیلڈ پیغامات کو", i_t2: "امدادی منصوبوں", i_t3: "میں بدلیں",
  i_sub: "پیغام اندر، درست منصوبہ باہر۔ ضلعی احکامات، سپلائرز کی قیمتیں اور گاؤں سے رومن اردو اپ ڈیٹس مل کر پانچ دن کا ایسا منصوبہ بنتی ہیں جو چھ سخت جانچوں سے گزرتا ہے۔",
  i_b1: "ضلع · خاندانوں کی تعداد", i_b2: "سپلائر · راشن کی قیمت", i_b3: "رومن اردو · کل رات کی خبر", i_b4: "ٹرانسپورٹ · ٹرک اور وین",
  i_b5: "عطیہ دہندہ · فنڈ", i_b6: "طبی · ڈاکٹر کے اوقات", i_b7: "گاؤں · پل بند",
  i_s2_eyebrow: "امدادی عمل کا انجن", i_s2_t1: "جہاں بکھرے پیغامات ملتے ہیں", i_s2_t2: "ذہانت سے",
  i_s2_sub: "ایک ماڈل کال انگریزی اور رومن اردو اپ ڈیٹس پڑھتی ہے۔ سادہ Python طے کرتا ہے کہ کون کیا بدل سکتا ہے، ہر کیمپ اور دن کا منصوبہ بناتا ہے اور غیر محفوظ تجاویز روکتا ہے۔",
  i_core: "امدادی مرکز", i_pipeline: "مراحل", i_m1: "منصوبے کا جائزہ", i_m2: "روزانہ کارروائیاں", i_m3: "ماڈل ٹریس ({n})", i_m4: "مسترد کرنے والا نگران",
  i_synced: "حالت محفوظ · out/state.json", i_checks: "{c} میں سے {p} جانچیں کامیاب", i_checks_bad: "{c} میں سے {p} جانچیں — خامیاں دیکھیں",
  i_plan_t: "{n} دن کا امدادی منصوبہ", i_plan_t0: "خودکار امدادی منصوبہ", i_plan_sub: "{m} پیغامات · {f} خاندان · {p} افراد",
  i_plan_sub0: "خاندان · کیمپ · فنڈ · گاڑیاں · رضاکار", i_toast0: "تازہ ترین قیمت اور زیادہ تعداد مانی جاتی ہے",
  i_k1: "پناہ میں خاندان", i_k1d: "کیمپ کی گنجائش کبھی پار نہیں ہوتی", i_k1v: "گنجائش کے مطابق", i_k2: "روزانہ راشن", i_k2d: "خاندان × فی خاندان کلو", i_k2v: "خودکار حساب",
  i_k3: "باقی فنڈ", i_k3d: "رقم فنڈز کے درمیان منتقل نہیں ہوتی", i_k3v: "حد کے اندر", i_k4: "مسترد اپ ڈیٹس", i_k4d: "ہر ایک کے ساتھ ٹوٹا ہوا اصول", i_k4v: "محفوظ",
  i_s3_eyebrow: "پلیٹ فارم کی صلاحیتیں", i_s3_t: "بغیر من گھڑت جواب کے منصوبہ بندی",
  i_stream: "پیغامات کا سلسلہ", i_conflict: "تضاد پکڑا گیا", i_conflict_ex: "3,000 کلو بوجھ > 1,500 کلو ٹرک", i_rejected: "مسترد",
  i_c1_t: "فوری تضاد نگران", i_c1_d: "تجاویز حقائق نہیں بدلتیں۔ ہر تجویز وزن، سڑک اور فنڈ کے اصولوں پر جانچی جاتی ہے اور ٹوٹے اصول کے ساتھ مسترد ہوتی ہے۔",
  i_math: "100٪ کوڈ حساب", i_zero: "ماڈل کوئی حساب نہیں کرتا", i_formula: "خوراک + طبی + پناہ + ٹرانسپورٹ",
  i_c2_t: "یقینی حساب", i_c2_d: "ماڈل صرف پڑھتا ہے۔ سادہ Python راشن، چکر، دواؤں کے پیک، شفٹیں اور فنڈ کا حساب ہر دن کے لیے کرتا ہے۔",
  i_o1: "گنجائش ✓", i_o2: "کولڈ چین ✓", i_o3: "فنڈ ✓",
  i_c3_t: "چھ سخت جانچیں", i_c3_d: "کیمپ کی گنجائش، فنڈ، گاڑیوں کا وزن، سڑک تک رسائی، کولڈ چین دوائیں اور رضاکاروں کے اوقات ہر بار جانچے جاتے ہیں۔",
  i_f_title: "پیغام اندر، درست منصوبہ باہر۔", i_f_sub: "ہر شرط کی تصدیق۔ ہر تضاد درج۔ آپ کا امدادی آپریشن چلانے کے لیے تیار۔",
  i_cta: "اپنا امدادی منصوبہ بنائیں", i_doc_title: "پیغام اندر، درست منصوبہ باہر",
  model_lbl: "ماڈل", ch_area_shelter: "کیمپ کی گنجائش کے مقابلے میں پناہ گزین", ch_area_food: "ضرورت کے مقابلے میں فراہم کردہ راشن (کلو)", ch_area_transport: "ہر چکر کی لاگت", ch_area_medical: "ہر کیمپ کے لیے دواؤں کے پیک", ch_area_budget: "آج کا خرچ، استعمال کے لحاظ سے", ch_area_shifts: "درکار عملے کے مقابلے میں مقرر عملہ", short_by: "{n} کم", ch_not_deliverable: "کولڈ چین دوا نہیں پہنچ سکتی", model_runs_on: "{fb} پر چلتا ہے", no_key: "ابھی کلید نہیں", model_uses: "کلید شامل ہونے تک جواب {fb} دے گا", answered: "جواب دیا: {label} · {model}",
  edit: "ترمیم", save_reprocess: "محفوظ کریں اور دوبارہ چلائیں", cancel: "منسوخ", edited: "ترمیم شدہ", reprocessing: "دوبارہ چل رہا ہے…",
  edit_hint: "ماڈل صرف یہی پیغام دوبارہ پڑھے گا؛ باقی منصوبہ وہی رہے گا۔", how_edited: "ترمیم کے بعد دوبارہ چلایا گیا",
  edit_label: "پیغام {n} میں ترمیم",
  nav_partners: "شراکت دار", title_partners: "تعاون کے شراکت دار",
  pt_d: "این جی اوز، فلاحی تنظیمیں اور ہسپتال تلاش کریں اور منصوبے کی کمی پوری کرنے میں ان سے مدد مانگیں۔",
  pt_search: "نام، شہر، خدمت یا نوٹ سے تلاش کریں", pt_all: "سب", pt_ngo: "این جی اوز", pt_welfare: "فلاحی تنظیمیں", pt_hospital: "ہسپتال",
  k_ngo: "این جی او", k_welfare: "فلاحی تنظیم", k_hospital: "ہسپتال", pt_any_service: "کوئی بھی خدمت", pt_match: "منصوبے کی ضرورت کے مطابق",
  pt_needs: "آپ کے منصوبے میں کمی:", pt_no_needs: "موجودہ منصوبے میں کوئی کمی نہیں۔", pt_can_help: "{s} میں مدد کر سکتے ہیں",
  pt_demo: "ڈیمو", pt_demo_note: "ڈیمو فہرست فرضی ہے۔ جن اداروں کے ساتھ آپ کام کرتے ہیں انہیں شامل کریں۔",
  pt_count: "{t} میں سے {n} شراکت دار", pt_none: "کوئی شراکت دار نہیں ملا۔", pt_add: "+ شراکت دار شامل کریں", pt_contact: "رابطہ", pt_remove: "ہٹائیں",
  pt_beds: "{n} بستر", pt_confirm_remove: "{name} کو شراکت داروں سے ہٹائیں؟", pt_reset: "ڈیمو فہرست بحال کریں",
  pt_confirm_reset: "شامل کیے گئے شراکت دار اور رابطوں کا ریکارڈ ختم کر کے ڈیمو فہرست بحال کریں؟",
  s_food: "خوراک", s_shelter: "پناہ", s_water: "صاف پانی", s_medical: "طبی", s_trauma: "زخمیوں کا علاج", s_maternity: "زچگی",
  s_women_children: "خواتین اور بچے", s_cold_chain: "کولڈ چین", s_blood: "بلڈ بینک", s_ambulance: "ایمبولینس", s_transport: "ٹرانسپورٹ", s_volunteers: "رضاکار",
  c_title: "{name} سے رابطہ", c_email: "ای میل", c_whatsapp: "واٹس ایپ", c_sms: "ایس ایم ایس", c_subject: "موضوع", c_body: "پیغام",
  c_sender: "آپ کا نام / ادارہ", c_open_email: "ای میل ایپ میں کھولیں", c_open_whatsapp: "واٹس ایپ کھولیں", c_open_sms: "ایس ایم ایس ایپ کھولیں",
  c_copy: "متن کاپی کریں", c_copied: "کاپی ہو گیا", c_note: "آپ کی اپنی ای میل، واٹس ایپ یا ایس ایم ایس ایپ اس متن کے ساتھ کھلے گی۔ وہاں بھیجیں دبانے تک کچھ نہیں جاتا۔",
  c_no_email: "ای میل پتہ موجود نہیں۔", c_no_phone: "فون نمبر موجود نہیں۔",
  tpl_subject: "تعاون کی درخواست: {families} خاندانوں کے لیے سیلاب امداد",
  tpl_body: "محترم {contact}،\n\nہم {days} دنوں{dates} کے لیے {families} بے گھر خاندانوں ({people} افراد) کی سیلاب امداد کو منظم کر رہے ہیں۔ ہمارے منصوبے میں یہ کمیاں ہیں:\n{needs}\n\n{org} {services} فراہم کرتا ہے، جو براہ راست مدد کرے گا۔ کیا ہم اس ہفتے سامان، عملے یا ریفرل کے بارے میں بات کر سکتے ہیں؟\n\nہمارا منصوبہ چھ اصولوں پر جانچا جاتا ہے: کیمپ کی گنجائش، فنڈ کی حد، گاڑیوں کا وزن، سڑک تک رسائی، کولڈ چین اور رضاکاروں کے اوقات۔\n\nشکریہ،\n{sender}",
  tpl_noplan: "محترم {contact}،\n\nہم سیلاب امداد کا انتظام کر رہے ہیں اور {services} میں {org} کے ساتھ کام کرنا چاہتے ہیں۔ کیا ہم اس ہفتے بات کر سکتے ہیں؟\n\nشکریہ،\n{sender}",
  tpl_dates: " ({from} سے {to} تک)", tpl_none: "- فی الحال کوئی نہیں",
  o_h: "رابطوں کا ریکارڈ", o_d: "بھیجی گئی درخواستیں اور ان کی موجودہ حالت۔", o_none: "ابھی کوئی رابطہ نہیں۔",
  o_when: "کب", o_partner: "شراکت دار", o_channel: "ذریعہ", o_status: "حالت",
  st_o_drafted: "مسودہ", st_o_sent: "بھیجا گیا", st_o_replied: "جواب آیا", st_o_agreed: "متفق", st_o_declined: "انکار",
  a_title: "شراکت دار شامل کریں", a_name: "نام", a_kind: "قسم", a_city: "شہر", a_province: "صوبہ", a_services: "خدمات",
  a_person: "رابطہ شخص", a_email: "ای میل", a_phone: "فون", a_whatsapp: "واٹس ایپ (اگر مختلف ہو)", a_beds: "بستر", a_notes: "نوٹس", a_save: "محفوظ کریں",
  install: "ایپ انسٹال کریں", installed: "انسٹال شدہ", offline: "آف لائن: آخری محفوظ منصوبہ دکھایا جا رہا ہے۔",
};

const rm: Dict = {
  brand: "Selab Imdad Planner",
  theme_light: "Roshan", theme_dark: "Tareek", theme_to_dark: "Tareek theme par jayen", theme_to_light: "Roshan theme par jayen",
  read: "Sun lijiye", stop: "Sunna band karein", no_voice: "Is device par Urdu awaz nahi hai, is liye khulasa English mein parha ja raha hai.",
  no_speech: "Yeh browser buland awaz mein nahi parh sakta.",
  download: "Download", dl_report: "Mukammal report (HTML)", dl_pdf: "Print / PDF save karein", dl_csv: "Rozana mansooba (CSV)",
  dl_json: "Mansoobay ka data (JSON)", dl_trace: "Model trace (TXT)", language: "Zaban",
  nav_overview: "Jaiza", nav_ops: "Karrawaiyan", nav_budget: "Budget", nav_dec: "Faislay", nav_intro: "← Taaruf",
  title_overview: "Imdad ka jaiza", title_ops: "Karrawaiyan", title_budget: "Budget", title_dec: "Faislay",
  kicker: "Selab imdadi karrawaiyan", search: "Paighamat aur trace talash karein", search_count: "{m} paigham · {t} trace",
  side_none: "Abhi koi operation nahi", side_days: "{n} din ka operation", side_reads: "{model} se parhta hai", side_state: "out/state.json se taza haalat",
  runs_one: "{n} run", runs_many: "{n} runs", open_menu: "Menu kholein", close_menu: "Menu band karein", views: "Hissay",
  b_none: "Abhi koi mansooba nahi. Neechay field paighamat dalein ya demo load karein.",
  b_ok: "Mansooba durust · {c} mein se {p} jaanchein kamyab · {n} paighamat se {how}", how_built: "banaya gaya", how_updated: "update kiya gaya",
  b_fail: "Mansoobay mein khamiyan: {list}", b_busy: "Paighamat parhay ja rahe hain aur mansooba dobara ban raha hai…", fail_trace: "Nakami ka trace",
  pass: "THEEK", fail: "NAKAAM",
  "Camp capacity kept": "Camp ki gunjaish barqarar", "No fund overspent": "Koi fund had se zyada kharch nahi", "Vehicle weight limits kept": "Gaariyon ki wazan ki had barqarar",
  "Road restrictions kept": "Sarak ki pabandiyan barqarar", "Medicines in powered cold box": "Dawaiyan bijli walay cold box mein", "Volunteer daily hours kept": "Razakaron ke rozana auqat barqarar",
  m_families: "Mansoobay mein khandan", m_people: "{n} afraad", m_noplan: "Koi faal mansooba nahi", m_spent: "Kharch shuda budget", m_left: "{x} baqi",
  m_load: "Neechay paighamat dalein", m_ration: "Rozana ration", m_trips: "Rozana {n} chakkar", m_checks: "Jaanchein",
  m_warn: "{n} kami ki warnings", m_nowarn: "Koi kami nahi", kg: "kg",
  ch_h: "Aik nazar mein", ch_d: "Mansooba teen tasveeron mein. Durust adad ke liye kisi bhi bar par cursor layein.",
  ch_camps: "Campon ki gunjaish · din {d}", ch_camps_d: "Har camp ki gunjaish ke muqablay mein panah lene walay afraad",
  ch_spend: "Rozana akhrajaat", ch_spend_d: "Har din kharch honay walay rupay, istemal ke lehaz se",
  ch_out: "Har paigham ka nateeja", ch_out_d: "{n} paighamat parhay gaye",
  ch_table: "Table mein dikhayein", ch_chart: "Chart mein dikhayein", people: "afraad", capacity: "gunjaish", full: "bhara hua", day: "Din", total: "Kul",
  feed_h: "Planner ko paighamat dein",
  feed_d: "Field paighamat (English ya Roman Urdu) dalein, .txt file dalein ya demo load karein. 6 ya zyada paighamat naya operation shuru karte hain; kam paighamat mansooba update karte hain.",
  mode: "Tareeqa", mode_auto: "Khudkar", mode_new: "Naya operation", mode_update: "Update", try: "Azmayein:",
  try1: "Ration ki qeemat barhi", try2: "Roman Urdu mein tadaad", try3: "Zyada ladi van",
  count_one: "{n} paigham", count_many: "{n} paighamat", will_new: "naya operation shuru hoga", will_update: "mojooda mansooba update hoga",
  ctrl_enter: "Chalanay ke liye Ctrl + Enter", loaded: "{f} load ho gayi", demo_loaded: "Demo load ho gaya: 13 paighamat",
  btn_demo: "Demo load karein", btn_upload: ".txt upload karein", btn_reset: "Saaf karein", btn_build: "Mansooba banayein", btn_update: "Mansooba update karein", planning: "Mansooba ban raha hai…",
  confirm_reset: "Mojooda operation saaf karein? Iska mansooba, paighamat aur trace delete ho jayenge.", messages: "Paighamat",
  att_h: "Tawajjo talab", att_d: "Mansoobay mein kamiyan, aur woh usool jo code nafiz nahi kar sakta.", last_update: "Aakhri update:",
  plan: "Mansooba", msg: "Paigham", check_hand: "Khud jaanchein",
  story_h: "Paigham se mansoobay tak", story_hint: "Mansoobay ki tahein alag hotay dekhne ke liye neechay scroll karein.",
  s1_t: "Parhna", s1_d: "Aik model call har paigham parhti hai, English ho ya Roman Urdu, aur haqaiq nikalti hai. Model koi hisaab nahi karta.",
  s2_t: "Jaanch", s2_d: "Saada code tazadaat hal karta hai: khandanon ki zyada tadaad maani jati hai, taza tareen qeemat maani jati hai, aur har bhejnay wala sirf apni cheez badal sakta hai.",
  s3_t: "Mansooba", s3_d: "Panah, khurak, transport, dawaiyan aur razakaron ki shiftein har camp aur har din ke liye, har fund ki had mein reh kar tay ki jati hain.",
  s4_t: "Tasdeeq", s4_d: "Mansooba tabhi qaim rehta hai jab chhe jaanchein kamyab hon: gunjaish, fund, wazan, sarkein, cold chain aur razakaron ke auqat.",
  lay1: "Paighamat", lay2: "Tadaad", lay3: "Kharch", lay4: "Mansooba", lay_read: "{n} parhay gaye", lay_fam: "{n} khandan", lay_checks: "{c} mein se {p}",
  dp_h: "Rozana mansooba", all: "Sab", shelter: "Panah", food: "Khurak", transport: "Transport", medical: "Tibbi", budget: "Budget", shifts: "Shiftein",
  day_issues: "Din {d} par {n} masail:", nothing: "Kuch tay nahi.",
  "Priority when short: medicine run first, then food, then shelter; larger camps first.": "Kami ki soorat mein tarjeeh: pehle dawaiyan, phir khurak, phir panah; baray camp pehle.",
  tr_h: "Trace", tr_d: "Har model call, number ke saath, uska hissa, input, output aur tokens.", call: "Call", failed: "nakaam",
  read_raw: "Mukammal trace parhein ▾", hide_raw: "Trace chhupayein ▴", extracted: "{m} paighamat se {f} haqaiq nikalay gaye (JSON tasdeeq shuda)",
  tot_tokens: "Kul tokens", calls_one: "{n} call", calls_many: "{n} calls",
  tr_demo: "Token ki tadaad seedha provider ki API se aati hai.",
  no_trace: "Abhi koi trace nahi.", no_trace_q: "\"{q}\" se koi trace nahi mila",
  fp_h: "Funds", fp_d: "Raqam aik fund se doosray mein nahi jati; jaari shuda qiston ka khayal rakha jata hai.", total_committed: "Kul kharch",
  where_h: "Raqam kahan jati hai", where_d: "Tamam {n} dinon mein istemal ke lehaz se akhrajaat.", left_all: "Tamam funds mein baqi", by_day_h: "Rozana akhrajaat", use: "Istemal",
  dec_h: "Faislay", dec_d: "Mutazad haqaiq kaise tay huay.", msgs_h: "Paighamat", msgs_d: "Har paigham ne mansoobay par kya asar dala, aur kyun.",
  c_from: "Bhejnay wala", c_msg: "Paigham", c_status: "Haalat", live_update: "taza update", no_msgs: "Abhi koi paigham nahi.", no_msgs_q: "\"{q}\" se koi paigham nahi mila",
  st_applied: "Nafiz", st_rejected: "Mustarad", st_superseded: "Tabdeel shuda", st_manual: "Khud jaanchein", st_ignored: "Ghair mutaliq",
  why_ignored: "Imdadi operation se mutaliq nahi; is se koi haqeeqat nahi li gayi.", why_manual: "Koi usool ise nafiz nahi kar sakta; coordinator khud jaanchay.",
  why_applied_one: "1 haqeeqat parhi gayi: {types}.", why_applied_many: "{n} haqaiq parhay gaye: {types}.",
  col_camp: "Camp", col_families: "Khandan", col_people: "Afraad", col_capacity: "Gunjaish", col_msg: "Paigham no.", col_kg: "Kg",
  "col_needed kg": "Darkaar kg", col_rs: "Laagat (Rs)", col_vehicle: "Gaari", col_to: "Manzil", col_carries: "Samaan", "col_new packs": "Naye pack",
  "col_cold-chain": "Cold chain", col_use: "Istemal", "col_spent today": "Aaj ka kharch", col_time: "Waqt", col_who: "Kaun", col_assigned: "Muqarrar",
  col_needed: "Darkaar", col_separate: "Alag jagah ({g})",
  sp_intro: "Selab imdadi mansoobay ka khulasa.", sp_none: "Abhi koi faal mansooba nahi.",
  sp_main: "{days} dinon ke liye {families} khandan, {people} afraad.",
  sp_money: "Kharch shuda budget {spent}. Tamam funds mein {left} baqi.",
  sp_checks_ok: "Tamam {c} hifazati jaanchein kamyab hain.", sp_checks_bad: "{c} mein se {f} jaanchein nakaam: {list}.",
  sp_warn: "{n} kami ki warnings. Pehli yeh hai: {first}.", sp_nowarn: "Koi kami nahi.",
  sp_rej: "{n} paighamat mustarad ya tabdeel huay.", rs: "Rs",
  i_skip: "Taaruf chhorein →", i_replay: "Dobara dekhein", i_open: "Planner kholein", i_tag: "Khudkar · Usoolon se jaancha",
  i_nav1: "Paighamat", i_nav2: "Zinda Mansooba", i_nav3: "Jaanch", i_nav4: "Aaghaz",
  i_eyebrow: "Selab imdad ki khudkar zehanat", i_t1: "Field Paighamat Ko", i_t2: "Badlein", i_t3: "Imdadi Mansoobon Mein",
  i_sub: "Paigham andar, durust mansooba bahar. Zilai ahkamaat, suppliers ki qeematein aur gaon se Roman Urdu updates mil kar paanch din ka aisa mansooba banti hain jo chhe sakht jaanchon se guzarta hai.",
  i_b1: "Zila · Khandanon ki tadaad", i_b2: "Supplier · Ration ki qeemat", i_b3: "Roman Urdu · Kal raat ki khabar", i_b4: "Transport · Truck aur van",
  i_b5: "Donor · Fund", i_b6: "Tibbi · Doctor ke auqat", i_b7: "Gaon · Pul band",
  i_s2_eyebrow: "Imdadi amal ka engine", i_s2_t1: "Jahan Bikhray Paighamat Miltay Hain", i_s2_t2: "Zehanat Se",
  i_s2_sub: "Aik model call English aur Roman Urdu updates parhti hai. Saada Python tay karta hai ke kaun kya badal sakta hai, har camp aur din ka mansooba banata hai aur ghair mehfooz tajaweez rokta hai.",
  i_core: "Imdadi Markaz", i_pipeline: "Marahil", i_m1: "Mansoobay ka jaiza", i_m2: "Rozana karrawaiyan", i_m3: "Model trace ({n})", i_m4: "Mustarad karne wala nigran",
  i_synced: "Haalat mehfooz · out/state.json", i_checks: "{c} mein se {p} jaanchein kamyab", i_checks_bad: "{c} mein se {p} jaanchein — khamiyan dekhein",
  i_plan_t: "{n} Din ka Imdadi Mansooba", i_plan_t0: "Khudkar Imdadi Mansooba", i_plan_sub: "{m} paighamat · {f} khandan · {p} afraad",
  i_plan_sub0: "Khandan · camp · fund · gaariyan · razakar", i_toast0: "Taza tareen qeemat aur zyada tadaad maani jati hai",
  i_k1: "Panah mein khandan", i_k1d: "Camp ki gunjaish kabhi paar nahi hoti", i_k1v: "Gunjaish ke mutabiq", i_k2: "Rozana ration", i_k2d: "Khandan × fi khandan kg", i_k2v: "Khudkar hisaab",
  i_k3: "Baqi fund", i_k3d: "Raqam funds ke darmiyan muntaqil nahi hoti", i_k3v: "Had ke andar", i_k4: "Mustarad updates", i_k4d: "Har aik ke saath toota hua usool", i_k4v: "Mehfooz",
  i_s3_eyebrow: "Platform ki salahiyatein", i_s3_t: "Baghair Man Gharat Jawab ke Mansooba Bandi",
  i_stream: "Paighamat ka silsila", i_conflict: "Tazaad pakra gaya", i_conflict_ex: "3,000 kg bojh > 1,500 kg truck", i_rejected: "MUSTARAD",
  i_c1_t: "Fauri Tazaad Nigran", i_c1_d: "Tajaweez haqaiq nahi badaltin. Har tajweez wazan, sarak aur fund ke usoolon par jaanchi jati hai aur tootay usool ke saath mustarad hoti hai.",
  i_math: "100% Code Hisaab", i_zero: "Model koi hisaab nahi karta", i_formula: "Khurak + Tibbi + Panah + Transport",
  i_c2_t: "Yaqeeni Hisaab", i_c2_d: "Model sirf parhta hai. Saada Python ration, chakkar, dawaon ke pack, shiftein aur fund ka hisaab har din ke liye karta hai.",
  i_o1: "Gunjaish ✓", i_o2: "Cold chain ✓", i_o3: "Fund ✓",
  i_c3_t: "Chhe Sakht Jaanchein", i_c3_d: "Camp ki gunjaish, fund, gaariyon ka wazan, sarak tak rasai, cold chain dawaiyan aur razakaron ke auqat har baar jaanchay jatay hain.",
  i_f_title: "Paigham andar. Durust mansooba bahar.", i_f_sub: "Har shart ki tasdeeq. Har tazaad darj. Aapka imdadi operation chalanay ke liye tayyar.",
  i_cta: "Apna imdadi mansooba banayein", i_doc_title: "Paigham andar, durust mansooba bahar",
  model_lbl: "Model", model_runs_on: "{fb} par chalta hai", ch_area_shelter: "Camp ki gunjaish ke muqablay mein panah guzeen", ch_area_food: "Zaroorat ke muqablay mein faraham ration (kg)", ch_area_transport: "Har chakkar ki laagat", ch_area_medical: "Har camp ke liye dawaon ke pack", ch_area_budget: "Aaj ka kharch, istemal ke lehaz se", ch_area_shifts: "Darkaar staff ke muqablay mein muqarrar staff", short_by: "{n} kam", ch_not_deliverable: "cold chain dawa nahi pohanch sakti", no_key: "abhi key nahi", model_uses: "key add honay tak jawab {fb} dega", answered: "Jawab diya: {label} · {model}",
  edit: "Tarmeem", save_reprocess: "Save karein aur dobara chalayein", cancel: "Mansookh", edited: "tarmeem shuda", reprocessing: "Dobara chal raha hai…",
  edit_hint: "Model sirf yahi paigham dobara parhay ga; baqi mansooba wohi rahay ga.", how_edited: "tarmeem ke baad dobara chalaya gaya",
  edit_label: "Paigham {n} mein tarmeem",
  nav_partners: "Shirakat-dar", title_partners: "Taawun ke shirakat-dar",
  pt_d: "NGOs, falahi tanzeemein aur hospitals talash karein aur mansoobay ki kami poori karne mein unse madad mangein.",
  pt_search: "Naam, shehar, khidmat ya note se talash karein", pt_all: "Sab", pt_ngo: "NGOs", pt_welfare: "Falahi tanzeemein", pt_hospital: "Hospitals",
  k_ngo: "NGO", k_welfare: "Falahi tanzeem", k_hospital: "Hospital", pt_any_service: "Koi bhi khidmat", pt_match: "Mansoobay ki zaroorat ke mutabiq",
  pt_needs: "Aapke mansoobay mein kami:", pt_no_needs: "Mojooda mansoobay mein koi kami nahi.", pt_can_help: "{s} mein madad kar saktay hain",
  pt_demo: "Demo", pt_demo_note: "Demo list farzi hai. Jin idaron ke saath aap kaam karte hain unhein shamil karein.",
  pt_count: "{t} mein se {n} shirakat-dar", pt_none: "Koi shirakat-dar nahi mila.", pt_add: "+ Shirakat-dar shamil karein", pt_contact: "Rabta", pt_remove: "Hatayein",
  pt_beds: "{n} bistar", pt_confirm_remove: "{name} ko shirakat-daron se hatayein?", pt_reset: "Demo list bahal karein",
  pt_confirm_reset: "Shamil kiye gaye shirakat-dar aur rabton ka record khatam kar ke demo list bahal karein?",
  s_food: "Khurak", s_shelter: "Panah", s_water: "Saaf paani", s_medical: "Tibbi", s_trauma: "Zakhmiyon ka ilaj", s_maternity: "Zachgi",
  s_women_children: "Khawateen aur bachay", s_cold_chain: "Cold chain", s_blood: "Blood bank", s_ambulance: "Ambulance", s_transport: "Transport", s_volunteers: "Razakar",
  c_title: "{name} se rabta", c_email: "Email", c_whatsapp: "WhatsApp", c_sms: "SMS", c_subject: "Mauzoo", c_body: "Paigham",
  c_sender: "Aapka naam / idara", c_open_email: "Email app mein kholein", c_open_whatsapp: "WhatsApp kholein", c_open_sms: "SMS app kholein",
  c_copy: "Text copy karein", c_copied: "Copy ho gaya", c_note: "Aapki apni email, WhatsApp ya SMS app is text ke saath khulay gi. Wahan send dabanay tak kuch nahi jata.",
  c_no_email: "Email address mojood nahi.", c_no_phone: "Phone number mojood nahi.",
  tpl_subject: "Taawun ki darkhwast: {families} khandanon ke liye selab imdad",
  tpl_body: "Mohtaram {contact},\n\nHum {days} dinon{dates} ke liye {families} beghar khandanon ({people} afraad) ki selab imdad munazzam kar rahe hain. Hamaray mansoobay mein yeh kamiyan hain:\n{needs}\n\n{org} {services} faraham karta hai, jo seedhi madad karay ga. Kya hum is haftay samaan, staff ya referral ke baare mein baat kar saktay hain?\n\nHamara mansooba chhe usoolon par jaancha jata hai: camp ki gunjaish, fund ki had, gaariyon ka wazan, sarak tak rasai, cold chain aur razakaron ke auqat.\n\nShukriya,\n{sender}",
  tpl_noplan: "Mohtaram {contact},\n\nHum selab imdad ka intezam kar rahe hain aur {services} mein {org} ke saath kaam karna chahte hain. Kya hum is haftay baat kar saktay hain?\n\nShukriya,\n{sender}",
  tpl_dates: " ({from} se {to} tak)", tpl_none: "- filhaal koi nahi",
  o_h: "Rabton ka record", o_d: "Bheji gayi darkhwastein aur unki mojooda haalat.", o_none: "Abhi koi rabta nahi.",
  o_when: "Kab", o_partner: "Shirakat-dar", o_channel: "Zariya", o_status: "Haalat",
  st_o_drafted: "Masauda", st_o_sent: "Bheja gaya", st_o_replied: "Jawab aaya", st_o_agreed: "Muttafiq", st_o_declined: "Inkaar",
  a_title: "Shirakat-dar shamil karein", a_name: "Naam", a_kind: "Qisam", a_city: "Shehar", a_province: "Soobah", a_services: "Khidmaat",
  a_person: "Rabta shakhs", a_email: "Email", a_phone: "Phone", a_whatsapp: "WhatsApp (agar mukhtalif ho)", a_beds: "Bistar", a_notes: "Notes", a_save: "Save karein",
  install: "App install karein", installed: "Install shuda", offline: "Offline: aakhri mehfooz mansooba dikhaya ja raha hai.",
};

const DICTS: Record<Lang, Dict> = { en, ur, rm };

export type T = (key: string, params?: Record<string, string | number>) => string;

const fill = (s: string, params?: Record<string, string | number>) => {
  if (params) for (const [k, v] of Object.entries(params)) s = s.split(`{${k}}`).join(String(v));
  return s;
};

/** English-only translator, used where a fallback must be English whatever the UI language. */
export const englishT: T = (key, params) => fill(en[key] ?? key, params);

interface Ctx {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: T;
  dir: "ltr" | "rtl";
}
const I18n = createContext<Ctx | null>(null);

function initialLang(): Lang {
  try {
    const saved = localStorage.getItem("relief-lang") as Lang | null;
    if (saved && saved in DICTS) return saved;
  } catch { /* storage unavailable */ }
  return "en";
}

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang);
  const dir = lang === "ur" ? "rtl" : "ltr";

  useEffect(() => {
    document.documentElement.lang = lang === "rm" ? "ur-Latn" : lang;
    document.documentElement.dir = dir;
  }, [lang, dir]);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try { localStorage.setItem("relief-lang", l); } catch { /* ignore */ }
  }, []);

  const t = useCallback<T>((key, params) => fill(DICTS[lang][key] ?? en[key] ?? key, params), [lang]);

  const value = useMemo(() => ({ lang, setLang, t, dir: dir as "ltr" | "rtl" }), [lang, setLang, t, dir]);
  return <I18n.Provider value={value}>{children}</I18n.Provider>;
}

export function useI18n() {
  const c = useContext(I18n);
  if (!c) throw new Error("useI18n outside LangProvider");
  return c;
}

/** Plural helper: picks `${base}_one` or `${base}_many`. */
export const plural = (t: T, base: string, n: number, params: Record<string, string | number> = {}) =>
  t(`${base}_${n === 1 ? "one" : "many"}`, { n, ...params });

/** Column header for plan tables: translated when known, otherwise tidied (no underscores). */
export function colLabel(t: T, key: string) {
  const sep = key.match(/^separate area:\s*(.+)$/i);
  if (sep) return t("col_separate", { g: sep[1].replace(/_/g, " ") });
  const k = `col_${key}`;
  const out = t(k);
  return out === k ? key.replace(/_/g, " ") : out;
}
