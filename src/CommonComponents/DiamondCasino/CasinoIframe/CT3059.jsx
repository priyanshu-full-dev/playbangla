
import { useEffect, useRef, useState } from "react";
import UniversalCasinoIframe from "../UniversalCasinoIframe";


/* =========================
   COUNTDOWN CIRCLE
========================= */
const CountdownCircle = ({ timeLeft, totalTime }) => {
  if (timeLeft <= 0) return null;

  const percent = Math.max(
    0,
    Math.min(1, timeLeft / (totalTime || 1))
  );

  const angle = percent * 360;
  const color = percent > 0.5 ? "#22c55e" : "#ef4444";

  return (
    <div className="relative w-12 h-12 m-2">
      <div className="absolute inset-0 rounded-full border-[6px] border-gray-700" />

      <div
        className="absolute inset-0 rounded-full"
        style={{
          background: `conic-gradient(${color} ${angle}deg, transparent 0deg)`,
          WebkitMask:
            "radial-gradient(circle 70% at center, transparent 71%, black 72%)",
          mask:
            "radial-gradient(circle 70% at center, transparent 71%, black 72%)",
        }}
      />

      <div className="absolute inset-[6px] rounded-full bg-black flex items-center justify-center">
        <span className="text-white font-bold text-sm">
          {Math.ceil(timeLeft)}
        </span>
      </div>
    </div>
  );
};

/* =========================
   CARD
========================= */
const CasinoCard = ({ value }) => {
  if (!value) return null;
  const imgSrc = value === "1" ? "/cards/0.webp" : `/cards/${value}.webp`;
  return <img src={imgSrc} alt={`Card ${value}`} className="w-[23px]" />;
};

/* =========================
   MAIN COMPONENT
========================= */
const CT3059CasinoIframe = ({ gameId, data, setSelfSuspend, iframeUrl }) => {
  const round = data?.data?.t1?.[0];

  const [timeLeft, setTimeLeft] = useState(0);
  const [winFlag, setWinFlag] = useState(false);
  const [winData, setWinData] = useState(null);

  const rafRef = useRef(null);
  const prevMidRef = useRef(null);
  const isStoppedRef = useRef(false);

  const targetTimeRef = useRef(0);     // server time
  const totalTimeRef = useRef(0);      // fixed for circle
  const lastUpdateRef = useRef(Date.now());

  /* =========================
     RAF SMOOTH TIMER
  ========================= */
  const tick = () => {
    const now = Date.now();
    const elapsed = (now - lastUpdateRef.current) / 1000;

    let remaining = targetTimeRef.current - elapsed;
    remaining = Math.max(0, remaining);

    setTimeLeft((prev) => {
      if (remaining <= 0.05) {
        isStoppedRef.current = true;
        return 0;
      }

      // smooth easing
      return prev + (remaining - prev) * 0.15;
    });

    if (!isStoppedRef.current && remaining > 0.05) {
      rafRef.current = requestAnimationFrame(tick);
    } else {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  };

  /* =========================
     TIMER SYNC (CORE FIX)
  ========================= */
  useEffect(() => {
    const currentMid = round?.mid;
    const raw = Number(round?.autotime);
    const autoTime = raw >= 0 ? raw : 0;

    if (!currentMid) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
      prevMidRef.current = null;
      setTimeLeft(0);
      return;
    }

    /* =========================
       NEW ROUND
    ========================= */
    if (currentMid !== prevMidRef.current) {
      prevMidRef.current = currentMid;
      isStoppedRef.current = false;

      targetTimeRef.current = autoTime;
      totalTimeRef.current = autoTime;
      lastUpdateRef.current = Date.now();

      setTimeLeft(autoTime);
      setWinFlag(false);
      setWinData(null);

      cancelAnimationFrame(rafRef.current);

      if (autoTime > 0) {
        rafRef.current = requestAnimationFrame(tick);
      }

      return;
    }

    /* =========================
       SAME ROUND (SMART SYNC)
    ========================= */
    if (!isStoppedRef.current) {
      if (autoTime <= 0) {
        setTimeLeft(0);
        isStoppedRef.current = true;

        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      } else {
        const drift = targetTimeRef.current - autoTime;

        // only correct big mismatch
        if (Math.abs(drift) > 1) {
          targetTimeRef.current = autoTime;
          lastUpdateRef.current = Date.now();
        }

        if (!rafRef.current) {
          rafRef.current = requestAnimationFrame(tick);
        }
      }
    }

    setSelfSuspend(autoTime <= 2);

  }, [round?.mid, round?.autotime, setSelfSuspend]);

  /* =========================
     WIN LOGIC
  ========================= */
  useEffect(() => {
    const card = round?.C1;
    const mid = round?.mid;

    if (card && card !== "1" && mid) {
      const match = card.match(/^(A|K|Q|J|\d{1,2})/);
      const rank = match ? match[0] : null;

      let win = 0;

      if (rank === "A" || (!isNaN(rank) && Number(rank) < 7)) {
        win = 1;
      } else if (
        rank === "K" ||
        rank === "Q" ||
        rank === "J" ||
        (!isNaN(rank) && Number(rank) > 7)
      ) {
        win = 2;
      }

      setWinData({ win, card, mid });
      setWinFlag(true);
    } else {
      setWinFlag(false);
      setWinData(null);
    }
  }, [round?.C1, round?.mid]);

  let label = "TIE";
  if (winData?.win === 1) label = "LOW CARD (A to 6)";
  if (winData?.win === 2) label = "HIGH CARD (8 to K)";

  /* =========================
     UI
  ========================= */
  return (
    <div className="bg-black aspect-video relative w-full h-full overflow-hidden">
      <div className="relative w-full aspect-video bg-black">
        <UniversalCasinoIframe
          gameId={gameId || "3059"}
          iframeUrl={iframeUrl}
        />
        {data?.badgeresult && (
          <div className="absolute h-[100%] w-[100%] top-0">
            <div className="absolute left-0 bottom-1/2 w-full p-[5px] box-content flex justify-center z-20"><div className="px-[6px] py-[6px] min-h-[20px] text-[14px] leading-[21px] font-normal text-black uppercase
          bg-[linear-gradient(-180deg,#fd8f3b_0%,#fd3523_100%)] rounded-[16px_2px]">{data?.badgeresult} WIN</div></div>
          </div>
        )}
      </div>

      {/* Overlay */}
      <div className="absolute inset-0 z-[10] flex flex-col justify-start p-1">
        <div className="flex justify-between items-start">
          <div>
            <p className="text-white text-[10px] font-bold">
              RID: {round?.mid || "---"}
            </p>
            <p className="text-white text-[12.5px] font-bold">CARD</p>
            <CasinoCard value={round?.C1} />
          </div>

          <CountdownCircle
            timeLeft={timeLeft}
            totalTime={totalTimeRef.current}
          />
        </div>
      </div>
    </div>
  );
};

export default CT3059CasinoIframe;

