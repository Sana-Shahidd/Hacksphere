export type Cell = string | number | boolean | null;
export type Row = Record<string, Cell>;

export const AREAS = ["shelter", "food", "transport", "medical", "budget", "shifts"] as const;
export type Area = (typeof AREAS)[number];

export interface Day extends Record<Area, Row[]> {
  day: number;
  date: string;
}

export interface Fund {
  fund: string;
  covers: string;
  amount: number;
  spent: number;
  left: number;
  msg: number;
}

export interface Plan {
  figures: Record<string, number>;
  days: Day[];
  funds: Fund[];
  problems: string[];
  unenforced: { msg: number; area: string; rule: string }[];
  checks: Record<string, boolean>;
  priority: string;
}

export interface Fact {
  type: string;
  [key: string]: unknown;
}

export interface Message {
  id: number;
  text: string;
  sender: string;
  date: string | null;
  relevant: boolean;
  facts: Fact[];
  live: boolean;
  edited?: boolean;
}

export interface Rejection {
  msg: number;
  area: string;
  reason: string;
}

export interface Call {
  n: number;
  model: string;
  area: string;
  input: string;
  output: string;
  usage: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number } | null;
  provider?: string;
  requested?: string;
  note?: string;
}

export type ProviderId = "gemini" | "claude" | "gpt" | "perplexity" | "groq";

export interface Provider {
  id: ProviderId;
  label: string;
  model: string | null;
  ready: boolean;
  /** Why it can't be used right now ("" when ready). */
  missing: string;
}

export interface AnsweredBy {
  requested: ProviderId;
  used: ProviderId;
  label: string;
  model: string;
  /** Set when another provider answered instead of the requested one. */
  note: string;
}

export interface Info {
  model: string | null;
  busy: boolean;
  providers?: Provider[];
}

export interface Result {
  kind: "FULL RUN" | "UPDATE" | "EDIT";
  answered_by?: AnsweredBy;
  plan: Plan;
  rejected: Rejection[];
  decisions: string[];
  changes: string[];
  messages: Message[];
  trace: Call[];
  runs: [string, number, number][];
  trace_text: string;
}

export type State = (Result & { empty?: false; info: Info }) | { empty: true; info: Info };

export type Mode = "auto" | "new" | "update";

export type PartnerKind = "ngo" | "welfare" | "hospital";
export const SERVICES = ["food", "shelter", "water", "medical", "trauma", "maternity", "women_children", "cold_chain",
  "blood", "ambulance", "transport", "volunteers"] as const;
export type Service = (typeof SERVICES)[number];

export interface Partner {
  id: string;
  name: string;
  kind: PartnerKind;
  city: string;
  province: string;
  services: Service[];
  contact_person: string;
  email: string;
  phone: string;
  whatsapp: string;
  notes: string;
  beds?: number;
  demo: boolean;
}

export type Channel = "email" | "whatsapp" | "sms" | "copy";
export type OutreachStatus = "drafted" | "sent" | "replied" | "agreed" | "declined";

export interface Outreach {
  id: string;
  partner_id: string;
  partner: string;
  channel: Channel;
  subject: string;
  body: string;
  status: OutreachStatus;
  at: string;
}

export interface PartnerData {
  partners: Partner[];
  outreach: Outreach[];
}
