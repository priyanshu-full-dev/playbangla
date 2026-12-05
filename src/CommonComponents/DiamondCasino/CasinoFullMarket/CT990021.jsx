import React, { useEffect, useRef, useState, useMemo } from "react";
import CT990021CasinoIframe from "../CasinoIframe/CT990021";
import CT990021Result from "../Result/CT990021Result";
import FullMarketCard990021 from "../FullMarketCards/FullMarketCard990021";
import FixedCasinoVideo from "../FixedCasinoVideo";

function CT990021({ gameId = "99.0021", data, socketDis, result, iframeUrl }) {
  const [selectedResult, setSelectedResult] = useState(null);
  const [showDt20, setShowDt20] = useState(false);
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

  const roundId = diamondData?.roundId || data?.roundId || "";
  const rawStatus = (diamondData?.status || data?.status || "").toUpperCase();

  const leftSec = Number(
    diamondData?.leftSec ??
    diamondData?.seconds ??
    data?.leftSec ??
    data?.seconds ??
    -1
  );

  const isSuspended = useMemo(() => {
    if (selfSuspend || socketDis) return true;
    if (rawStatus === "SUSPEND" || rawStatus === "SUSPENDED" || rawStatus === "CLOSED") {
      return true;
    }
    if (leftSec >= 0 && leftSec <= 2) return true;
    return false;
  }, [rawStatus, leftSec, selfSuspend, socketDis]);

  const marketArr = useMemo(() => {
    const rawMarkets = Array.isArray(diamondData?.marketArr)
      ? diamondData.marketArr
      : Array.isArray(data?.marketArr)
        ? data.marketArr
        : [];

    const t1Markets = Array.isArray(diamondData?.t1)
      ? diamondData.t1
      : Array.isArray(data?.t1)
        ? data.t1
        : [];

    if (rawMarkets.length === 0 && t1Markets.length > 0) {
      return t1Markets;
    }

    return rawMarkets.map((market, idx) => {
      const matchT1 =
        t1Markets.find(
          (t) =>
            t.marketId === market.marketId ||
            t.marketName === market.marketName
        ) || t1Markets[idx];

      let runners = [];
      if (Array.isArray(matchT1?.runners) && matchT1.runners.length > 0) {
        runners = matchT1.runners.map((r) => ({
          ...r,
          selectionId: r.selectionId || r.sid,
          status: r.status || r.gstatus || (isSuspended ? "SUSPEND" : "ONLINE"),
          price: r.price || {
            back: r.back || [{ price: r.odds || r.b1 || 1.95, size: r.value || r.bs1 || 0 }],
            lay: r.lay || [{ price: r.l1 || 0, size: r.ls1 || 0 }],
          },
        }));
      } else if (Array.isArray(market?.runners)) {
        runners = market.runners.map((r) => ({
          ...r,
          selectionId: r.selectionId || r.sid,
          status: r.status || (isSuspended ? "SUSPEND" : "ONLINE"),
          price: r.price || {
            back: [{ price: 1.95, size: 0 }],
            lay: [{ price: 0, size: 0 }],
          },
        }));
      } else if (market?.runners && typeof market.runners === "object") {
        runners = Object.keys(market.runners).map((selId) => ({
          selectionId: selId,
          status: isSuspended ? "SUSPEND" : "ONLINE",
          price: {
            back: [{ price: 1.95, size: 0 }],
            lay: [{ price: 0, size: 0 }],
          },
        }));
      }

      return {
        ...market,
        ...matchT1,
        marketId: market.marketId || matchT1?.marketId,
        marketName: market.marketName || matchT1?.marketName,
        min: market.min || matchT1?.min || 100,
        max: market.max || matchT1?.max || 100000,
        runnersName: market.runnersName || matchT1?.runnersName || {},
        runners,
      };
    });
  }, [diamondData, data, isSuspended]);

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
    <div className="w-full">
      {/* ================= FIXED IFRAME ================= */}
      <FixedCasinoVideo wrapperRef={iframeWrapperRef}>
        <CT990021CasinoIframe
          gameId={gameId}
          data={data}
          setSelfSuspend={(bool) => setSelfSuspend(bool)}
          iframeUrl={iframeUrl}
        />
      </FixedCasinoVideo>

      {/* ================= MARKETS & RESULTS ================= */}
      <div style={{ paddingTop: `${iframeHeight + 2}px` }}>
        {marketArr.length > 0 && (
          <FullMarketCard990021
            marketArr={marketArr}
            eventId={diamondData?.eventId || gameId}
            eventNames="1 Day Dragon Tiger"
            isSuspended={isSuspended}
            roundId={roundId}
          />
        )}

        {/* ================= RECENT RESULTS ================= */}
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
              {recentResults.map((item, index) => {
                const rawWinner = String(
                  item?.winner || item?.result || item?.win || item?.res || ""
                ).trim().toUpperCase();

                let badgeText = "Tie";
                let badgeBg = "bg-yellow-300";

                if (
                  rawWinner === "DRAGON" ||
                  rawWinner === "D" ||
                  rawWinner === "1" ||
                  rawWinner.startsWith("DRAGON")
                ) {
                  badgeText = "D";
                  badgeBg = "bg-[#72bbef]";
                } else if (
                  rawWinner === "TIGER" ||
                  rawWinner === "2" ||
                  (rawWinner.startsWith("T") && !rawWinner.startsWith("TIE"))
                ) {
                  badgeText = "T";
                  badgeBg = "bg-[#f9a9ba]";
                } else {
                  // Tie / Pair / 3
                  badgeText = "Tie";
                  badgeBg = "bg-yellow-300";
                }

                return (
                  <button
                    key={index}
                    onClick={() => {
                      setSelectedResult(item);
                      setShowDt20(true);
                    }}
                    className={`w-[32px] h-[28px] min-w-[32px] rounded-full text-black font-bold text-[13px] flex items-center justify-center cursor-pointer transition-transform hover:scale-105 shrink-0 select-none ${badgeBg}`}
                  >
                    {badgeText}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <CT990021Result
        isOpen={showDt20}
        onClose={() => setShowDt20(false)}
        result={selectedResult}
        gameId={gameId}
        gameName="1 DAY DRAGON TIGER"
      />
    </div>
  );
}

export default CT990021;