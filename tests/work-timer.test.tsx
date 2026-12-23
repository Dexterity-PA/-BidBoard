// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import WorkTimer from "@/components/merit/WorkTimer";
import {
  advanceTimer, clearWorkTimer, getActiveTimerAward, readWorkSession,
  SESSION_LIMIT_SECONDS, takeReviewedTime, TIMER_KEY, timerSnapshot, type WorkSession,
} from "@/lib/merit/work-timer";

const start = Date.parse("2026-12-23T12:00:00Z");
const initial: WorkSession = {
  awardId: "A123", phase: "running", at: start, elapsedMs: 4000,
  limitSeconds: SESSION_LIMIT_SECONDS, reason: null,
};
const props = { awardId: "A123", maxSeconds: 7200, onLog: vi.fn(), onOpenAward: vi.fn() };
const button = (name: string) => screen.getByRole("button", { name });
const click = (name: string) => fireEvent.click(button(name));
const advance = (seconds: number) => act(() => vi.advanceTimersByTime(seconds * 1000));

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(start);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  clearWorkTimer();
  sessionStorage.clear();
  vi.useRealTimers();
  Reflect.deleteProperty(navigator, "locks");
});

it("adds only working intervals after explicit review and consumes the result once", () => {
  render(<WorkTimer {...props}/>);
  click("Start timer");
  advance(25);
  click("Pause");
  advance(61);
  expect(screen.getByRole("timer").textContent).toBe("00:00:25");
  click("Resume");
  advance(40);
  click("Finish");
  advance(80);
  expect(props.onLog).not.toHaveBeenCalled();
  const stale = timerSnapshot().session!;
  click("Log 1 min 5 sec");
  expect(props.onLog).toHaveBeenCalledExactlyOnceWith(65);
  expect(takeReviewedTime(stale, props.maxSeconds)).toBe(0);
  expect(sessionStorage.getItem(TIMER_KEY)).toBeNull();
  expect(getActiveTimerAward()).toBeNull();
});

it("keeps elapsed time across award switches and never logs it to the other award", () => {
  const page = render(<WorkTimer {...props}/>);
  click("Start timer");
  advance(7);
  page.rerender(<WorkTimer {...props} awardId="B22"/>);
  expect(screen.queryByText("Start timer")).toBeNull();
  clearWorkTimer("B22");
  expect(getActiveTimerAward()).toBe("A123");
  click("Pause timer");
  click("Go to A123");
  expect(props.onOpenAward).toHaveBeenCalledExactlyOnceWith("A123");
  page.rerender(<WorkTimer {...props}/>);
  advance(25);
  click("Finish");
  click("Log 7 sec");
  expect(props.onLog).toHaveBeenCalledExactlyOnceWith(7);
});

it("restores a running session in this tab and counts elapsed time despite background throttling", () => {
  sessionStorage.setItem(TIMER_KEY, JSON.stringify({ ...initial, at: start - 125000 }));
  expect(getActiveTimerAward()).toBe("A123");
  render(<WorkTimer {...props}/>);
  expect(screen.getByRole("timer").textContent).toBe("00:02:09");
  advance(3);
  click("Finish");
  expect(readWorkSession(sessionStorage.getItem(TIMER_KEY))).toMatchObject({ phase: "review", elapsedMs: 132000 });
  click("Discard");
  click("Keep session");
  click("Discard");
  click("Discard session");
  expect(props.onLog).not.toHaveBeenCalled();
  expect(getActiveTimerAward()).toBeNull();
});

it("never counts pauses, overnight gaps, changed clocks or time beyond the session cap", () => {
  const later = start + 12 * 60 * 60 * 1000;
  expect(advanceTimer(initial, later)).toMatchObject({ phase: "paused", elapsedMs: 4000, reason: "away" });
  expect(advanceTimer(initial, start - 1)).toMatchObject({ phase: "paused", elapsedMs: 4000, reason: "clock" });
  expect(advanceTimer(initial, start + 60000, 25)).toMatchObject({ phase: "paused", elapsedMs: 4000, reason: "clock" });
  expect(advanceTimer({ ...initial, phase: "paused" }, later).elapsedMs).toBe(4000);
  expect(advanceTimer(initial, start + 7200000)).toMatchObject({ phase: "review", elapsedMs: 7200000, reason: "limit" });
});

it("pauses a restored session after a long interruption and allows fresh work", () => {
  sessionStorage.setItem(TIMER_KEY, JSON.stringify({ ...initial, at: start - 43200000 }));
  render(<WorkTimer {...props}/>);
  expect(screen.getByText(/paused after a long gap/i)).toBeTruthy();
  click("Resume");
  advance(5);
  click("Finish");
  click("Log 9 sec");
  expect(props.onLog).toHaveBeenCalledExactlyOnceWith(9);
});

it("enforces remaining allowance and stops in review without automatically saving", () => {
  const page = render(<WorkTimer {...props} maxSeconds={11}/>);
  click("Start timer");
  advance(20);
  expect(screen.getByText(/Stopped at the session limit/)).toBeTruthy();
  expect(props.onLog).not.toHaveBeenCalled();
  page.rerender(<WorkTimer {...props} maxSeconds={10}/>);
  expect((button("Log 11 sec") as HTMLButtonElement).disabled).toBe(true);
  expect(takeReviewedTime(timerSnapshot().session!, 10)).toBe(0);
  click("Discard");
  click("Discard session");
  page.rerender(<WorkTimer {...props} maxSeconds={0}/>);
  expect((button("Start timer") as HTMLButtonElement).disabled).toBe(true);
});

it("rejects corrupt state and works without browser storage", () => {
  for (const value of [null, "{", "true", "[]", JSON.stringify({ ...initial, elapsedMs: -1 }),
    JSON.stringify({ ...initial, awardId: "../x" }), JSON.stringify({ ...initial, limitSeconds: 7201 })]) {
    expect(readWorkSession(value)).toBeNull();
  }
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("disabled"); });
  render(<WorkTimer {...props}/>);
  click("Start timer");
  expect(screen.getByText(/storage is off/)).toBeTruthy();
  advance(2);
  click("Finish");
  click("Log 2 sec");
  expect(props.onLog).toHaveBeenCalledExactlyOnceWith(2);
});

it("declines a second browser tab's attempt to count overlapping work", async () => {
  const request = vi.fn(async (_name: string, _options: object, task: (lock: object | null) => void) => task(null));
  Object.defineProperty(navigator, "locks", { configurable: true, value: { request } });
  render(<WorkTimer {...props}/>);
  await act(async () => { click("Start timer"); });
  expect(screen.getByRole("alert").textContent).toContain("Another tab");
  expect(getActiveTimerAward()).toBeNull();
  expect(props.onLog).not.toHaveBeenCalled();
});

it("reads fresh state on back navigation and never revives an already logged session", () => {
  render(<WorkTimer {...props}/>);
  click("Start timer");
  advance(18);
  click("Finish");
  const stale = timerSnapshot().session!;
  act(() => { window.dispatchEvent(new Event("pagehide")); });
  sessionStorage.removeItem(TIMER_KEY); // The next page finished this session.
  act(() => { window.dispatchEvent(new Event("pageshow")); });
  expect(button("Start timer")).toBeTruthy();
  expect(takeReviewedTime(stale, 7200)).toBe(0);
  expect(props.onLog).not.toHaveBeenCalled();
});

it("releases the browser lock after logging and lets a later award take its turn", async () => {
  let held = false;
  const request = vi.fn(async (_name: string, _options: object, task: (lock: object | null) => Promise<void>) => {
    if (held) return task(null);
    held = true;
    await task({});
    held = false;
  });
  Object.defineProperty(navigator, "locks", { configurable: true, value: { request } });
  const page = render(<WorkTimer {...props}/>);
  click("Start timer");
  expect(held).toBe(true);
  advance(64);
  click("Finish");
  await act(async () => { click("Log 1 min 4 sec"); });
  expect(held).toBe(false);
  expect(props.onLog).toHaveBeenCalledExactlyOnceWith(64);
  page.rerender(<WorkTimer {...props} awardId="C12B"/>);
  click("Start timer");
  expect(getActiveTimerAward()).toBe("C12B");
  expect(held).toBe(true);
  await act(async () => clearWorkTimer("C12B"));
  expect(held).toBe(false);
});

it("reset cancels a pending browser lock before the session starts", async () => {
  let begin!: (lock: object) => Promise<void>;
  const request = vi.fn(async (_name: string, _options: object, task: typeof begin) => { begin = task; });
  Object.defineProperty(navigator, "locks", { configurable: true, value: { request } });
  render(<WorkTimer {...props}/>);
  click("Start timer");
  expect(getActiveTimerAward()).toBe("A123");
  act(() => clearWorkTimer("A123"));
  await act(async () => { await begin({}); });
  expect(getActiveTimerAward()).toBeNull();
  expect(button("Start timer")).toBeTruthy();
});
