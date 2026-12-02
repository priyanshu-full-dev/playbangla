import { useEffect, useRef, useState } from "react";
import TimerOverlay from "./TimerOverlay";
import UniversalCasinoIframe from "../UniversalCasinoIframe";

/* ── card image ── */
const CardImg = ({ value, className = "w-[23px] h-[32px]" }) => {
  if (!value) return null;
  const src =
    value === "1" || value === "0" ? "/card/0.png" : `/card/${value}.png`;
  return (
    <img src={src} alt={value} className={`${className} object-contain`} />
  );
};

const VISIBLE = 3;

/* ── scrollable card row ── */
const CardRow = ({ label, cards = [] }) => {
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
    <div className="flex items-center gap-1">
      {canPrev && (
        <button
          onClick={() => setStartIdx((s) => Math.max(0, s - 1))}
          className="text-[#f68f00] text-[14px] w-4 text-center select-none"
        >
          {"<"}
        </button>
      )}

      {visible.length > 0 && (
        <div className="flex items-center gap-1">
          {visible.map((c, i) => (
            <CardImg key={startIdx + i} value={c} className="w-[20px] h-[27px]" />
          ))}
        </div>
      )}

      {canNext && (
        <button
          onClick={() => setStartIdx((s) => Math.min(maxStart, s + 1))}
          className="text-[#f68f00] text-[14px] w-4 text-center select-none"
        >
          {">"}
        </button>
      )}
    </div>
  );
};

/* ── main TV component ── */
const CT990041Tv = ({ gameId, data, setSelfSuspend, iframeUrl }) => {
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

  // Socket data mapping for DRAGON, TIGER, LION ({card_1: "0"} ko Array me convert kiya)
  const dragonCards = data?.cardsArr?.DRAGON
    ? Object.values(data.cardsArr.DRAGON)
    : data?.cards?.DRAGON
      ? Object.values(data.cards.DRAGON)
      : ["0"];

  const tigerCards = data?.cardsArr?.TIGER
    ? Object.values(data.cardsArr.TIGER)
    : data?.cards?.TIGER
      ? Object.values(data.cards.TIGER)
      : ["0"];

  const lionCards = data?.cardsArr?.LION
    ? Object.values(data.cardsArr.LION)
    : data?.cards?.LION
      ? Object.values(data.cards.LION)
      : ["0"];

  return (
    <div className="bg-black aspect-video relative w-full overflow-hidden">
      <UniversalCasinoIframe
        gameId={gameId || "99.0041"}
        iframeUrl={iframeUrl}
      />
      {data?.badgeresult && (
        <div className="absolute h-[100%] w-[100%] top-0">
          <div className="absolute left-0 bottom-1/2 w-full p-[5px] box-content flex justify-center z-20"><div className="px-[6px] py-[6px] min-h-[20px] text-[14px] leading-[21px] font-normal text-black uppercase
          bg-[linear-gradient(-180deg,#fd8f3b_0%,#fd3523_100%)] rounded-[16px_2px]">{data?.badgeresult} WIN</div></div>
        </div>
      )}

      {/* Top Right: Timer Overlay */}
      <div className="absolute top-1 right-1 z-10 pointer-events-none">
        <TimerOverlay
          mid={data?.roundId}
          gameTime={data?.status === "SUSPEND" ? 0 : openTime}
          totalTime={data?.leftSecBase || 45}
        />
      </div>

      {/* Top Left: Overlay Cards Box */}
      <div className="absolute top-0 left-0 z-10 w-[130px] bg-[#00000066] p-1.5 flex flex-col justify-start">
        <p className="text-white text-[10px] font-bold">
          RID: {data?.roundId || "---"}
        </p>

        {/* Dragon, Tiger, Lion Rows */}
        <div className="flex flex-col gap-1 mt-1">
          <div>
            <b className="text-white text-[11px] block leading-tight">DRAGON</b>
            <div className="mt-0.5">
              <CardRow label="D" cards={dragonCards} />
            </div>
          </div>

          <div>
            <b className="text-white text-[11px] block leading-tight">TIGER</b>
            <div className="mt-0.5">
              <CardRow label="T" cards={tigerCards} />
            </div>
          </div>

          <div>
            <b className="text-white text-[11px] block leading-tight">LION</b>
            <div className="mt-0.5">
              <CardRow label="L" cards={lionCards} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CT990041Tv;