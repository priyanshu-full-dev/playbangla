import { useEffect, useRef, useState, useMemo } from "react";
import TimerOverlay from "./TimerOverlay";
import UniversalCasinoIframe from "../UniversalCasinoIframe";

const CasinoCard = ({ value }) => {
  if (!value && value !== 0 && value !== "0") return null;

  const isPlaceholder =
    value === "1" ||
    value === "0" ||
    value === 0 ||
    value === 1 ||
    value === "null" ||
    !value;

  const imgSrc = isPlaceholder
    ? "/card/0.png"
    : String(value).endsWith(".png")
      ? `/card/${value}`
      : String(value).endsWith("_")
        ? `/card/${value}.png`
        : `/card/${value}_.png`;

  return (
    <img
      src={imgSrc}
      alt={`Card ${value}`}
      className="w-[23px] h-auto object-contain"
      onError={(e) => {
        if (!e.currentTarget.src.includes("/card/0.png")) {
          e.currentTarget.src = "/card/0.png";
        }
      }}
      loading="eager"
    />
  );
};

const CT990005CasinoIframe = ({ gameId = "99.0005", data, setSelfSuspend, iframeUrl }) => {
  const diamondData = useMemo(() => {
    return (
      data?.diamondCasinoOdds?.data ||
      data?.diamondCasinoOdds ||
      data?.data?.diamondCasinoOdds ||
      data?.data ||
      data ||
      {}
    );
  }, [data]);

  const roundId = diamondData?.roundId || data?.roundId || "";
  const status = (diamondData?.status || data?.status || "").toUpperCase();
  const isSuspended =
    status === "SUSPEND" || status === "SUSPENDED" || status === "CLOSED";

  const rawSeconds = Number(
    diamondData?.leftSec ??
    diamondData?.seconds ??
    data?.leftSec ??
    data?.seconds ??
    0
  );

  const totalTime = Number(
    diamondData?.leftSecBase || data?.leftSecBase || 25
  );

  const card =
    diamondData?.cards?.CARD?.card_1 ||
    diamondData?.cardsArr?.CARD?.card_1 ||
    diamondData?.cards?.card_1 ||
    diamondData?.cardsArr?.card_1 ||
    diamondData?.cards?.card ||
    diamondData?.cardsArr?.card ||
    data?.cards?.CARD?.card_1 ||
    data?.cardsArr?.CARD?.card_1 ||
    data?.cards?.card_1 ||
    data?.cardsArr?.card_1 ||
    data?.cards?.card ||
    data?.cardsArr?.card ||
    data?.card ||
    "0";

  // Smooth continuous timer ticker
  const [displayTime, setDisplayTime] = useState(0);
  const targetTimeRef = useRef(0);
  const lastSyncRef = useRef(Date.now());
  const prevMidRef = useRef(null);

  useEffect(() => {
    if (isSuspended || !roundId) {
      setDisplayTime(0);
      targetTimeRef.current = 0;
      return;
    }

    const currentSec = Math.max(0, rawSeconds);

    if (prevMidRef.current !== roundId) {
      prevMidRef.current = roundId;
      targetTimeRef.current = currentSec;
      lastSyncRef.current = Date.now();
      setDisplayTime(currentSec);
      return;
    }

    targetTimeRef.current = currentSec;
    lastSyncRef.current = Date.now();
  }, [roundId, rawSeconds, isSuspended]);

  // Smooth 100ms interval countdown (decrements 1s per second)
  useEffect(() => {
    if (isSuspended || targetTimeRef.current <= 0) {
      setDisplayTime(0);
      return;
    }

    const interval = setInterval(() => {
      const elapsed = (Date.now() - lastSyncRef.current) / 1000;
      const remaining = Math.max(0, Math.ceil(targetTimeRef.current - elapsed));

      setDisplayTime(remaining);

      if (remaining <= 0) {
        clearInterval(interval);
      }
    }, 100);

    return () => clearInterval(interval);
  }, [isSuspended, targetTimeRef.current]);

  useEffect(() => {
    if (typeof setSelfSuspend === "function") {
      setSelfSuspend(displayTime <= 2);
    }
  }, [displayTime, setSelfSuspend]);

  return (
    <div className="bg-black aspect-video relative w-full h-full overflow-hidden">
      <div className="relative w-full aspect-video bg-black">
        <UniversalCasinoIframe
          gameId={gameId || "99.0005"}
          iframeUrl={iframeUrl}
        />
        {data?.badgeresult && (
          <div className="absolute h-[100%] w-[100%] top-0">
            <div className="absolute left-0 bottom-1/2 w-full p-[5px] box-content flex justify-center z-20"><div className="px-[6px] py-[6px] min-h-[20px] text-[14px] leading-[21px] font-normal text-black uppercase
          bg-[linear-gradient(-180deg,#fd8f3b_0%,#fd3523_100%)] rounded-[16px_2px]">{data?.badgeresult} WIN</div></div>
          </div>
        )}
      </div>

      {/* Top Right: Timer */}
      <div className="absolute inset-0 z-[10] flex flex-col justify-start p-1 pointer-events-none">
        <div className="flex justify-between items-start">
          <div />
          <TimerOverlay
            mid={roundId}
            gameTime={isSuspended ? 0 : displayTime}
            totalTime={totalTime}
          />
        </div>
      </div>

      {/* Top Left: Overlay Cards + RID Box */}
      <div className="absolute inset-0 z-[10] w-[113px] h-[66px] flex flex-col justify-start !bg-[#00000066] p-1">
        <p className="text-white text-[10px] font-bold">
          RID: {roundId || "---"}
        </p>
        <div className="flex items-center mt-2">
          <CasinoCard value={card} id="card" />
        </div>
      </div>
    </div>
  );
};

export default CT990005CasinoIframe;
