/* eslint-disable react/prop-types */
import { useEffect, useMemo, useRef, useState } from "react";
import CT990040Tv from "../CasinoIframe/CT990040Tv";
import FullMarketCard990040 from "../FullMarketCards/FullMarketCard990040";
import CT990040Result from "../Result/CT990040Result";
import FixedCasinoVideo from "../FixedCasinoVideo";

function CT990040({ gameId = "99.0040", data, socketDis, result, iframeUrl }) {
  const [selectedResult, setSelectedResult] = useState(null);
  const [showResultModal, setShowResultModal] = useState(false);
  const [selfSuspend, setSelfSuspend] = useState(false);

  const iframeWrapperRef = useRef(null);
  const [iframeHeight, setIframeHeight] = useState(
    typeof window !== "undefined"
      ? Math.min(320, Math.round((window.innerWidth * 9) / 16))
      : 220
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

  const roundId =
    diamondData?.roundId || diamondData?.mid || data?.roundId || data?.mid || "";
  const rawStatus = String(diamondData?.status || data?.status || "").toUpperCase();

  const leftSec = Number(
    diamondData?.leftSec ??
      diamondData?.seconds ??
      diamondData?.autotime ??
      data?.leftSec ??
      data?.seconds ??
      -1
  );

  const isSuspended = useMemo(() => {
    if (selfSuspend || socketDis) return true;
    if (["SUSPEND", "SUSPENDED", "CLOSED"].includes(rawStatus)) {
      return true;
    }
    if (leftSec >= 0 && leftSec <= 2) return true;
    return false;
  }, [rawStatus, leftSec, selfSuspend, socketDis]);

  const marketArr = useMemo(() => {
    if (Array.isArray(diamondData?.marketArr)) return diamondData.marketArr;
    if (Array.isArray(data?.marketArr)) return data.marketArr;
    return [];
  }, [diamondData, data]);

  const recentResults = useMemo(() => {
    return (
      result ||
      diamondData?.results ||
      data?.data?.results ||
      data?.results ||
      []
    );
  }, [result, diamondData, data]);

  return (
    <div className="w-full min-h-[60vh] bg-[#efefef]">
      {/* Fixed TV Iframe */}
      <FixedCasinoVideo wrapperRef={iframeWrapperRef}>
        <CT990040Tv
          gameId={gameId}
          data={data}
          setSelfSuspend={(bool) => setSelfSuspend(bool)}
          iframeUrl={iframeUrl}
        />
      </FixedCasinoVideo>

      {/* Markets (currently empty) & Recent Results */}
      <div style={{ paddingTop: `${iframeHeight + 2}px` }}>
        <FullMarketCard990040
          marketArr={marketArr}
          eventId={diamondData?.eventId || gameId}
          eventNames="3 CARD JUDGEMENT - A"
          isSuspended={isSuspended}
          roundId={roundId}
        />

        {Array.isArray(recentResults) && recentResults.length > 0 && (
          <div className="bg-black h-[42px] px-2.5 flex items-center w-full mt-1 select-none overflow-hidden">
            <p className="text-white font-bold text-[14px] sm:text-[15px] whitespace-nowrap shrink-0 pr-2.5">
              Recent Result
            </p>

            <div
              className="flex items-center gap-[8px] overflow-x-auto overflow-y-hidden grow min-w-0 [&::-webkit-scrollbar]:hidden"
              style={{
                scrollbarWidth: "none",
                msOverflowStyle: "none",
              }}
            >
              {recentResults.map((item, index) => (
                <button
                  key={item?.roundId || item?.mid || index}
                  type="button"
                  onClick={() => {
                    setSelectedResult(item);
                    setShowResultModal(true);
                  }}
                  className="w-[34px] h-[28px] min-w-[34px] rounded-full bg-[#72bbef] text-black font-bold text-[13px] flex items-center justify-center cursor-pointer transition-transform hover:scale-105 shrink-0 select-none"
                >
                  R
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <CT990040Result
        isOpen={showResultModal}
        onClose={() => setShowResultModal(false)}
        result={selectedResult}
        gameId={gameId}
        gameName="3 CARD JUDGEMENT - A"
      />
    </div>
  );
}

export default CT990040;
