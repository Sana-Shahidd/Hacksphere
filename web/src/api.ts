import type { Mode, ProviderId, Result, State } from "./types";

export class ApiError extends Error {
  constructor(message: string, public traceText = "") {
    super(message);
  }
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, init);
  } catch {
    throw new ApiError("Cannot reach the planner server. Is `python server.py` running?");
  }
  const data = await res.json().catch(() => ({ error: `Server returned ${res.status}` }));
  if (!res.ok) throw new ApiError(data.error ?? `Server returned ${res.status}`, data.trace_text ?? "");
  return data as T;
}

const post = (body: unknown): RequestInit => ({
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

export const getState = () => call<State>("/api/state");
export const getSample = () => call<{ text: string }>("/api/sample");
export const runPlan = (text: string, mode: Mode, provider: ProviderId) => call<Result>("/api/run", post({ text, mode, provider }));
export const editMessage = (id: number, text: string, provider: ProviderId) => call<Result>("/api/edit", post({ id, text, provider }));
export const resetPlan = () => call<{ empty: true }>("/api/reset", post({}));
