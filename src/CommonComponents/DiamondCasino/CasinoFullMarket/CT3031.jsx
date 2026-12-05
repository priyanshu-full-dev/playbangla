import React, { useEffect, useRef, useState } from "react";
import CT3031CasinoIframe from "../CasinoIframe/CT3031";
import FullMarketCards3031 from "../FullMarketCards/FullMarketCard3031";
import FixedCasinoVideo from "../FixedCasinoVideo";
import TeenpattiOneDay from "../Result/TeenpattiOneDay";

function CT3031({ gameId, data, socketDis, result, iframeUrl }) {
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

  const market = data?.marketArr?.[0];

  const roundId = data?.roundId;

  const playerA = market?.runners?.[0];
  const playerB = market?.runners?.[1];

  const mapRunner = (runner) => ({
    label: market?.runnersName?.[runner?.selectionId],

    back: {
      odds: runner?.price?.back?.[0]?.price || 0,
      value: runner?.price?.back?.[0]?.size || 0,
    },

    lay: {
      odds: runner?.price?.lay?.[0]?.price || 0,
      value: runner?.price?.lay?.[0]?.size || 0,
    },

    selectionId: runner?.selectionId,
    marketId: market?.marketId,
    mid: roundId,

    gstatus: runner?.status,

    gameId: gameId,
  });

  const options = [mapRunner(playerA), mapRunner(playerB)];

  /* ================= GLOBAL SUSPEND ================= */
  const isSuspended = data?.status === "SUSPEND";

  return (
    <div className="w-full">
      <FixedCasinoVideo wrapperRef={iframeWrapperRef}>
        <CT3031CasinoIframe
          gameId={gameId}
          data={data}
          setSelfSuspend={(bool) => setSelfSuspend(bool)}
          winner={result?.[0]?.winner}
          iframeUrl={iframeUrl}
        />
      </FixedCasinoVideo>

      <div style={{ paddingTop: `${iframeHeight + 2}px` }}>
        <FullMarketCards3031
          title="WINNER"
          options={options}
          min={market?.min || 100}
          max={market?.max || 500000}
          eventId={gameId}
          eventNames={"1DAY TEEN PATTI"}
          isSuspended={isSuspended}
          suspendRunner={true}
          roundId={roundId}
        />
      </div>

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
                  setShowTeen(true);
                }}
                className={`w-[32px] h-[28px] rounded-full text-black font-bold text-[12px] flex items-center justify-center shrink-0 active:scale-95 transition-transform shadow-sm cursor-pointer ${
                  item?.winner === "A" ? "bg-[#72bbef]" : "bg-[#f9a9ba]"
                }`}
              >
                {item?.winner}
              </button>
            ))}
          </div>
        </div>
      )}

      <TeenpattiOneDay
        isOpen={showTeen}
        onClose={() => setShowTeen(false)}
        result={selectedResult}
        gameId={gameId}
      />
    </div>
  );
}

export default CT3031;
