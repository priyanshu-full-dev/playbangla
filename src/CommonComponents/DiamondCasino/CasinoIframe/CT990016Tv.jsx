import { useEffect, useRef, useState, useCallback } from "react";
import TimerOverlay from "./TimerOverlay";
import UniversalCasinoIframe from "../UniversalCasinoIframe";

const CasinoCard = ({ value, id, onLoaded }) => {
  if (!value) return null;

  const isPlaceholder = value === "1" || value === "0";
  const imgSrc = isPlaceholder ? "/card/0.png" : `/card/${value}.png`;

  const handleLoad = useCallback(() => {
    if (!isPlaceholder) {
      onLoaded(id);
    }
  }, [id, isPlaceholder, onLoaded]);

  return (
    <img
      src={imgSrc}
      alt={`Card ${value}`}
      className="w-[23px]"
      onLoad={handleLoad}
      loading="eager"
    />
  );
};

const CT990016Tv = ({ gameId, data, setSelfSuspend, iframeUrl }) => {
  const [round, setRound] = useState(null);
  const [timeLeft, setTimeLeft] = useState(0);
  const [openTime, setOpenTime] = useState(0);

  useEffect(() => {
    if (!data) return;
  }, [data]);

  useEffect(() => {
    setOpenTime(Number(data?.leftSecBase || 15));
  }, [data?.status]);

  useEffect(() => {
    if (data?.status == "SUSPEND") return;
    if (openTime <= 0) return;

    const timer = setTimeout(() => {
      setOpenTime((prev) => prev - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [openTime, data?.status]);

  const initialTimeRef = useRef(0);
  const startRef = useRef(null);
  const [loadedCards, setLoadedCards] = useState({});

  const markLoaded = useCallback((key) => {
    setLoadedCards((prev) => ({ ...prev, [key]: true }));
  }, []);

  useEffect(() => {
    const mergedRound = {
      mid: data?.roundId,
      autotime: data?.seconds || 0,

      J1: data?.cardsArr?.JOKER?.card_1,


      C1: data?.cardsArr?.PLAYER_A?.card_1,
      C2: data?.cardsArr?.PLAYER_A?.card_2,
      C3: data?.cardsArr?.PLAYER_A?.card_3,

      C4: data?.cardsArr?.PLAYER_B?.card_1,
      C5: data?.cardsArr?.PLAYER_B?.card_2,
      C6: data?.cardsArr?.PLAYER_B?.card_3,
    };

    if (!mergedRound.mid) return;

    setRound(mergedRound);

    setTimeLeft(Number(mergedRound.autotime));
  }, [data]);

  useEffect(() => {
    if (!startRef.current) return;

    let raf;
    const tick = () => {
      const elapsed = (Date.now() - startRef.current) / 1000;
      const remaining = Math.max(0, initialTimeRef.current - elapsed);

      setTimeLeft(remaining);

      if (remaining > 0) {
        raf = requestAnimationFrame(tick);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [round?.mid]);

  useEffect(() => {
    setSelfSuspend(timeLeft <= 2);
  }, [timeLeft, setSelfSuspend]);

  return (
    <div className="bg-black aspect-video relative w-full h-full overflow-hidden">
      <div className="relative w-full aspect-video bg-black">


        <UniversalCasinoIframe
          gameId={gameId || "99.0016"}
          iframeUrl={iframeUrl}
        />
        {data?.badgeresult && (
          <div className="absolute h-[100%] w-[100%] top-0">
            <div className="absolute left-0 bottom-1/2 w-full p-[5px] box-content flex justify-center z-20"><div className="px-[6px] py-[6px] min-h-[20px] text-[14px] leading-[21px] font-normal text-black uppercase
          bg-[linear-gradient(-180deg,#fd8f3b_0%,#fd3523_100%)] rounded-[16px_2px]">{data?.badgeresult} WIN</div></div>
          </div>
        )}
      </div>

      <div className="absolute inset-0 z-[10] flex flex-col justify-start p-1">
        <div className="flex justify-between items-start">
          <TimerOverlay
            mid={round?.mid}
            gameTime={
              data?.status === "SUSPEND"
                ? 0
                : Number(data?.leftSec) || openTime
            }
            totalTime={45}
          />
        </div>
      </div>

      {/* Overlay Cards + Timer */}
      <div className="absolute inset-0 z-[10] w-[120px] h-[180px] flex flex-col justify-start !bg-[#00000066] p-1">
        <p className="text-white text-[10px] font-bold">
          RID: {round?.mid || data?.roundId || "---"}
        </p>

        {/* Joker A */}

        <div className="flex flex-col">
          <p className="text-white font-bold text-[12.5px]">JOKER</p>
          <div className="flex gap-1">
            <CasinoCard value={round?.J1} id="J1" onLoaded={markLoaded} />

          </div>
        </div>

        {/* Player A */}
        <div className="flex flex-col">
          <p className="text-white font-bold text-[12.5px]">PLAYER A</p>
          <div className="flex gap-1">
            <CasinoCard value={round?.C1} id="C1" onLoaded={markLoaded} />
            <CasinoCard value={round?.C2} id="C2" onLoaded={markLoaded} />
            <CasinoCard value={round?.C3} id="C3" onLoaded={markLoaded} />
          </div>
        </div>

        {/* Player B */}
        <div className="flex flex-col">
          <p className="text-white font-bold text-[12.5px]">PLAYER B</p>
          <div className="flex gap-1">
            <CasinoCard value={round?.C4} id="C4" onLoaded={markLoaded} />
            <CasinoCard value={round?.C5} id="C5" onLoaded={markLoaded} />
            <CasinoCard value={round?.C6} id="C6" onLoaded={markLoaded} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default CT990016Tv;
