import React, { useState, useMemo, useEffect, useRef } from "react";
import FullMarketCards3034 from "../FullMarketCards/FullMarketCard3034";
import CT3034CasinoIframe from "../CasinoIframe/CT3034";
import DT202 from "../Result/DT202";
import FixedCasinoVideo from "../FixedCasinoVideo";

function CT3034({ gameId, data, socketDis, result, iframeUrl }) {
  const [selectedResult, setSelectedResult] = useState(null);
  const [showLucky7b, setShowLucky7b] = useState(false);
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

  const marketArr = data?.marketArr || [];
  const isSuspended = data?.status === "SUSPEND" || socketDis;
  const roundId = data?.roundId;

  // Dynamic Groups with Special Handling for Card Color & Card Rank
  const groupedOptions = useMemo(() => {
    if (!Array.isArray(marketArr)) return [];

    return marketArr.map((market) => {
      const marketName = market.marketName || "";
      const isCardMarket =
        marketName.includes("CARD") && !marketName.includes("COLOR");
      const isColorMarket = marketName.includes("CARD COLOR");

      const options = market.runners.map((runner, idx) => {
        let label =
          market.runnersName?.[runner.selectionId] || runner.selectionId;
        let image = null;
        let icons = null;
        let color = null;

        // === CARD COLOR MARKET ===
        if (isColorMarket) {
          if (label.toUpperCase() === "RED") {
            icons = ["♥", "♦"];
            color = "red";
          } else if (label.toUpperCase() === "BLACK") {
            icons = ["♠", "♣"];
            color = "black";
          }
        }
        // === CARD RANK MARKET ===
        else if (isCardMarket) {
          const cardRank = label === "10" ? "10" : label;
          image = `/cards/${cardRank}.webp`;
          label = cardRank;
        }

        return {
          label: label,
          image: image,
          icons: icons,
          color: color,
          odds: runner.price?.back?.[0]?.price ?? "-",
          value: runner.price?.back?.[0]?.size ?? "0",
          selectionId: runner.selectionId,
          marketId: market.marketId,
          market: marketName,
          mid: roundId,
          index: idx,
        };
      });

      return {
        title: marketName,
        options: options,
        min: market.min || 100,
        max: market.max || 100000,
      };
    });
  }, [marketArr, roundId]);

  return (
    <div className="relative w-full">
      <FixedCasinoVideo wrapperRef={iframeWrapperRef}>
        <CT3034CasinoIframe
          gameId={gameId}
          data={data}
          setSelfSuspend={(bool) => setSelfSuspend(bool)}
          iframeUrl={iframeUrl}
        />
      </FixedCasinoVideo>

      {/* Dynamic Markets */}
      <div style={{ paddingTop: `${iframeHeight + 2}px` }}>
        {groupedOptions.map((group, idx) => (
          <FullMarketCards3034
            key={idx}
            title={group.title}
            options={group.options}
            min={group.min}
            max={group.max}
            eventId={gameId}
            eventNames="DRAGON TIGER"
            isSuspended={isSuspended}
          />
        ))}
      </div>

      {/* ================= RECENT RESULTS ================= */}
      {Array.isArray(result) && result.length > 0 && (
        <div className="bg-black h-[42px] px-2.5 flex items-center w-full mt-1 select-none overflow-hidden">
          {/* TITLE */}
          <p className="text-white font-bold text-[14px] sm:text-[15px] whitespace-nowrap shrink-0 pr-2.5">
            Recent Result
          </p>

          {/* RESULT BUTTONS */}
          <div
            className="flex items-center gap-[9px] overflow-x-auto overflow-y-hidden grow min-w-0 [&::-webkit-scrollbar]:hidden"
            style={{
              scrollbarWidth: "none",
              msOverflowStyle: "none",
            }}
          >
            {result.map((item, index) => {
              const res = String(
                item?.result || item?.winner || "",
              ).toUpperCase();

              let bgColor = "bg-yellow-300";
              let displayText = "Tie";

              if (res === "1" || res === "DRAGON" || res === "D" || res.startsWith("DRAGON")) {
                bgColor = "bg-[#72bbef]";
                displayText = "D";
              } else if (res === "2" || res === "TIGER" || res === "T" || (res.startsWith("T") && !res.startsWith("TIE"))) {
                bgColor = "bg-[#f9a9ba]";
                displayText = "T";
              } else {
                bgColor = "bg-yellow-300";
                displayText = "Tie";
              }

              return (
                <button
                  key={index}
                  onClick={() => {
                    setSelectedResult(item);
                    setShowLucky7b(true);
                  }}
                  className={`w-[32px] h-[28px] min-w-[32px] rounded-full text-black font-bold text-[13px] flex items-center justify-center cursor-pointer transition-transform hover:scale-105 shrink-0 select-none ${bgColor}`}
                >
                  {displayText}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <DT202
        isOpen={showLucky7b}
        onClose={() => setShowLucky7b(false)}
        result={selectedResult}
        gameId={gameId}
      />
    </div>
  );
}

export default CT3034;
