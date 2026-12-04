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
}

export interface Info {
  model: string | null;
  busy: boolean;
}

export interface Result {
  kind: "FULL RUN" | "UPDATE";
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
