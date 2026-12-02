import { useEffect, useRef, useState, useCallback } from "react";
import TimerOverlay from "./TimerOverlay";
import UniversalCasinoIframe from "../UniversalCasinoIframe";

const CasinoCard = ({ value, id, onLoaded }) => {
  if (!value && value !== 0 && value !== "0") return null;

  const isPlaceholder = value === "0" || value === 0 || value === "null" || !value;
  const imgSrc = isPlaceholder
    ? "/card/0.png"
    : String(value).endsWith(".png")
      ? `/card/${value}`
      : String(value).endsWith("_")
        ? `/card/${value}.png`
        : `/card/${value}_.png`;

  const handleLoad = useCallback(() => {
    if (!isPlaceholder) {
      onLoaded?.(id);
    }
  }, [id, isPlaceholder, onLoaded]);

  return (
    <img
      src={imgSrc}
      alt={`Card ${value}`}
      className="w-[23px]"
      onLoad={handleLoad}
      onError={(e) => {
        if (!e.currentTarget.src.includes("/card/0.png")) {
          e.currentTarget.src = "/card/0.png";
        }
      }}
      loading="eager"
    />
  );
};

const CT3058CasinoIframe = ({
  gameId,
  data,
  setSelfSuspend,
  winner,
  iframeUrl,
}) => {
  const [round, setRound] = useState(null);
  const [timeLeft, setTimeLeft] = useState(0);

  const initialTimeRef = useRef(0);
  const startRef = useRef(null);
  const [loadedCards, setLoadedCards] = useState({});

  useEffect(() => {
    setSelfSuspend(timeLeft <= 1);
  }, [timeLeft, setSelfSuspend]);

  const markLoaded = useCallback((key) => {
    setLoadedCards((prev) => ({ ...prev, [key]: true }));
  }, []);

  useEffect(() => {
    const rawCard =
      data?.cardsArr?.CARD?.card_1 ||
      data?.cards?.CARD?.card_1 ||
      data?.cardsArr?.card ||
      data?.cards?.card ||
      data?.cardsArr?.card_1 ||
      data?.cards?.card_1 ||
      data?.cardsArr?.[0] ||
      data?.cards?.[0] ||
      data?.card ||
      "0";

    const mergedRound = {
      mid: data?.roundId,
      autotime: Number(data?.leftSec ?? data?.seconds ?? 0),
      C1: rawCard,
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

  const [showPopup, setShowPopup] = useState(false);

  const flag = round?.mid && loadedCards["C1"] && timeLeft <= 0;

  useEffect(() => {
    if (flag) {
      const timer = setTimeout(() => {
        setShowPopup(true);
      }, 2000);

      return () => clearTimeout(timer);
    } else {
      setShowPopup(false);
    }
  }, [flag]);



  return (
    <div className="bg-black aspect-video relative w-full h-full overflow-hidden">
      <div className="relative w-full aspect-video bg-black">
        <UniversalCasinoIframe
          gameId={gameId || "99.0030"}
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
            gameTime={Number(round?.autotime)}
            totalTime={17}
          />
        </div>
      </div>

      {/* Overlay Cards + Timer */}
      <div className="absolute inset-0 z-[10] w-[120px] h-[75px] flex flex-col justify-start !bg-[#00000066] p-1">
        <p className="text-white text-[10px] font-bold">
          RID: {round?.mid || data?.roundId || "---"}
        </p>
        {/* Player A */}
        <div className="flex flex-col">
          <p className="text-white font-bold text-[12.5px]">CARD</p>
          <div className="flex gap-1">
            <CasinoCard value={round?.C1} id="C1" onLoaded={markLoaded} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default CT3058CasinoIframe;
