import React, { useEffect, useMemo, useRef, useState } from "react";
import CT990022CasinoIframe from "../CasinoIframe/CT990022Tv";
import FullMarketCard990022 from "../FullMarketCards/FullMarketCard990022";
import CT990022Result from "../Result/CT990022Result";
import FixedCasinoVideo from "../FixedCasinoVideo";

const CT990022 = ({ gameId, data, socketDis, result, iframeUrl }) => {
  const [selfSuspend, setSelfSuspend] = useState(false);

  const [selectedResult, setSelectedResult] = useState(null);
  const [showResult, setShowResult] = useState(false);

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
     SOCKET MARKETS
  ========================================================= */

  const markets = Array.isArray(data?.marketArr) ? data.marketArr : [];

  const roundId = data?.roundId;

  /* =========================================================
     MAP SOCKET RUNNER
  ========================================================= */

  const mapRunner = (runner, market) => {
    const selectionId = runner?.selectionId;

    const runnerName =
      market?.runnersName?.[selectionId] ||
      runner?.name ||
      String(selectionId || "");

    const backPrice = runner?.price?.back?.[0];
    const layPrice = runner?.price?.lay?.[0];

    return {
      label: runnerName,

      back: {
        odds: backPrice?.price ?? 0,
        value: backPrice?.size ?? 0,
      },

      lay: {
        odds: layPrice?.price ?? 0,
        value: layPrice?.size ?? 0,
      },

      selectionId,

      marketId: market?.marketId,

      mid: roundId,

      gstatus: runner?.status,

      status: runner?.status,

      gameId,

      marketName: market?.marketName,

      marketIndex: market?.index,
    };
  };

  /* =========================================================
     GLOBAL SUSPEND
  ========================================================= */

  const isSuspended =
    data?.status === "SUSPEND" || data?.status === "SUSPENDED" || selfSuspend;

  const recentResults = useMemo(() => {
    const rawList =
      (Array.isArray(result) && result) ||
      (Array.isArray(result?.data) && result.data) ||
      (Array.isArray(result?.results) && result.results) ||
      (Array.isArray(data?.results) && data.results) ||
      (Array.isArray(data?.data?.results) && data.data.results) ||
      (Array.isArray(data?.result) && data.result) ||
      [];

    return rawList.slice(-10).reverse();
  }, [result, data]);

  const extractPlayerNumber = (item) => {
    if (!item) return "?";

    // 1. Primary check: Market named "WINNER" in item.results
    const markets =
      (Array.isArray(item?.results) && item.results) ||
      (Array.isArray(item?.resultsArr) && item.resultsArr) ||
      (Array.isArray(item?.data?.resultsArr) && item.data.resultsArr) ||
      (Array.isArray(item?.marketArr) && item.marketArr) ||
      [];

    const winnerMarket = markets.find(
      (m) =>
        String(m?.marketName || m?.name || "").trim().toUpperCase() === "WINNER",
    );

    if (winnerMarket) {
      const runnersName =
        winnerMarket?.runnersName && typeof winnerMarket.runnersName === "object"
          ? winnerMarket.runnersName
          : {};

      const runners = Array.isArray(winnerMarket?.runners)
        ? winnerMarket.runners
        : typeof winnerMarket?.runners === "object"
          ? Object.values(winnerMarket.runners)
          : [];

      const winRunner = runners.find(
        (r) =>
          String(r?.result || r?.statusResult || "").toUpperCase() ===
            "WINNER" ||
          r?.win === true ||
          r?.result === "1" ||
          r?.result === 1,
      );

      if (winRunner) {
        const selectionId = String(winRunner?.selectionId ?? "");
        const runnerName = String(
          runnersName[selectionId] ||
            winRunner?.name ||
            winRunner?.runnerName ||
            "",
        );
        const match = runnerName.match(/(8|9|10|11)/);
        if (match) return match[1];

        if (selectionId.endsWith("11")) return "11";
        if (selectionId.endsWith("10")) return "10";
        if (selectionId.endsWith("9")) return "9";
        if (selectionId.endsWith("8")) return "8";
      }
    }

    // 2. Direct winner text if it explicitly contains 8, 9, 10, 11 (e.g. "Player 11")
    const rawVal =
      item?.winnerName ||
      item?.winningPlayer ||
      item?.win ||
      item?.result ||
      item?.res ||
      item?.desc ||
      item?.winner;

    const str = String(rawVal ?? "").trim().toUpperCase();
    if (str && str !== "P") {
      const match = str.match(/(8|9|10|11)/);
      if (match) return match[1];
    }

    // 3. Fallback: Check all markets for any runner containing "Player 8/9/10/11" with WINNER
    for (const m of markets) {
      const runnersName = m?.runnersName || {};
      const runners = Array.isArray(m?.runners) ? m.runners : [];
      for (const r of runners) {
        if (String(r?.result || "").toUpperCase() === "WINNER") {
          const rName = String(
            runnersName[String(r.selectionId)] || r.name || "",
          );
          if (/Player\s*11/i.test(rName)) return "11";
          if (/Player\s*10/i.test(rName)) return "10";
          if (/Player\s*9/i.test(rName)) return "9";
          if (/Player\s*8/i.test(rName)) return "8";
        }
      }
    }

    return "?";
  };

  return (
    <div className="w-full">
      {/* =====================================================
          CASINO TV
      ===================================================== */}

      <FixedCasinoVideo wrapperRef={iframeWrapperRef}>
        <CT990022CasinoIframe
          gameId={gameId}
          data={data}
          setSelfSuspend={setSelfSuspend}
          iframeUrl={iframeUrl}
        />
      </FixedCasinoVideo>

      {/* =====================================================
          MARKETS
      ===================================================== */}

      <div
        style={{
          paddingTop: `${iframeHeight + 2}px`,
        }}
      >
        {markets.map((market, marketIndex) => {
          const marketRunners = Array.isArray(market?.runners)
            ? market.runners
            : [];

          const options = marketRunners.map((runner) =>
            mapRunner(runner, market),
          );

          const marketStatusSuspended =
            market?.status === "SUSPEND" || market?.status === "SUSPENDED";

          const allRunnersSuspended =
            marketRunners.length > 0 &&
            marketRunners.every(
              (runner) =>
                runner?.status === "SUSPEND" || runner?.status === "SUSPENDED",
            );

          const marketSuspended =
            isSuspended || marketStatusSuspended || allRunnersSuspended;

          return (
            <div
              key={market?.marketId || `${market?.marketName}-${marketIndex}`}
              className={marketIndex !== 0 ? "mt-1" : ""}
            >
              <FullMarketCard990022
                title={market?.marketName || ""}
                options={options}
                min={market?.min ?? 100}
                max={market?.max ?? 500000}
                eventId={gameId}
                eventNames="32 Cards"
                isSuspended={marketSuspended}
                suspendRunner={true}
                roundId={roundId}
                marketId={market?.marketId}
                marketIndex={market?.index}
                marketName={market?.marketName}
              />
            </div>
          );
        })}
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
            className="flex items-center gap-[10px] overflow-x-auto overflow-y-hidden grow min-w-0 [&::-webkit-scrollbar]:hidden"
            style={{
              scrollbarWidth: "none",
              msOverflowStyle: "none",
            }}
          >
            {recentResults.map((item, index) => {
              const winner = extractPlayerNumber(item);

              return (
                <button
                  key={item?.roundId || item?.mid || index}
                  type="button"
                  onClick={() => {
                    setSelectedResult(item);
                    setShowResult(true);
                  }}
                  className="bg-[#ffff33] w-[30px] h-[28px] min-w-[28px] rounded-full text-black font-bold text-[12px] flex items-center justify-center shrink-0 active:scale-95 transition-transform shadow-sm cursor-pointer"
                >
                  {winner}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* =====================================================
          RESULT POPUP
      ===================================================== */}

      <CT990022Result
        isOpen={showResult}
        onClose={() => {
          setShowResult(false);
          setSelectedResult(null);
        }}
        result={selectedResult}
        gameId={gameId}
        gameName="32 Cards"
      />
    </div>
  );
};

export default CT990022;
