import { useEffect, useRef, useState } from "react";

// Calculates clean 20s betting countdown from server feed (handles 45..26s socket format & 20..1s seconds format)
export const getDisplaySec = (rawSec, autoTime, secondsField) => {
  if (secondsField !== undefined && secondsField !== null) {
    const secVal = Number(secondsField);
    if (Number.isFinite(secVal) && secVal >= 0 && secVal <= 20) {
      return secVal;
    }
  }

  const s = Number(rawSec ?? 0);
  const a = Number(autoTime ?? 0);

  if (s <= 0) return 0;

  // Diamond casino standard: 45..26 is the 20s betting window, <= 25 is suspended/result/cooldown
  if (s > 20 || a >= 40) {
    if (s <= 25) return 0;
    return Math.min(20, Math.max(0, s - 25));
  }

  return Math.min(20, Math.max(0, s));
};

export default function Timer({ data, isSuspended, onEnd }) {
  const [displaySec, setDisplaySec] = useState(0);
  const [animKey, setAnimKey] = useState("");
  const [animDelaySec, setAnimDelaySec] = useState(0);

  const prevRoundRef = useRef("");
  const endCalledRef = useRef(false);
  const targetEndTimeRef = useRef(0);
  const intervalRef = useRef(null);

  useEffect(() => {
    const roundId = String(data?.roundId || data?.mid || "");
    if (!roundId) return;

    const status = String(data?.status || "").toUpperCase();
    const suspended =
      Boolean(isSuspended) ||
      status === "SUSPEND" ||
      status === "SUSPENDED" ||
      status === "CLOSED";

    const hasSec =
      data?.leftSec !== undefined ||
      data?.left_sec !== undefined ||
      data?.seconds !== undefined;

    const rawSec = hasSec
      ? Number(data?.leftSec ?? data?.left_sec ?? data?.seconds ?? 0)
      : null;

    const autoTime = Number(data?.autoTime ?? 0);
    const sec = suspended
      ? 0
      : getDisplaySec(rawSec ?? 20, autoTime, data?.seconds);

    if (suspended || sec <= 0) {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      setDisplaySec(0);
      if (!endCalledRef.current && prevRoundRef.current === roundId) {
        endCalledRef.current = true;
        onEnd?.();
      }
      return;
    }

    const isNewRound = roundId !== prevRoundRef.current;
    if (isNewRound) {
      prevRoundRef.current = roundId;
      endCalledRef.current = false;
      const clampedSec = Math.min(20, Math.max(1, sec));
      setAnimDelaySec(20 - clampedSec);
      setAnimKey(`${roundId}-${Date.now()}`);
      targetEndTimeRef.current = Date.now() + clampedSec * 1000;
      setDisplaySec(clampedSec);
    } else {
      // Keep countdown strictly monotonic; only resync if server drops significantly ahead
      const remaining = Math.max(
        0,
        Math.ceil((targetEndTimeRef.current - Date.now()) / 1000),
      );
      if (sec < remaining - 3) {
        targetEndTimeRef.current = Date.now() + sec * 1000;
        setDisplaySec(sec);
      }
    }

    if (intervalRef.current) clearInterval(intervalRef.current);
    intervalRef.current = setInterval(() => {
      const rem = Math.max(
        0,
        Math.ceil((targetEndTimeRef.current - Date.now()) / 1000),
      );
      setDisplaySec(rem);
      if (rem <= 0) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
        if (!endCalledRef.current) {
          endCalledRef.current = true;
          onEnd?.();
        }
      }
    }, 250);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [
    data?.roundId,
    data?.mid,
    data?.leftSec,
    data?.left_sec,
    data?.seconds,
    data?.autoTime,
    data?.status,
    isSuspended,
    onEnd,
  ]);

  // Match nice444: timer is completely hidden when TIME_LIMIT === 0 / SUSPEND
  if (isSuspended || displaySec <= 0) {
    return null;
  }

  const isLowTime = displaySec < 6;
  const isSingleDigit = displaySec < 10;

  return (
    <div
      className="ht-timer-overlay"
      style={{ "--timerValue": "20s" }}
    >
      <div key={animKey} className="ht-timer-group">
        <div className="ht-timer">
          <div className={`ht-hand ${isLowTime ? "ht-spanColorRed" : ""}`}>
            <span style={{ animationDelay: `-${animDelaySec}s` }} />
          </div>
          <div className={`ht-hand ${isLowTime ? "ht-spanColorRed" : ""}`}>
            <span style={{ animationDelay: `-${animDelaySec}s` }} />
          </div>
        </div>
        <div className="ht-face">
          <span className={isLowTime ? "ht-heart block w-full h-full" : ""}>
            <p
              id="lazy"
              className={`${isSingleDigit ? "ht-singleDigit" : ""} ${
                isLowTime ? "ht-heart" : ""
              }`}
            >
              {displaySec}
            </p>
          </span>
        </div>
      </div>
    </div>
  );
}
