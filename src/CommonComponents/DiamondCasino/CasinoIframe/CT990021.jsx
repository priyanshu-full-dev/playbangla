import { useEffect, useRef, useState, useMemo } from "react";
import TimerOverlay from "./TimerOverlay";
import UniversalCasinoIframe from "../UniversalCasinoIframe";

const CasinoCard = ({ value }) => {
  if (!value && value !== 0) return null;

  const isPlaceholder =
    value === "1" ||
    value === "0" ||
    value === 0 ||
    value === 1 ||
    value === "null" ||
    !value;

  const imgSrc = isPlaceholder ? "/card/0.png" : `/card/${value}.png`;

  return (
    <img
      src={imgSrc}
      alt={`Card ${value}`}
      className="w-[23px] h-auto object-contain"
      loading="eager"
    />
  );
};

const CT990021CasinoIframe = ({ gameId = "99.0021", data, setSelfSuspend, iframeUrl }) => {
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
    diamondData?.leftSecBase || data?.leftSecBase || 15
  );

  const dragonCard =
    diamondData?.cards?.DRAGON?.card_1 ||
    diamondData?.cardsArr?.DRAGON?.card_1 ||
    data?.cardsArr?.DRAGON?.card_1 ||
    data?.cards?.DRAGON?.card_1 ||
    "0";

  const tigerCard =
    diamondData?.cards?.TIGER?.card_1 ||
    diamondData?.cardsArr?.TIGER?.card_1 ||
    data?.cardsArr?.TIGER?.card_1 ||
    data?.cards?.TIGER?.card_1 ||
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
          gameId={gameId || "99.0021"}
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
      <div className="absolute inset-0 z-[10] w-[120px] h-[125px] flex flex-col justify-start !bg-[#00000066] p-1">
        <p className="text-white text-[10px] font-bold">
          RID: {roundId || "---"}
        </p>

        {/* DRAGON */}
        <div className="flex flex-col">
          <p className="text-white font-bold text-[12.5px]">DRAGON</p>
          <div className="flex gap-1">
            <CasinoCard value={dragonCard} id="C1" />
          </div>
        </div>

        {/* TIGER */}
        <div className="flex flex-col">
          <p className="text-white font-bold text-[12.5px]">TIGER</p>
          <div className="flex gap-1">
            <CasinoCard value={tigerCard} id="C2" />
          </div>
        </div>
      </div>
    </div>
  );
};

export default CT990021CasinoIframe;
