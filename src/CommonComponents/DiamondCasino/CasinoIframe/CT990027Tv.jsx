/* eslint-disable react/prop-types */
import { useEffect, useMemo, useRef, useState } from "react";
import { useSelector } from "react-redux";
import TimerOverlay from "./TimerOverlay";
import UniversalCasinoIframe from "../UniversalCasinoIframe";
import { extractCasinoWarCards, isPlaceholderCard } from "./casinoWarCardUtils";
import { selectSiteTopHeaderColor } from "../../../utils/helper/commonSelectors";

// Normalize all card code shapes ("H10", "H10_", "10H", "10HH") into valid assets in /card/ or /cards/
const getCardCandidates = (value) => {
  if (isPlaceholderCard(value)) {
    return ["/card/0.png"];
  }

  const raw = String(value).trim();
  const upper = raw.toUpperCase().replace(/_$/, "");
  const candidates = [];

  if (raw.endsWith(".png") || raw.endsWith(".webp") || raw.endsWith(".jpg")) {
    candidates.push(raw.startsWith("/") ? raw : `/card/${raw}`);
  } else {
    // 1. Suit-first: H10, C9, HQ, SA
    const suitFirst = upper.match(/^([CDHS])(10|[2-9AJQK])$/);
    // 2. Rank + Double-suit: 10HH, 9CC, QHH
    const rankSuitDouble = upper.match(/^(10|[2-9AJQK])([CDHS])\2$/);
    // 3. Rank + Single-suit: 10H, 9C, QH
    const rankSuitSingle = upper.match(/^(10|[2-9AJQK])([CDHS])$/);

    if (suitFirst) {
      const [, suit, rank] = suitFirst;
      candidates.push(`/card/${suit}${rank}_.png`);
      candidates.push(`/card/${suit}${rank}.png`);
      candidates.push(`/cards/${rank}${suit}${suit}.webp`);
    } else if (rankSuitDouble) {
      const [, rank, suit] = rankSuitDouble;
      candidates.push(`/card/${suit}${rank}_.png`);
      candidates.push(`/cards/${rank}${suit}${suit}.webp`);
    } else if (rankSuitSingle) {
      const [, rank, suit] = rankSuitSingle;
      candidates.push(`/card/${suit}${rank}_.png`);
      candidates.push(`/cards/${rank}${suit}${suit}.webp`);
      candidates.push(`/card/${rank}${suit}_.png`);
    } else {
      candidates.push(`/card/${upper}_.png`);
      candidates.push(`/card/${upper}.png`);
      candidates.push(`/cards/${upper}.webp`);
    }
  }

  candidates.push("/card/0.png");
  return candidates;
};

const CasinoCard = ({
  value,
  alt = "Card",
  className = "w-[24px] h-[33px]",
}) => {
  const isOpen = !isPlaceholderCard(value);
  const candidates = useMemo(() => getCardCandidates(value), [value]);
  const [attemptIdx, setAttemptIdx] = useState(0);

  useEffect(() => {
    setAttemptIdx(0);
  }, [value]);

  const frontSrc = candidates[Math.min(attemptIdx, candidates.length - 1)] || "/card/0.png";

  return (
    <div
      className={`relative select-none ${className}`}
      style={{ perspective: "600px" }}
    >
      <div
        className="relative w-full h-full"
        style={{
          transformStyle: "preserve-3d",
          transition: isOpen
            ? "transform 0.55s cubic-bezier(0.22, 1, 0.36, 1)"
            : "none",
          transform: isOpen ? "rotateY(180deg)" : "rotateY(0deg)",
        }}
      >
        {/* Back of card (shown before deal) */}
        <img
          src="/card/0.png"
          alt="Card Back"
          className="absolute inset-0 w-full h-full object-contain rounded-[3px]"
          style={{
            backfaceVisibility: "hidden",
            WebkitBackfaceVisibility: "hidden",
          }}
          loading="eager"
          draggable={false}
        />

        {/* Front face of card (revealed via 3D flip) */}
        {isOpen && (
          <img
            src={frontSrc}
            alt={alt}
            className="absolute inset-0 w-full h-full object-contain rounded-[3px] bg-white shadow-sm"
            style={{
              backfaceVisibility: "hidden",
              WebkitBackfaceVisibility: "hidden",
              transform: "rotateY(180deg)",
            }}
            loading="eager"
            draggable={false}
            onError={() => {
              setAttemptIdx((prev) =>
                prev + 1 < candidates.length ? prev + 1 : prev
              );
            }}
          />
        )}
      </div>
    </div>
  );
};

const CT990027Tv = ({
  gameId = "99.0027",
  data,
  setSelfSuspend,
  iframeUrl,
  selectedPlayer = 1,
  onSelectPlayer,
}) => {
  const TopHeaderColor = useSelector(selectSiteTopHeaderColor());
  const topBarColor = useSelector((state) => state?.site?.siteDetails?.topBarColor);
  const dynamicBgStart = TopHeaderColor?.start || topBarColor?.start || "#F6A21E";
  const dynamicBgEnd = TopHeaderColor?.end || topBarColor?.end || "#efae4b";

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

  const roundId = diamondData?.roundId || diamondData?.mid || data?.roundId || data?.mid || "";
  const status = String(diamondData?.status || data?.status || "").toUpperCase();
  const isSuspended =
    status === "SUSPEND" || status === "SUSPENDED" || status === "CLOSED";

  const rawSeconds = Number(
    diamondData?.leftSec ??
      diamondData?.seconds ??
      diamondData?.autotime ??
      data?.leftSec ??
      data?.seconds ??
      0
  );

  const totalTime = Number(
    diamondData?.initialLeftSec ||
      diamondData?.leftSecBase ||
      data?.initialLeftSec ||
      data?.leftSecBase ||
      15
  );

  const badgeResult =
    diamondData?.badgeresult ||
    diamondData?.badgeResult ||
    data?.badgeresult ||
    data?.badgeResult;

  const { dealer, players } = useMemo(
    () => extractCasinoWarCards(diamondData, data),
    [diamondData, data]
  );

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
  }, [isSuspended, rawSeconds, roundId]);

  useEffect(() => {
    if (typeof setSelfSuspend === "function") {
      setSelfSuspend(displayTime <= 2);
    }
  }, [displayTime, setSelfSuspend]);

  return (
    <div className="w-full bg-black">
      {/* Top Video Area */}
      <div className="bg-black aspect-video relative w-full overflow-hidden">
        <div className="relative w-full aspect-video bg-black">
          <UniversalCasinoIframe
            gameId={gameId || "99.0027"}
            iframeUrl={iframeUrl}
          />
          {badgeResult && (
            <div className="absolute inset-0 pointer-events-none">
              <div className="absolute left-0 bottom-1/2 w-full p-[5px] box-content flex justify-center z-20">
                <div
                  className="px-[8px] py-[6px] min-h-[20px] text-[14px] leading-[21px] font-semibold text-black uppercase rounded-[16px_2px]"
                  style={{
                    background: "linear-gradient(-180deg, #fd8f3b 0%, #fd3523 100%)",
                  }}
                >
                  {badgeResult}
                </div>
              </div>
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

        {/* Top Left: RID + DEALER + Dealer Card */}
        <div className="absolute top-0 left-0 z-[10] min-w-[105px] flex flex-col justify-start !bg-[#00000075] px-1.5 py-1 rounded-br-[2px]">
          <p className="text-white text-[10px] sm:text-[11px] font-bold leading-tight whitespace-nowrap">
            RID: {roundId || "---"}
          </p>
          <p className="text-white font-bold text-[11px] sm:text-[12px] uppercase leading-tight mt-0.5">
            DEALER
          </p>
          <div className="mt-0.5 flex items-center">
            <CasinoCard
              value={dealer}
              alt="Dealer Card"
              className="w-[24px] sm:w-[27px] h-[33px] sm:h-[37px]"
            />
          </div>
        </div>
      </div>

      {/* Bottom Dynamic Color Bar: 6 Player Cards + Player Selector Tabs (1-6) */}
      <div
        className="w-full"
        style={{
          background: `linear-gradient(180deg, ${dynamicBgStart}, ${dynamicBgEnd})`,
        }}
      >
        {/* 6 Player Cards Row */}
        <div className="grid grid-cols-6 items-center divide-x divide-white/25 pt-1.5 pb-1">
          {players.map((cardVal, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => onSelectPlayer?.(idx + 1)}
              className="flex items-center justify-center py-0.5 focus:outline-none cursor-pointer"
            >
              <CasinoCard
                value={cardVal}
                alt={`Player ${idx + 1} Card`}
                className="w-[34px] sm:w-[40px] h-[45px] sm:h-[52px]"
              />
            </button>
          ))}
        </div>

        {/* 1..6 Player Number Tabs */}
        <div className="grid grid-cols-6 items-center gap-x-0.5 px-1 pb-2 pt-1">
          {players.map((_, idx) => {
            const playerNum = idx + 1;
            const isSelected = Number(selectedPlayer) === playerNum;
            return (
              <button
                key={playerNum}
                type="button"
                onClick={() => onSelectPlayer?.(playerNum)}
                className={`h-[32px] sm:h-[34px] w-full flex items-center justify-center text-[13px] font-bold transition-all cursor-pointer focus:outline-none ${
                  isSelected
                    ? "bg-black text-white rounded-full shadow-sm"
                    : "bg-transparent text-black border-r-[1.5px] border-black/80 rounded-r-[18px]"
                }`}
              >
                {playerNum}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default CT990027Tv;
