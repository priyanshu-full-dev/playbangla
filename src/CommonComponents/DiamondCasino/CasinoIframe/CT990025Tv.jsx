import { useEffect, useRef, useState, useCallback } from "react";
import TimerOverlay from "./TimerOverlay";
import UniversalCasinoIframe from "../UniversalCasinoIframe";

/* ── card image ── */
const CardImg = ({ value, className = "w-[23px] h-[32px]" }) => {
  const src =
    !value || value === "1" || value === "0"
      ? "/card/0.png"
      : `/card/${value}.png`;

  return (
    <img src={src} alt={value || "card"} className={`${className} object-contain`} />
  );
};

const VISIBLE = 3;

/* ── scrollable card row ── */
const CardRow = ({ label, cards }) => {
  const cardList = Array.isArray(cards)
    ? cards
    : typeof cards === "object" && cards !== null
      ? Object.values(cards)
      : typeof cards === "string"
        ? cards.split(",").map((s) => s.trim()).filter(Boolean)
        : [];

  const [startIdx, setStartIdx] = useState(0);
  const prevLenRef = useRef(0);

  useEffect(() => {
    const prevLen = prevLenRef.current;
    const wasAtEnd = prevLen === 0 || startIdx + VISIBLE >= prevLen;

    if (wasAtEnd) {
      const newStart = Math.max(0, cardList.length - VISIBLE);
      setStartIdx(newStart);
    }

    prevLenRef.current = cardList.length;
  }, [cardList.length]);

  const maxStart = Math.max(0, cardList.length - VISIBLE);
  const canPrev = startIdx > 0;
  const canNext = startIdx < maxStart;

  const visible = cardList.slice(startIdx, startIdx + VISIBLE);

  return (
    <div className="flex items-center justify-end gap-1 w-full">
      {canPrev && (
        <button
          onClick={() => setStartIdx((s) => Math.max(0, s - 1))}
          className="text-[#f68f00] text-[14px] w-5 text-center select-none"
        >
          {"<"}
        </button>
      )}

      {visible.length > 0 && (
        <div className="flex gap-1">
          {visible.map((c, i) => (
            <CardImg key={startIdx + i} value={c} />
          ))}
        </div>
      )}

      {canNext && (
        <button
          onClick={() => setStartIdx((s) => Math.min(maxStart, s + 1))}
          className="text-[#f68f00] text-[14px] w-5 text-center select-none"
        >
          {">"}
        </button>
      )}
    </div>
  );
};

/* ── main TV component ── */
const CT990025Tv = ({ gameId, data, setSelfSuspend, iframeUrl }) => {
  const [openTime, setOpenTime] = useState(0);

  useEffect(() => {
    setOpenTime(Number(data?.leftSecBase || 15));
  }, [data?.status]);

  useEffect(() => {
    if (data?.status === "SUSPEND") return;
    if (openTime <= 0) return;
    const t = setTimeout(() => setOpenTime((p) => p - 1), 1000);
    return () => clearTimeout(t);
  }, [openTime, data?.status]);

  useEffect(() => {
    setSelfSuspend?.(openTime <= 2);
  }, [openTime, setSelfSuspend]);

  const andarCards = Array.isArray(data?.cardsArr?.ANDAR_CARDS)
    ? data.cardsArr.ANDAR_CARDS
    : typeof data?.cardsArr?.ANDAR_CARDS === "object" && data?.cardsArr?.ANDAR_CARDS !== null
      ? Object.values(data.cardsArr.ANDAR_CARDS)
      : [];
  const baharCards = Array.isArray(data?.cardsArr?.BAHAR_CARDS)
    ? data.cardsArr.BAHAR_CARDS
    : typeof data?.cardsArr?.BAHAR_CARDS === "object" && data?.cardsArr?.BAHAR_CARDS !== null
      ? Object.values(data.cardsArr.BAHAR_CARDS)
      : [];
  const roundId = data?.roundId;

  /* =========================================================
     ✅ FIX: center card ab SIRF backend ke actual result field
     (cardScan.RESULT) se aayega — koi guessing/count-comparison
     nahi. Jab tak backend result confirm nahi karta, card
     default/blank (/card/0.png) rahega.

     Lock isliye lagaya hai taaki agar socket update ke beech
     RESULT field temporarily empty/undefined aa jaye (jaise
     next round transition ke waqt), toh card achanak gayab na
     ho — jab tak naya roundId na aaye, purana result dikhta
     rahega.
  ========================================================= */
  const [lockedCenterCard, setLockedCenterCard] = useState(null);
  const lastRoundIdRef = useRef(null);

  useEffect(() => {
    // naya round shuru hua hai → lock reset karo
    if (roundId !== lastRoundIdRef.current) {
      setLockedCenterCard(null);
      lastRoundIdRef.current = roundId;
    }
  }, [roundId]);

  useEffect(() => {
    // agar already lock ho chuka hai is round ke liye, dobara mat karo
    if (lockedCenterCard) return;

    // ✅ sirf actual backend result field — koi guessing nahi
    const actualResult = data?.cardScan?.RESULT;

    if (actualResult) {
      setLockedCenterCard(actualResult);
    }
  }, [data?.cardScan?.RESULT, lockedCenterCard]);

  return (
    <div className="bg-black aspect-video relative w-full overflow-hidden">
      <UniversalCasinoIframe
        gameId={gameId || "99.0025"}
        iframeUrl={iframeUrl}
      />
      {data?.badgeresult && (
        <div className="absolute h-[100%] w-[100%] top-0">
          <div className="absolute left-0 bottom-1/2 w-full p-[5px] box-content flex justify-center z-20"><div className="px-[6px] py-[6px] min-h-[20px] text-[14px] leading-[21px] font-normal text-black uppercase
          bg-[linear-gradient(-180deg,#fd8f3b_0%,#fd3523_100%)] rounded-[16px_2px]">{data?.badgeresult} WIN</div></div>
        </div>
      )}

      <div className="absolute inset-0 z-10 flex flex-col justify-start">
        <div className="flex justify-between items-start p-1.5">
          <TimerOverlay
            mid={data?.roundId}
            gameTime={
              data?.status === "SUSPEND" || data?.status === "SUSPENDED"
                ? 0
                : Number(data?.leftSec || 0)
            }
            totalTime={30}
          />
        </div>

        <div className=" bg-[#00000066] -mt-2.5 p-1 h-[100px] w-[170px]">
          <p className="text-white text-[10px] font-bold mb-1">
            RID: {data?.roundId || "---"}
          </p>

          <div className="flex gap-2 items-center">
            {/* result card */}
            <div className="flex flex-col gap-4">
              <b className="text-[white] text-[12px]">A</b>
              <b className="text-[white] text-[12px]">B</b>
            </div>

            {/* ✅ FIX: sirf actual backend result, locked per round */}
            <CardImg value={lockedCenterCard} className="w-[23px] h-[32px]" />

            {/* A / B rows */}
            <div className="flex flex-col flex-1 items-end gap-1.5 pr-3">
              <CardRow label="A" cards={andarCards} />
              <CardRow label="B" cards={baharCards} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CT990025Tv;