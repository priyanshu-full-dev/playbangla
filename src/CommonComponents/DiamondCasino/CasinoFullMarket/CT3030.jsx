import React, { useEffect, useRef, useState } from "react";
import FullMarketCards from "../FullMarketCards/FullMarketCards";
import CT3030CasinoIframe from "../CasinoIframe/CT3030";
import Teen20 from "../Result/Teen20";
import FixedCasinoVideo from "../FixedCasinoVideo";

function CT3030({ gameId, data, socketDis, result, iframeUrl }) {
  const [selectedResult, setSelectedResult] = useState(null);
  const [showTeen20, setShowTeen20] = useState(false);
  const [roundId, setRoundId] = useState(null);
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
    cardWidth: "100px",
    cardPadding: "2px 0",
    shadow: "0 2px 7px 1px #67828be6",
    labelColor: "#23282c",
    oddsColor: "black",
    valueColor: "black",
  };

  const gameData = Array.isArray(data) ? data : data?.data?.t2 || [];

  useEffect(() => {
    const newRoundId = data?.roundId || gameData?.[0]?.mid;
    if (newRoundId !== undefined) {
      setRoundId(newRoundId);
    }
  }, [data, gameData]);

  const marketArr =
    (Array.isArray(data?.marketArr) && data.marketArr) ||
    (Array.isArray(data?.data?.marketArr) && data.data.marketArr) ||
    (Array.isArray(data?.diamondCasinoOdds?.marketArr) && data.diamondCasinoOdds.marketArr) ||
    [];

  const groupedOptions = marketArr.map((market) => {
    const runners = Array.isArray(market?.runners)
      ? market.runners
      : market?.runners && typeof market.runners === "object"
      ? Object.values(market.runners)
      : [];

    const runnersName = market?.runnersName || {};

    const options = runners.map((r, i) => {
      const runnerIdStr = String(r?.selectionId ?? "");
      const runnerName =
        runnersName[runnerIdStr] ||
        runnersName[r?.selectionId] ||
        (runnersName && typeof runnersName === "object" ? Object.values(runnersName)[i] : null) ||
        r?.name ||
        r?.runnerName ||
        (i === 0 ? "PLAYER A" : i === 1 ? "PLAYER B" : `Runner ${i + 1}`);

      return {
        label: runnerName,
        odds: r?.price?.back?.[0]?.price ?? r?.odds ?? 0,
        value: String(r?.price?.back?.[0]?.size ?? r?.value ?? 0),
        selectionId: r?.selectionId ?? i + 1,
        marketId: market?.marketId,
        market: market?.marketName,
        mid: roundId,
        game_id: gameId,
      };
    });

    const isSuspended =
      runners.length > 0 && runners.every((r) => r?.status === "SUSPEND");

    return {
      title: market?.marketName || "WINNER",
      options,
      min: market?.min,
      max: market?.max,
      isSuspended,
    };
  });

  return (
    <div className="w-full">
      {/* Fixed Iframe */}
      <FixedCasinoVideo wrapperRef={iframeWrapperRef}>
        <CT3030CasinoIframe
          gameId={gameId}
          data={data}
          setSelfSuspend={setSelfSuspend}
          iframeUrl={iframeUrl}
        />
      </FixedCasinoVideo>

      {/* Dynamic Space */}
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
                eventNames="teen20"
                isSuspended={group.isSuspended}
              />
            )
        )}

        {/* Recent Results */}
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
              {result.map((item, index) => (
                <button
                  key={item?.roundId || index}
                  type="button"
                  onClick={() => {
                    setSelectedResult(item);
                    setShowTeen20(true);
                  }}
                  className={`w-[32px] h-[28px] rounded-full text-black font-bold text-[12px] flex items-center justify-center shrink-0 active:scale-95 transition-transform shadow-sm cursor-pointer ${item?.winner === "A"
                      ? "bg-[#72bbef]"
                      : item?.winner === "B"
                        ? "bg-[#f9a9ba]"
                        : "bg-yellow-300"
                    }`}
                >
                  {item?.winner}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <Teen20
        isOpen={showTeen20}
        onClose={() => setShowTeen20(false)}
        result={selectedResult}
        gameId={gameId}
      />
    </div>
  );
}

export default CT3030;