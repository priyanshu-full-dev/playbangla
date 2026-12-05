import React, { useEffect, useRef, useState } from "react";
import CT3058CasinoIframe from "../CasinoIframe/CT3058";
import FullMarketCards from "../FullMarketCards/FullMarketCards";
import Lucky7 from "../Result/Lucky7";
import FixedCasinoVideo from "../FixedCasinoVideo";

function CT3058({ gameId, data, socketDis, result, iframeUrl }) {

  
  const [selectedResult, setSelectedResult] = useState(null);
  const [showLucky7, setShowLucky7] = useState(false);
  const [selfSuspend, setSelfSuspend] = useState(false);

  const iframeWrapperRef = useRef(null);
  const [iframeHeight, setIframeHeight] = useState(
    typeof window !== "undefined"
      ? Math.min(320, Math.round((window.innerWidth * 9) / 16))
      : 220,
  );

  useEffect(() => {
    const updateHeight = () => {
      if (iframeWrapperRef.current) {
        setIframeHeight(iframeWrapperRef.current.offsetHeight);
      }
    };

    updateHeight();

    const resizeObserver = new ResizeObserver(updateHeight);

    if (iframeWrapperRef.current) {
      resizeObserver.observe(iframeWrapperRef.current);
    }

    window.addEventListener("resize", updateHeight);

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener("resize", updateHeight);
    };
  }, []);

  const defaultCardProps = {
    layout: "col",
    bgColor: "#72bbef",
    cardWidth: "110px",
    cardPadding: "4px 0",
    shadow: "0 2px 7px 1px #67828be6",
    labelColor: "black",
    oddsColor: "black",
    valueColor: "black",
  };

  const gameData = Array.isArray(data) ? data : data?.data?.t2 || [];
  const roundId = data?.roundId;

  const marketArr = data?.marketArr || data?.data?.marketArr || [];

const isSuspended =
  data?.status === "SUSPEND" ||
  socketDis ||
  selfSuspend;

  const groupedOptions = marketArr.map((market) => ({
    title: market.marketName,
    min: market.min,
    max: market.max,

    options: market.runners.map((runner) => {
      const label =
        market.runnersName?.[runner.selectionId] || runner.selectionId;

      const suitIcons = {
        SPADES: ["♠"],
        HEARTS: ["♥"],
        DIAMONDS: ["♦"],
        CLUBS: ["♣"],
      };

      return {
        label,

        image:
          market.marketName === "LUCKY CARD" ? `/cards/${label}.webp` : null,

        icons: suitIcons[label] || null,

        color: label === "HEARTS" || label === "DIAMONDS" ? "red" : "black",

        odds: runner.price?.back?.[0]?.price ?? "-",

        value: runner.price?.back?.[0]?.size ?? "-",

        selectionId: runner.selectionId,
        marketId: market.marketId,
        market: market.marketName,
        event_id: gameId,
        mid: roundId,
      };
    }),
  }));

  return (
    <div className="w-full">
      <FixedCasinoVideo wrapperRef={iframeWrapperRef}>
        {/* Casino Game */}
        <CT3058CasinoIframe
          gameId={gameId}
          data={data}
          setSelfSuspend={(bool) => setSelfSuspend(bool)}
          winner={result?.[0]?.winner}
          iframeUrl={iframeUrl}
        />
      </FixedCasinoVideo>
      <div style={{ paddingTop: `${iframeHeight + 2}px` }}>
        {groupedOptions.map(
          (group, idx) =>
            group.options?.length > 0 && (
              <FullMarketCards
                key={idx}
                title={group.title}
                options={group.options}
                min={group.min}
                max={group.max}
                {...defaultCardProps}
                eventId={gameId}
                eventNames={"lucky7"}
                isSuspended={isSuspended}
              />
            ),
        )}
      </div>

      {/* Recent Results */}
      {Array.isArray(result) && result.length > 0 && (
        <div className="bg-black h-[42px] px-2.5 flex items-center w-full mt-1 select-none overflow-hidden">
          <p className="text-white font-bold text-[14px] sm:text-[15px] whitespace-nowrap shrink-0 pr-2.5">
            Recent Result
          </p>
          <div
            className="flex items-center gap-[9px] overflow-x-auto overflow-y-hidden grow min-w-0 [&::-webkit-scrollbar]:hidden"
            style={{
              scrollbarWidth: "none",
              msOverflowStyle: "none",
            }}
          >
            {result.map((item, index) => (
              <button
                key={item?.roundId || index}
                type="button"
                onClick={() => {
                  setSelectedResult(item);
                  setShowLucky7(true);
                }}
                className={`w-[32px] h-[28px] rounded-full text-black font-bold text-[12px] flex items-center justify-center shrink-0 active:scale-95 transition-transform shadow-sm cursor-pointer ${
                  item?.winner === "H"
                    ? "bg-[#72bbef]"
                    : item?.winner === "L"
                      ? "bg-[#f9a9ba]"
                      : "bg-yellow-300"
                }`}
              >
                {item?.winner === "L" ? "L" : item?.winner === "H" ? "H" : "T"}
              </button>
            ))}
          </div>
        </div>
      )}

      <Lucky7
        isOpen={showLucky7}
        onClose={() => setShowLucky7(false)}
        result={selectedResult}
        gameId={gameId}
      />
    </div>
  );
}

export default CT3058;
