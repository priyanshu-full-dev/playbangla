import { useEffect, useRef, useState, useCallback, useMemo } from "react";
import TimerOverlay from "./TimerOverlay";
import UniversalCasinoIframe from "../UniversalCasinoIframe";

const getCardImageSrc = (value) => {
  if (!value || value === "0" || value === "1") return "/card/0.png";
  const val = String(value).trim();
  if (val.startsWith("/")) return val;
  if (
    val.endsWith(".png") ||
    val.endsWith(".webp") ||
    val.endsWith(".jpeg") ||
    val.endsWith(".jpg")
  ) {
    return `/card/${val}`;
  }
  if (val.endsWith("_")) {
    return `/card/${val}.png`;
  }
  if (/^[SHDC][0-9AJQK]+$/i.test(val)) {
    return `/card/${val}_.png`;
  }
  return `/card/${val}_.png`;
};

const CasinoCard = ({ value, id, onLoaded }) => {
  if (!value) return null;

  const src = getCardImageSrc(value);

  const handleLoad = useCallback(() => {
    onLoaded?.(id);
  }, [id, onLoaded]);

  return (
    <img
      src={src}
      alt={`Card ${value}`}
      className="w-[24px] h-auto object-contain shrink-0 rounded-[2px]"
      onLoad={handleLoad}
      loading="eager"
      onError={(e) => {
        const cur = e.currentTarget.src;
        if (cur.endsWith("_.png")) {
          e.currentTarget.src = cur.replace("_.png", ".png");
        } else if (cur.includes("/card/") && !cur.includes("/cards/")) {
          const cardName = cur
            .split("/")
            .pop()
            .replace(/\.[^.]+$/, "")
            .replace(/_$/, "");
          e.currentTarget.src = `/cards/${cardName}.webp`;
        } else if (!cur.includes("/card/0.png")) {
          e.currentTarget.src = "/card/0.png";
        }
      }}
    />
  );
};

const CT990046Tv = ({ gameId, data, setSelfSuspend, iframeUrl }) => {
  const [round, setRound] = useState(null);
  const [timeLeft, setTimeLeft] = useState(0);
  const [openTime, setOpenTime] = useState(0);

  useEffect(() => {
    setOpenTime(Number(data?.leftSecBase || 15));
  }, [data?.status, data?.leftSecBase]);

  useEffect(() => {
    if (data?.status === "SUSPEND") return;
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
      cardsArr: data?.cardsArr || {},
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

  const KEY_TO_NAME = {
    HK: "HEART KING",
    SK: "SPADE KING",
    DK: "DIAMOND KING",
    CK: "CLUB KING",
  };

  const WINNING_LENGTH = 5;

  const suitToKing = { C: "CK", D: "DK", H: "HK", S: "SK" };

  const raceState = useMemo(() => {
    const source =
      round?.cardsArr ||
      data?.cardsArr ||
      data?.cards ||
      data?.diamondCasinoOdds?.cardsArr ||
      data?.diamondCasinoOdds?.cards ||
      data?.data?.cardsArr ||
      data?.data?.cards ||
      {};

    const orderedKeys = ["HK", "SK", "DK", "CK"];
    const kingPiles = { CK: [], DK: [], HK: [], SK: [] };

    // Check if source is already king-grouped
    const isKingGrouped =
      source?.CK !== undefined ||
      source?.DK !== undefined ||
      source?.HK !== undefined ||
      source?.SK !== undefined;

    if (isKingGrouped) {
      for (const k of orderedKeys) {
        const val = source[k];
        if (Array.isArray(val)) {
          kingPiles[k] = val
            .map(String)
            .filter((c) => c && c !== "0" && c !== "1");
        } else if (typeof val === "object" && val !== null) {
          kingPiles[k] = Object.values(val)
            .map(String)
            .filter((c) => c && c !== "0" && c !== "1");
        } else if (typeof val === "string" && val) {
          kingPiles[k] = val
            .split(",")
            .map((s) => s.trim())
            .filter((c) => c && c !== "0" && c !== "1");
        }
      }
    } else {
      const allCards = [];
      if (Array.isArray(source)) {
        allCards.push(...source);
      } else if (typeof source === "string" && source.includes(",")) {
        allCards.push(...source.split(","));
      } else if (typeof source === "object" && source !== null) {
        const sortedKeys = Object.keys(source).sort(
          (a, b) => Number(a) - Number(b),
        );
        for (const key of sortedKeys) {
          if (source[key]) allCards.push(source[key]);
        }
      }

      for (const card of allCards) {
        const cardStr = String(card || "").trim();
        if (!cardStr || cardStr === "0" || cardStr === "1") continue;
        const suitLetter = cardStr.charAt(0).toUpperCase();
        const kingCode = suitToKing[suitLetter];
        if (kingCode) {
          kingPiles[kingCode].push(cardStr);
        }
      }
    }

    const declaredWinner = String(data?.winner || data?.result || "")
      .toUpperCase()
      .trim();

    let leaderKey = null;
    let leaderLen = 0;

    for (const key of orderedKeys) {
      const count = kingPiles[key]?.length || 0;
      if (count > leaderLen) {
        leaderLen = count;
        leaderKey = key;
      }
    }

    if (declaredWinner) {
      const matchKey = orderedKeys.find(
        (k) => k === declaredWinner || KEY_TO_NAME[k] === declaredWinner,
      );
      if (matchKey && kingPiles[matchKey]?.length > 0) {
        leaderKey = matchKey;
        leaderLen = kingPiles[matchKey].length;
      }
    }

    if (!leaderKey || leaderLen === 0) return null;

    return {
      key: leaderKey,
      name: KEY_TO_NAME[leaderKey],
      cards: kingPiles[leaderKey],
      isWinner: leaderLen >= WINNING_LENGTH || Boolean(declaredWinner),
    };
  }, [
    round?.cardsArr,
    data?.cardsArr,
    data?.cards,
    data?.diamondCasinoOdds?.cardsArr,
    data?.diamondCasinoOdds?.cards,
    data?.data?.cardsArr,
    data?.data?.cards,
    data?.winner,
    data?.result,
  ]);

  const cardOrder = raceState?.cards || [];
  const hasCards = cardOrder.length > 0;

  return (
    <div className="bg-black aspect-video relative w-full h-full overflow-hidden">
      <div className="relative w-full aspect-video bg-black">
        <UniversalCasinoIframe
          gameId={gameId || "99.0046"}
          iframeUrl={iframeUrl}
        />
        {data?.badgeresult && (
          <div className="absolute h-[100%] w-[100%] top-0">
            <div className="absolute left-0 bottom-1/2 w-full p-[5px] box-content flex justify-center z-20"><div className="px-[6px] py-[6px] min-h-[20px] text-[14px] leading-[21px] font-normal text-black uppercase
          bg-[linear-gradient(-180deg,#fd8f3b_0%,#fd3523_100%)] rounded-[16px_2px]">{data?.badgeresult} WIN</div></div>
          </div>
        )}
      </div>

      <div className="absolute inset-0 z-[10] flex flex-col justify-start p-1 pointer-events-none">
        <div className="flex justify-between items-start">
          <TimerOverlay
            mid={round?.mid}
            gameTime={data?.status === "SUSPEND" ? 0 : Number(data?.leftSec)}
            totalTime={45}
          />
        </div>
      </div>

      {/* Cards on left edge under RID (vertical single column as in original) */}
      <div className="absolute top-0 left-0 z-[10] w-[45px] h-auto bg-[#00000066] p-1 flex flex-col pointer-events-none rounded-br">
        <p className="text-white text-[10px] font-bold">
          RID: {round?.mid || data?.roundId || "---"}
        </p>

        {hasCards && (
          <div className="mt-1 flex flex-col gap-[3px] items-start">
            {cardOrder.map((cardValue, index) => (
              <CasinoCard
                key={`${cardValue}-${index}`}
                value={cardValue}
                id={`${cardValue}-${index}`}
                onLoaded={markLoaded}
              />
            ))}
          </div>
        )}
      </div>

      {/* Winner Center Badge matching original design */}
      {/* {raceState?.isWinner && (
        <div className="absolute inset-0 flex items-center justify-center z-[25] pointer-events-none">
          <div className="bg-[#ff6e1a] text-black font-black px-4 py-2 rounded-md shadow-2xl text-[14px] border border-black/80 uppercase tracking-wide">
            {raceState.name} WIN
          </div>
        </div>
      )} */}
    </div>
  );
};

export default CT990046Tv;
