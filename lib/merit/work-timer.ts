import { validId } from "./outcomes";

// The timer lives in this tab. No student profile, provider URLs or account data.
export const TIMER_KEY = "meritously.work-timer.v1";
export const SESSION_LIMIT_SECONDS = 2 * 60 * 60;
type Phase = "running" | "paused" | "review";
export type WorkSession = {
  awardId: string;
  phase: Phase;
  at: number;
  elapsedMs: number;
  limitSeconds: number;
  reason: "clock" | "limit" | "away" | null;
};
type View = {
  session: WorkSession | null;
  volatile: boolean;
  checking: boolean;
  busy: boolean;
};

export function timerLimit(seconds: number) {
  return Number.isFinite(seconds) ? Math.max(0, Math.min(Math.floor(seconds), SESSION_LIMIT_SECONDS)) : 0;
}

export function readWorkSession(raw: string | null): WorkSession | null {
  if (!raw) return null;
  try {
    const s = JSON.parse(raw);
    if (!s || !validId(s.awardId) ||
        !["running", "paused", "review"].includes(s.phase) ||
        !Number.isSafeInteger(s.at) || s.at < 0 ||
        !Number.isSafeInteger(s.limitSeconds) || s.limitSeconds < 1 || s.limitSeconds > SESSION_LIMIT_SECONDS ||
        !Number.isSafeInteger(s.elapsedMs) || s.elapsedMs < 0 || s.elapsedMs > s.limitSeconds * 1000 ||
        ![null, "clock", "limit", "away"].includes(s.reason)) return null;
    const { awardId, elapsedMs, limitSeconds, phase, at, reason } = s;
    return { awardId, elapsedMs, limitSeconds, phase, at, reason };
  } catch {
    return null;
  }
}

// Background tabs throttle intervals. Use elapsed time instead of counting callbacks.
// A new document has a different performance.timeOrigin, so only compare clocks
// during continuous use. Long gaps don't count as work.
export function advanceTimer(s: WorkSession, now: number, monotonicDelta?: number): WorkSession {
  if (s.phase !== "running") return s;
  const delta = now - s.at;
  if (delta > SESSION_LIMIT_SECONDS * 1000) {
    return { ...s, phase: "paused", reason: "away", at: now };
  }
  if (delta < 0 || (monotonicDelta !== undefined && Math.abs(monotonicDelta - delta) > 5000)) {
    return { ...s, phase: "paused", reason: "clock", at: now };
  }
  const elapsedMs = s.elapsedMs + delta;
  if (elapsedMs >= s.limitSeconds * 1000) {
    return { ...s, elapsedMs: s.limitSeconds * 1000, phase: "review", reason: "limit", at: now };
  }
  return { ...s, elapsedMs, at: now };
}

const empty: View = { session: null, volatile: false, checking: false, busy: false };
let view = empty;
const listeners = new Set<() => void>();
let baseline = 0;
let lastSave = 0;
let releaseLock: (() => void) | null = null;
let attempt = 0;
let pendingAward: string | null = null;

function publish(next: Partial<View>) {
  view = { ...view, ...next };
  listeners.forEach(fn => fn());
}

function saved() {
  try { return readWorkSession(window.sessionStorage.getItem(TIMER_KEY)); }
  catch { return null; }
}

function write(session: WorkSession | null) {
  try {
    if (session) window.sessionStorage.setItem(TIMER_KEY, JSON.stringify(session));
    else window.sessionStorage.removeItem(TIMER_KEY);
    lastSave = Date.now();
    return true;
  } catch { return false; }
}

function commit(session: WorkSession | null) {
  pendingAward = null;
  baseline = performance.now();
  const persisted = write(session);
  if (!session) {
    releaseLock?.();
    releaseLock = null;
  }
  publish({ session, checking: false, busy: false, volatile: !persisted });
}

function acquire(session: WorkSession, restored: boolean) {
  if (view.checking || releaseLock) return;
  const ticket = ++attempt;
  const begin = () => {
    if (ticket !== attempt) return;
    commit(restored ? advanceTimer(session, Date.now()) : { ...session, at: Date.now() });
  };
  // Coordinate across same-origin tabs when possible, without writing identifiers
  // to localStorage. Never resume a sessionStorage clone while its owner is active.
  if (!navigator.locks?.request) return begin();
  pendingAward = session.awardId;
  publish({ checking: true, busy: false });
  void navigator.locks.request(TIMER_KEY, { ifAvailable: true }, lock => {
    if (ticket !== attempt) return;
    if (!lock) {
      if (restored) write(null);
      pendingAward = null;
      publish({ checking: false, busy: true, session: null });
      return;
    }
    return new Promise<void>(release => {
      releaseLock = release;
      begin();
    });
  }).catch(begin); // Restricted browsers can still enforce one session in this tab.
}

function tick(force = false) {
  const current = view.session;
  if (view.checking || current?.phase !== "running") return;
  const now = Date.now();
  const next = advanceTimer(current, now, performance.now() - baseline);
  if (force || next.phase !== "running" || now - lastSave >= 15000) return commit(next);
  baseline = performance.now();
  publish({ session: next });
}

function restore() {
  if (view.checking) return;
  if (view.session && (releaseLock || !navigator.locks?.request)) return tick(true);
  const existing = view.session ?? saved();
  if (existing) acquire(existing, true);
}

function leave() {
  tick(true);
  // A page restored from the back-forward cache must read fresh tab state.
  attempt++;
  pendingAward = null;
  releaseLock?.();
  releaseLock = null;
  if (!view.volatile) publish(empty);
  else if (view.checking) publish({ checking: false });
}

export const timerSnapshot = () => view;
export const serverTimerSnapshot = () => empty;

export function subscribeWorkTimer(fn: () => void) {
  listeners.add(fn);
  if (listeners.size === 1) restore();
  return () => listeners.delete(fn);
}

export function watchRunningTimer() {
  const update = () => tick(true);
  const interval = window.setInterval(() => tick(), 1000);
  window.addEventListener("focus", update);
  document.addEventListener("visibilitychange", update);
  return () => {
    window.clearInterval(interval);
    window.removeEventListener("focus", update);
    document.removeEventListener("visibilitychange", update);
  };
}

export function watchTimerPage() {
  window.addEventListener("pagehide", leave);
  window.addEventListener("pageshow", restore);
  return () => {
    window.removeEventListener("pagehide", leave);
    window.removeEventListener("pageshow", restore);
  };
}

export function getActiveTimerAward(): string | null {
  return pendingAward ?? view.session?.awardId ?? saved()?.awardId ?? null;
}

export function startWorkTimer(awardId: string, seconds: number) {
  const limitSeconds = timerLimit(seconds);
  if (!validId(awardId) || !limitSeconds || view.session || view.checking) return;
  acquire({ awardId, limitSeconds, phase: "running", at: Date.now(), elapsedMs: 0, reason: null }, false);
}

export function changeTimer(awardId: string, phase: Phase) {
  const current = view.session;
  if (current?.awardId !== awardId || view.checking) return;
  const now = Date.now();
  const next = advanceTimer(current, now, performance.now() - baseline);
  if (next.reason === "limit" || (current.phase === "running" && next.reason)) return commit(next);
  commit({ ...next, phase, at: now, reason: null });
}

export function clearWorkTimer(awardId?: string) {
  if (awardId && getActiveTimerAward() !== awardId) return;
  attempt++;
  commit(null);
}

// Consume exactly once before notifying the parent. An obsolete button must never
// submit a different timer's seconds or count the same log twice.
export function takeReviewedTime(session: WorkSession, maxSeconds: number) {
  const seconds = Math.floor(session.elapsedMs / 1000);
  if (session !== view.session || view.checking || session.phase !== "review" ||
      seconds < 1 || seconds > timerLimit(maxSeconds)) return 0;
  clearWorkTimer(session.awardId);
  return seconds;
}
