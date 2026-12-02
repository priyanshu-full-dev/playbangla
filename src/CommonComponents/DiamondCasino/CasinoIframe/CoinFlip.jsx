import React, {
  useState,
  forwardRef,
  useImperativeHandle,
  useEffect,
  useRef,
  useCallback,
} from "react";

import headImg from "/coin-head.png";
import tailImg from "/coin-tail.png";

const flipAudio =
  typeof Audio !== "undefined" ? new Audio("/sounds/flip.mp3") : null;
const headAudio =
  typeof Audio !== "undefined" ? new Audio("/sounds/head-win.mp3") : null;
const tailAudio =
  typeof Audio !== "undefined" ? new Audio("/sounds/tail-win.mp3") : null;

if (flipAudio) {
  flipAudio.preload = "auto";
  flipAudio.volume = 1;
}
if (headAudio) {
  headAudio.preload = "auto";
  headAudio.volume = 1;
}
if (tailAudio) {
  tailAudio.preload = "auto";
  tailAudio.volume = 1;
}

export const playAudio = (type) => {
  try {
    const audio =
      type === "tail" || type === "TAIL"
        ? tailAudio
        : type === "head" || type === "HEAD"
          ? headAudio
          : flipAudio;

    if (audio) {
      audio.currentTime = 0;
      audio.volume = 1;
      const p = audio.play();
      if (p && typeof p.then === "function") {
        p.catch(() => {});
      }
    }
  } catch (e) {}
};

const normalizeFace = (val) => {
  if (val === undefined || val === null) return null;
  const s = String(val).trim().toUpperCase();
  if (!s) return null;
  if (
    s === "TAIL" ||
    s === "TAILS" ||
    s === "T" ||
    s === "2" ||
    s.startsWith("TAIL")
  ) {
    return "TAIL";
  }
  if (
    s === "HEAD" ||
    s === "HEADS" ||
    s === "H" ||
    s === "1" ||
    s.startsWith("HEAD")
  ) {
    return "HEAD";
  }
  return null;
};

const CoinFlip = forwardRef(({ activeResult = "HEAD", onFlipComplete }, ref) => {
  const initialFace = normalizeFace(activeResult) || "HEAD";
  const [flipping, setFlipping] = useState(false);
  const [coinFace, setCoinFace] = useState(initialFace);

  const activeRoundRef = useRef(null);
  const targetFaceRef = useRef(initialFace);
  const isFlippingRef = useRef(false);
  const flipTimerRef = useRef(null);

  // Sync static coin face with activeResult whenever NOT flipping
  useEffect(() => {
    if (isFlippingRef.current) return;
    const face = normalizeFace(activeResult) || "HEAD";
    targetFaceRef.current = face;
    setCoinFace(face);
  }, [activeResult]);

  const clearTimers = useCallback(() => {
    if (flipTimerRef.current) {
      clearTimeout(flipTimerRef.current);
      flipTimerRef.current = null;
    }
  }, []);

    useEffect(() => {
      return () => clearTimers();
    }, [clearTimers]);

  // Settle flip: coin stops on confirmed face, plays win sound, and ONLY THEN notifies parent to update Recent Result!
  const settleFlip = useCallback(
    (rId, finalFace) => {
      clearTimers();
      isFlippingRef.current = false;
      setFlipping(false);
      setCoinFace(finalFace);
      targetFaceRef.current = finalFace;

      // 1. Play win sound
      playAudio(finalFace === "TAIL" ? "tail" : "head");

      // 2. ONLY after coin stops on winner face, trigger Recent Result update!
      onFlipComplete?.(rId, finalFace);
    },
    [clearTimers, onFlipComplete]
  );

  // 1. Start flip at Timer = 0
  const startFlip = useCallback(
    (roundId) => {
      const rId = String(roundId || "");
      if (rId && activeRoundRef.current === rId && isFlippingRef.current) {
        return;
      }

      clearTimers();
      activeRoundRef.current = rId;
      isFlippingRef.current = true;
      setFlipping(true);

      // Play original flip sound
      playAudio("flip");

      // Original 2-second flip duration
      flipTimerRef.current = setTimeout(() => {
        settleFlip(rId, targetFaceRef.current || "HEAD");
      }, 2000);
    },
    [clearTimers, settleFlip]
  );

  // 2. Set landing face when API returns result
  const setLanding = useCallback(
    (roundId, winner) => {
      const face = normalizeFace(winner);
      if (!face) return;
      targetFaceRef.current = face;

      if (!isFlippingRef.current) {
        setCoinFace(face);
      }
    },
    []
  );

  // Direct flip with known winner
  const flipForResult = useCallback(
    (roundId, winner) => {
      const face = normalizeFace(winner);
      if (face) {
        targetFaceRef.current = face;
      }
      startFlip(roundId);
    },
    [startFlip]
  );

  const setFace = useCallback(
    (face) => {
      const valid = normalizeFace(face);
      if (!valid) return;
      clearTimers();
      isFlippingRef.current = false;
      setFlipping(false);
      targetFaceRef.current = valid;
      setCoinFace(valid);
    },
    [clearTimers]
  );

    useImperativeHandle(ref, () => ({
      startFlip,
      setLanding,
      flipForResult,
      setFace,
      startFlipForRound: (roundId, winner) => {
        if (winner) flipForResult(roundId, winner);
        else startFlip(roundId);
      },
      setLandingWinner: (roundId, winner) => {
        setLanding(roundId, winner);
      },
      flipCoin: (res) => {
        flipForResult(String(Date.now()), res);
      },
    }));

  const activeFace = isFlippingRef.current ? targetFaceRef.current : coinFace;
  const isHead = activeFace !== "TAIL";

  return (
    <div className="flex flex-col items-center py-6 select-none pointer-events-none">
      <div className="perspective">
        <div
          className={`coin ${
            flipping
              ? `flipping ${isHead ? "heads" : "tails"}`
              : isHead
              ? "heads"
              : "tails"
          }`}
        >
          <div className="side front">
            <img src={headImg} alt="HEAD" />
          </div>
          <div className="side back">
            <img src={tailImg} alt="TAIL" />
          </div>
        </div>
      </div>
    </div>
  );
  },
);

CoinFlip.displayName = "CoinFlip";
export default React.memo(CoinFlip);
