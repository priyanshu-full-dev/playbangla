/* eslint-disable react/prop-types */
import { useEffect, useMemo, useRef, useState } from "react";
import CT990027Tv from "../CasinoIframe/CT990027Tv";
import FullMarketCard990027 from "../FullMarketCards/FullMarketCard990027";
import CT990027Result from "../Result/CT990027Result";
import FixedCasinoVideo from "../FixedCasinoVideo";

function CT990027({ gameId = "99.0027", data, socketDis, result, iframeUrl }) {
  const [selectedResult, setSelectedResult] = useState(null);
  const [showResultModal, setShowResultModal] = useState(false);
  const [selfSuspend, setSelfSuspend] = useState(false);
  const [selectedPlayer, setSelectedPlayer] = useState(1);

  const iframeWrapperRef = useRef(null);
  const [iframeHeight, setIframeHeight] = useState(
    typeof window !== "undefined"
      ? Math.min(410, Math.round((window.innerWidth * 9) / 16) + 92)
      : 310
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
            back: r.back || [
              {
                price: r.odds || r.b1 || 1.98,
                size: r.value || r.bs1 || 1000000,
              },
            ],
            lay: r.lay || [{ price: r.l1 || 0, size: r.ls1 || 0 }],
          },
        }));
      } else if (Array.isArray(market?.runners)) {
        runners = market.runners.map((r) => ({
          ...r,
          selectionId: r.selectionId || r.sid,
          status: r.status || (isSuspended ? "SUSPEND" : "ONLINE"),
          price: r.price || {
            back: [
              {
                price: r.odds || r.b1 || 1.98,
                size: r.value || r.bs1 || 1000000,
              },
            ],
            lay: [{ price: 0, size: 0 }],
          },
        }));
      } else if (market?.runners && typeof market.runners === "object") {
        runners = Object.keys(market.runners).map((selId) => ({
          selectionId: selId,
          status: isSuspended ? "SUSPEND" : "ONLINE",
          price: {
            back: [{ price: 1.98, size: 1000000 }],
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

  const t2Runners = useMemo(() => {
    if (Array.isArray(diamondData?.t2)) return diamondData.t2;
    if (Array.isArray(data?.t2)) return data.t2;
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
    <div className="w-full bg-[#efefef]">
      {/* Fixed TV + Player Cards + 1..6 Selector Bar */}
      <FixedCasinoVideo wrapperRef={iframeWrapperRef}>
        <CT990027Tv
          gameId={gameId}
          data={data}
          setSelfSuspend={(bool) => setSelfSuspend(bool)}
          iframeUrl={iframeUrl}
          selectedPlayer={selectedPlayer}
          onSelectPlayer={setSelectedPlayer}
        />
      </FixedCasinoVideo>

      {/* Scrollable Markets & Recent Results */}
      <div style={{ paddingTop: `${iframeHeight + 2}px` }}>
        <FullMarketCard990027
          marketArr={marketArr}
          t2={t2Runners}
          eventId={diamondData?.eventId || gameId}
          eventNames="CASINO WAR"
          isSuspended={
            isSuspended || (marketArr.length === 0 && t2Runners.length === 0)
          }
          roundId={roundId}
          selectedPlayer={selectedPlayer}
        />

        {/* Recent Results */}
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

      <CT990027Result
        isOpen={showResultModal}
        onClose={() => setShowResultModal(false)}
        result={selectedResult}
        gameId={gameId}
        gameName="CASINO WAR"
      />
    </div>
  );
}

export default CT990027;
