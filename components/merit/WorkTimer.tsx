"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Check, Pause, Play, Square, Timer } from "lucide-react";
import {
  changeTimer, clearWorkTimer, serverTimerSnapshot, startWorkTimer, subscribeWorkTimer,
  takeReviewedTime, timerLimit, timerSnapshot, watchRunningTimer, watchTimerPage,
} from "@/lib/merit/work-timer";
import { duration } from "@/lib/merit/outcomes";
import styles from "./WorkTimer.module.css";

type Props = {
  awardId: string;
  maxSeconds: number;
  onLog: (seconds: number) => void;
  onOpenAward?: (id: string) => void;
};

function clock(seconds: number) {
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map(part => String(part).padStart(2, "0")).join(":");
}

export default function WorkTimer(props: Props) {
  return <Controls key={props.awardId} {...props}/>;
}

function Controls({ awardId, maxSeconds, onLog, onOpenAward }: Props) {
  const { session, checking, busy, volatile } = useSyncExternalStore(
    subscribeWorkTimer, timerSnapshot, serverTimerSnapshot,
  );
  const [discard, setDiscard] = useState(false);
  const phase = session?.phase;
  const running = phase === "running";
  const review = phase === "review";
  const limit = timerLimit(maxSeconds);
  const elapsed = Math.floor((session?.elapsedMs ?? 0) / 1000);

  useEffect(watchTimerPage, []);
  useEffect(() => {
    if (running) return watchRunningTimer();
  }, [running]);

  if (session && session.awardId !== awardId) {
    return <div className={styles.timer} role="group" aria-label="Work timer">
      <div className={styles.top}>
        <strong><Timer size={17} aria-hidden/> Timer in use</strong>
        <span className={styles.clock} role="timer">{clock(elapsed)}</span>
      </div>
      <p>Return to {session.awardId} to finish or discard that session before timing this award.</p>
      <div className={styles.actions}>
        {onOpenAward && <button type="button" className={styles.primary}
          onClick={() => onOpenAward(session.awardId)}>Go to {session.awardId}</button>}
        {running && <button type="button" onClick={() => changeTimer(session.awardId, "paused")}>
          <Pause size={14} aria-hidden/> Pause timer
        </button>}
      </div>
    </div>;
  }

  const state = checking ? "Checking timer" : running ? "Running" :
    review ? "Review time" : session ? "Paused" : "Work timer";
  const over = elapsed > limit;
  function save() {
    if (!session) return;
    const seconds = takeReviewedTime(session, maxSeconds);
    if (seconds > 0) onLog(seconds);
  }

  return <div className={styles.timer} role="group" aria-label="Work timer">
    <div className={styles.top}>
      <strong role="status"><Timer size={17} aria-hidden/>{state}</strong>
      <span className={styles.clock} role="timer" aria-label="Elapsed time">{clock(elapsed)}</span>
    </div>
    {busy && <p role="alert">Another tab has an active session. Finish it there, then try again.</p>}
    {volatile && session && <p role="alert">Tab storage is off. Log this session before reloading.</p>}
    {session?.reason === "away" && <p role="alert">Paused after a long gap. The gap was left out.</p>}
    {session?.reason === "clock" && <p role="alert">Your clock changed. We paused at the last reliable time.</p>}
    {session?.reason === "limit" && <p role="status">Stopped at the session limit. Check for any breaks.</p>}
    {over || !limit ? <p role="alert">This award has room for {duration(limit)} more. Check your earlier entries.</p> :
      review ? <p>Log {duration(elapsed)} for {awardId} only if you spent that time working. If you missed a break, discard this session and enter the time manually.</p> :
      <p>Keep this tab open while working on the provider’s site. Pause for breaks. Each session stops at {duration(session?.limitSeconds ?? limit)}.</p>}
    {session && discard ? <>
      <p role="status">Discard this unlogged session for {awardId}?</p>
      <div className={styles.actions}>
        <button type="button" onClick={() => setDiscard(false)}>Keep session</button>
        <button type="button" className={styles.remove} onClick={() => {
          clearWorkTimer(awardId);
          setDiscard(false);
        }}>Discard session</button>
      </div>
    </> : <div className={styles.actions}>
      {!session ? <button type="button" className={styles.primary} disabled={!limit || checking}
        onClick={() => { setDiscard(false); startWorkTimer(awardId, limit); }}>
        <Play size={14} aria-hidden/> Start timer
      </button> : <>
        {review && <button type="button" className={styles.primary}
          disabled={elapsed < 1 || over || checking} onClick={save}>
          <Check size={15} aria-hidden/> Log {duration(elapsed)}
        </button>}
        {running ? <button type="button" onClick={() => changeTimer(awardId, "paused")}>
          <Pause size={14} aria-hidden/> Pause
        </button> : session.reason !== "limit" && elapsed < limit &&
          <button type="button" onClick={() => changeTimer(awardId, "running")}>
            <Play size={14} aria-hidden/> Resume
          </button>}
        {!review && <button type="button" className={styles.primary} disabled={elapsed < 1}
          onClick={() => changeTimer(awardId, "review")}>
          <Square size={13} aria-hidden/> Finish
        </button>}
        <button type="button" className={styles.remove} onClick={() => {
          if (running) changeTimer(awardId, "paused");
          setDiscard(true);
        }}>Discard</button>
      </>}
    </div>}
  </div>;
}
