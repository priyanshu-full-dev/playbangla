import React, { useEffect, useRef, useState } from "react";

import CT990041Result from "../Result/CT990041Result";
import FullMarketCard990041 from "../FullMarketCards/FullMarketCard990041";
import CT990041Tv from "../CasinoIframe/CT990041Tv";
import FixedCasinoVideo from "../FixedCasinoVideo";

function CT990041({ gameId, data, socketDis, result, iframeUrl }) {
  const [selectedResult, setSelectedResult] = useState(null);
  const [showTeen, setShowTeen] = useState(false);
  const [selfSuspend, setSelfSuspend] = useState(false);

  const iframeWrapperRef = useRef(null);
  const [iframeHeight, setIframeHeight] = useState(
    typeof window !== "undefined"
      ? Math.min(320, Math.round((window.innerWidth * 9) / 16))
      : 220,
  );

  /* =========================================================
     IFRAME HEIGHT
  ========================================================= */

  useEffect(() => {
    const element = iframeWrapperRef.current;

    if (!element) return;

    const updateHeight = () => {
      const nextHeight = element.offsetHeight;

      setIframeHeight((prevHeight) =>
        prevHeight === nextHeight ? prevHeight : nextHeight,
      );
    };

    updateHeight();

    const resizeObserver = new ResizeObserver(updateHeight);

    resizeObserver.observe(element);

    return () => {
      resizeObserver.disconnect();
    };
  }, []);

  /* =========================================================
     RECENT RESULTS LOGIC (Matched with reference)
  ========================================================= */

  const recentResults = Array.isArray(result)
    ? result.slice(-10).reverse()
    : [];

  const getWinnerBgColor = (winner) => {
    const upperWinner = String(winner || "").toUpperCase();
    if (upperWinner.startsWith("D")) return "#6cb2eb"; // Dragon -> Light Blue
    if (upperWinner.startsWith("T")) return "#ff4000"; // Tiger -> Red/Orange
    if (upperWinner.startsWith("L")) return "#fff200"; // Lion -> Bright Yellow
    return "#9ca3af"; // Default Gray
  };

  return (
    <div className="w-full">
      {/* =====================================================
          CASINO TV
      ===================================================== */}
      <FixedCasinoVideo wrapperRef={iframeWrapperRef}>
        <CT990041Tv gameId={gameId} data={data} setSelfSuspend={setSelfSuspend} iframeUrl={iframeUrl} />
      </FixedCasinoVideo>

      {/* =====================================================
          MARKETS
      ===================================================== */}
      <div style={{ paddingTop: `${iframeHeight + 2}px` }}>
        <FullMarketCard990041
          title="DRAGON TIGER LION"
          data={data}
          gameId={gameId}
          eventNames={"DRAGON TIGER LION"}
        />
      </div>

      {/* =====================================================
          RECENT RESULTS
      ===================================================== */}
      {recentResults.length > 0 && (
        <div className="bg-black h-[42px] px-2.5 flex items-center w-full mt-1 select-none overflow-hidden">
          {/* TITLE */}
          <p className="text-white font-bold text-[14px] sm:text-[15px] whitespace-nowrap shrink-0 pr-2.5">
            Recent Result
          </p>

          {/* RESULT BUTTONS */}
          <div
            className="flex items-center gap-[8px] overflow-x-auto overflow-y-hidden grow min-w-0 [&::-webkit-scrollbar]:hidden"
            style={{
              scrollbarWidth: "none",
              msOverflowStyle: "none",
            }}
          >
            {recentResults.map((item, index) => {
              // Get D, T, or L from winner name
              const winnerLetter = item?.winner ? String(item.winner).charAt(0).toUpperCase() : "-";
              const bgColor = getWinnerBgColor(item?.winner);

              return (
                <button
                  key={item?.roundId || index}
                  type="button"
                  onClick={() => {
                    setSelectedResult(item);
                    setShowTeen(true);
                  }}
                  className="w-[28px] h-[28px] min-w-[32px] rounded-full text-black font-bold text-[12px] flex items-center justify-center shrink-0 active:scale-95 transition-transform shadow-sm cursor-pointer"
                  style={{ backgroundColor: bgColor }}
                >
                  {winnerLetter}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* =====================================================
          RESULT POPUP
      ===================================================== */}
      <CT990041Result
        isOpen={showTeen}
        onClose={() => {
          setShowTeen(false);
          setSelectedResult(null);
        }}
        result={selectedResult}
        gameId={gameId}
        gameName={"DTL TEENPATTI - A"}
      />
    </div>
  );
}

export default CT990041;