import React, { useEffect, useRef, useState } from "react";

import CT990025Result from "../Result/CT990025Result";
import FullMarketCardAndarBahar990025 from "../FullMarketCards/FullMarketCard990025";
import CT990025Tv from "../CasinoIframe/CT990025Tv";
import FixedCasinoVideo from "../FixedCasinoVideo";

const getWinnerLabel = (item) => {
  const raw = String(
    item?.winner ??
    item?.win ??
    item?.result ??
    item?.gameResult ??
    item?.outcome ??
    ""
  ).toUpperCase().trim();

  if (
    raw.endsWith(" A") ||
    raw === "A" ||
    raw.includes("ANDAR") ||
    raw.includes("BET A") ||
    raw === "1"
  ) {
    return "A";
  }

  if (
    raw.endsWith(" B") ||
    raw === "B" ||
    raw.includes("BAHAR") ||
    raw.includes("BET B") ||
    raw === "2"
  ) {
    return "B";
  }

  if (Array.isArray(item?.results)) {
    const winnerMkt = item.results.find(
      (m) => String(m.marketName).toUpperCase() === "WINNER"
    );
    if (winnerMkt && Array.isArray(winnerMkt.runners)) {
      const winRunner = winnerMkt.runners.find(
        (r) => String(r.result).toUpperCase() === "WINNER"
      );
      if (winRunner) {
        const name = String(
          winnerMkt.runnersName?.[winRunner.selectionId] || ""
        ).toUpperCase();
        if (name.includes("A")) return "A";
        if (name.includes("B")) return "B";
      }
    }
  }

  return raw ? raw.charAt(raw.length - 1) : "-";
};

function CT990025({ gameId, data, socketDis, result, iframeUrl }) {
  const [selectedResult, setSelectedResult] = useState(null);
  const [showTeen, setShowTeen] = useState(false);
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

  return (
    <div className="w-full bg-[#ededed]">
      <FixedCasinoVideo wrapperRef={iframeWrapperRef}>
        <CT990025Tv gameId={gameId} data={data} setSelfSuspend={(bool) => setSelfSuspend(bool)} iframeUrl={iframeUrl} />
      </FixedCasinoVideo>

      <div style={{ paddingTop: `${iframeHeight + 2}px` }}>
        <FullMarketCardAndarBahar990025
          title="ANDAR BAHAR - A"
          data={data}
          gameId={gameId}
          eventNames={"ANDAR BAHAR - A"}
        />
      </div>

      {Array.isArray(result) && result.length > 0 && (
        <div className="bg-black h-[42px] px-2.5 flex items-center w-full mt-1 select-none overflow-hidden">
          {/* TITLE */}
          <p className="text-white font-bold text-[14px] sm:text-[15px] whitespace-nowrap shrink-0 pr-2.5">
            Recent Result
          </p>

          {/* RESULT BUTTONS */}
          <div
            className="flex items-center gap-[6px] overflow-x-auto overflow-y-hidden grow min-w-0 [&::-webkit-scrollbar]:hidden"
            style={{
              scrollbarWidth: "none",
              msOverflowStyle: "none",
            }}
          >
            {result.map((item, index) => {
              const winnerLabel = getWinnerLabel(item);
              const isAndar = winnerLabel === "A";

              return (
                <button
                  key={index}
                  type="button"
                  onClick={() => {
                    setSelectedResult(item);
                    setShowTeen(true);
                  }}
                  className={`${
                    isAndar ? "bg-[#72bbef]" : "bg-[#f9a9ba]"
                  } w-[28px] h-[28px] min-w-[28px] rounded-full text-[13px] text-black font-extrabold flex items-center justify-center shrink-0 active:scale-95 transition-transform shadow-sm cursor-pointer`}
                >
                  {winnerLabel}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <CT990025Result
        isOpen={showTeen}
        onClose={() => setShowTeen(false)}
        result={selectedResult}
        gameId={gameId}
        gameName={"ANDAR BAHAR - A"}
      />
    </div>
  );
}

export default CT990025;