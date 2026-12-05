import React, { useMemo, useState } from "react";
import CT3081Result from "../Result/CT3081Result";
import CT3081CasinoIframe from "../CasinoIframe/CT3081";
import FullMarketCard3081 from "../FullMarketCards/FullMarketCard3081";
import FixedCasinoVideo, { useIframeHeight } from "../FixedCasinoVideo";

function getWinnerLabel(item) {
  const raw = String(
    item?.winner ??
    item?.win ??
    item?.result ??
    item?.outcome ??
    item?.selected ??
    item?.value ??
    "",
  )
    .trim()
    .toUpperCase();

  if (["L", "LOW", "LOW CARD", "1", "A", "PLAYER A"].includes(raw)) return "A";
  if (["H", "HIGH", "HIGH CARD", "2", "B", "PLAYER B"].includes(raw))
    return "B";
  if (["T", "TIE", "DRAW", "0"].includes(raw)) return "T";

  const blob = JSON.stringify(item || {}).toUpperCase();
  if (blob.includes("LOW CARD") || blob.includes("PLAYER A")) return "A";
  if (blob.includes("HIGH CARD") || blob.includes("PLAYER B")) return "B";

  return "T";
}

function getWinnerBg(item) {
  const label = getWinnerLabel(item);

  if (label === "A") return "bg-[#72bbef]";
  if (label === "B") return "bg-[#f9a9ba]";
  return "bg-yellow-300";
}

function CT3081({ gameId, data, socketDis, result, iframeUrl }) {
  const [selectedResult, setSelectedResult] = useState(null);
  const [showLucky7, setShowLucky7] = useState(false);
  const [selfSuspend, setSelfSuspend] = useState(true);
  const { iframeWrapperRef, iframeHeight } = useIframeHeight();

  const rootData =
    data?.diamondCasinoOdds ||
    data?.data?.diamondCasinoOdds ||
    data?.data ||
    data ||
    {};

  const marketOptions = useMemo(() => {
    return Array.isArray(rootData?.t1)
      ? rootData.t1
      : Array.isArray(rootData?.marketArr)
        ? rootData.marketArr
        : [];
  }, [rootData]);

  const isSuspended = rootData?.status === "SUSPEND";

  const recentResults = useMemo(() => {
    if (!Array.isArray(result)) return [];
    return result.slice(0, 10);
  }, [result]);

  return (
    <div className="relative w-full">
      {/* Game video/iframe surface */}
      <FixedCasinoVideo wrapperRef={iframeWrapperRef}>
        <CT3081CasinoIframe
          gameId={gameId}
          data={data}
          setSelfSuspend={(bool) => setSelfSuspend(bool)}
          iframeUrl={iframeUrl}
        />
      </FixedCasinoVideo>

      <div className="px-1" style={{ paddingTop: `${iframeHeight + 2}px` }}>
        <FullMarketCard3081
          eventId={gameId}
          eventNames="diamondcasino"
          isSuspended={isSuspended}
          options={marketOptions}
          min={100}
          max={500000}
          roundId={data?.roundId}
        />
      </div>

      {/* Recent Results */}
      {Array.isArray(recentResults) && recentResults.length > 0 && (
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
            {recentResults.map((item, index) => (
              <button
                key={index}
                onClick={() => {
                  setSelectedResult(item);
                  setShowLucky7(true);
                }}
                className={`w-[32px] h-[28px] min-w-[32px] rounded-full text-black font-bold text-[13px] flex items-center justify-center cursor-pointer transition-transform hover:scale-105 shrink-0 select-none ${getWinnerBg(item)}`}
              >
                {getWinnerLabel(item)}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* modal */}
      <CT3081Result
        isOpen={showLucky7}
        onClose={() => setShowLucky7(false)}
        mid={
          selectedResult?.mid ||
          selectedResult?.roundId ||
          selectedResult?.marketId ||
          selectedResult
        }
        result={selectedResult}
        gameId={gameId}
      />
    </div>
  );
}

export default CT3081;
