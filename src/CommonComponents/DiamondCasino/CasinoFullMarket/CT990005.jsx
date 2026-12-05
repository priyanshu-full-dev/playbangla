import React, { useEffect, useRef, useState, useMemo } from "react";
import CT990005CasinoIframe from "../CasinoIframe/CT990005";
import FullMarketCard990005 from "../FullMarketCards/FullMarketCard990005";
import PlaceBet from "../../AuraPlaceBet";
import AAAMatchResult from "../Result/AAA";
import FixedCasinoVideo from "../FixedCasinoVideo";

const CT990005 = ({ gameId = "99.0005", data, socketDis, result, iframeUrl }) => {
  const [selfSuspend, setSelfSuspend] = useState(false);

  const [showTeen20, setShowTeen20] = useState(false);
  const [selectedResult, setSelectedResult] = useState(null);

  const iframeWrapperRef = useRef(null);
  const [iframeHeight, setIframeHeight] = useState(
    typeof window !== "undefined"
      ? Math.min(320, Math.round((window.innerWidth * 9) / 16))
      : 220,
  );

  const [tenXActiveOption, setTenXActiveOption] = useState(null);
  const [tenXActiveBet, setTenXActiveBet] = useState(null);

  const tenXSharedState = {
    activeOption: tenXActiveOption,
    setActiveOption: setTenXActiveOption,
    activeBet: tenXActiveBet,
    setActiveBet: setTenXActiveBet,
  };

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

  const rawMarketArr = useMemo(() => {
    return Array.isArray(diamondData?.marketArr)
      ? diamondData.marketArr
      : Array.isArray(data?.marketArr)
        ? data.marketArr
        : [];
  }, [diamondData, data]);

  const t1Markets = useMemo(() => {
    return Array.isArray(diamondData?.t1)
      ? diamondData.t1
      : Array.isArray(data?.t1)
        ? data.t1
        : [];
  }, [diamondData, data]);

  const mergedMarketArr = useMemo(() => {
    if (rawMarketArr.length === 0 && t1Markets.length > 0) {
      return t1Markets;
    }

    return rawMarketArr.map((market, idx) => {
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
  }, [rawMarketArr, t1Markets, isSuspended]);

  const winnerMarket =
    mergedMarketArr.find((m) => m.marketName === "WINNER") || mergedMarketArr[0];

  const cardMarket = mergedMarketArr.find((m) => m.marketName === "CARD");

  const tenXThingMarkets = mergedMarketArr.filter((m) =>
    ["ODD/EVEN", "COLOR", "UNDER/OVER"].includes(m.marketName)
  );

  /*
   * Convert socket runner structure into
   * FullMarketCard990005 option structure.
   */
  const mapRunner = (runner, market) => ({
    label:
      market?.runnersName?.[runner?.selectionId] ||
      runner?.runnerName ||
      runner?.name ||
      runner?.selectionId ||
      "",

    back: {
      odds:
        runner?.price?.back?.[0]?.price ??
        runner?.back?.[0]?.odds ??
        runner?.odds ??
        runner?.b1 ??
        0,
      value:
        runner?.price?.back?.[0]?.size ??
        runner?.back?.[0]?.value ??
        runner?.value ??
        runner?.bs1 ??
        0,
    },

    lay: {
      odds:
        runner?.price?.lay?.[0]?.price ??
        runner?.lay?.[0]?.odds ??
        runner?.l1 ??
        0,
      value:
        runner?.price?.lay?.[0]?.size ??
        runner?.lay?.[0]?.value ??
        runner?.ls1 ??
        0,
    },

    selectionId: runner?.selectionId,
    marketId: market?.marketId,
    mid: roundId,
    gstatus: runner?.status,
    gameId: gameId,
  });

  /*
   * WINNER OPTIONS
   */
  const winnerOptions = Array.isArray(winnerMarket?.runners)
    ? winnerMarket.runners.map((runner) => mapRunner(runner, winnerMarket))
    : [];

  const cardOptions = Array.isArray(cardMarket?.runners)
    ? cardMarket.runners.map((runner, index) => ({
      ...mapRunner(runner, cardMarket),
      cardImageIndex: index + 1,
    }))
    : [];

  useEffect(() => {
    if (isSuspended) {
      setTenXActiveOption(null);
      setTenXActiveBet(null);
    }
  }, [isSuspended]);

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
      {/* ================= IFRAME ================= */}

      <FixedCasinoVideo wrapperRef={iframeWrapperRef}>
        <CT990005CasinoIframe
          gameId={gameId}
          data={data}
          setSelfSuspend={(bool) => setSelfSuspend(bool)}
          iframeUrl={iframeUrl}
        />
      </FixedCasinoVideo>

      {/* ================= MARKETS ================= */}

      <div style={{ paddingTop: `${iframeHeight + 2}px` }}>
        {/* ================= WINNER ================= */}

        <FullMarketCard990005
          title="WINNER"
          options={winnerOptions}
          min={winnerMarket?.min || 100}
          max={winnerMarket?.max || 500000}
          eventId={gameId}
          eventNames="AMAR AKBAR ANTHONY"
          isSuspended={isSuspended}
          suspendRunner={true}
          roundId={roundId}
        />

        {/* ================= 10XTHING ================= */}

        <div className="flex w-full mt-[7px] gap-[1px]">
          {tenXThingMarkets.map((market) => {
            const options = Array.isArray(market?.runners)
              ? market.runners.map((runner) => mapRunner(runner, market))
              : [];

            return (
              <div key={market.marketId} className="w-1/3 min-w-0">
                <FullMarketCard990005
                  title={market.marketName}
                  options={options}
                  min={market?.min || 100}
                  max={market?.max || 100000}
                  eventId={gameId}
                  eventNames="AMAR AKBAR ANTHONY"
                  isSuspended={isSuspended}
                  suspendRunner={true}
                  roundId={roundId}
                  compact10XThing={true}
                  sharedState={tenXSharedState}
                  hidePlaceBetPanel={true}
                />
              </div>
            );
          })}
        </div>

        {tenXActiveOption && (
          <div className="w-full relative z-30">
            <PlaceBet
              sportName="Casino"
              sportId={1000}
              competitionId={tenXActiveOption.marketId}
              marketId={tenXActiveOption.marketId}
              market={tenXActiveOption.marketTitle}
              markettype="Casino"
              selectionId={tenXActiveOption.selectionId}
              selection={tenXActiveOption.label}
              selectedOdds={
                tenXActiveOption.betType === "Back"
                  ? tenXActiveOption.back.odds
                  : tenXActiveOption.lay.odds
              }
              betBoxBgColor={
                tenXActiveOption.betType === "Back" ? "#72bbef" : "#f9c9d4"
              }
              betType={tenXActiveOption.betType}
              setActiveBet={setTenXActiveBet}
              setActiveOption={setTenXActiveOption}
              eventNames={tenXActiveOption.parentEventNames}
              eventId={gameId}
              runners={tenXActiveOption.parentRunners}
              mid={tenXActiveOption.mid}
              min={tenXActiveOption.parentMin}
              max={tenXActiveOption.parentMax}
              disableOdds={true}
            />
          </div>
        )}

        {/* ================= CARD ================= */}

        {cardMarket && (
          <div className="mt-[10px]">
            <FullMarketCard990005
              title="CARD"
              options={cardOptions}
              min={cardMarket?.min || 100}
              max={cardMarket?.max || 20000}
              eventId={gameId}
              eventNames="AMAR AKBAR ANTHONY"
              isSuspended={isSuspended}
              suspendRunner={true}
              roundId={roundId}
              cardMarket={true}
            />
          </div>
        )}
      </div>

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
              const winner = String(
                item?.winner || item?.result || item?.win || item?.res || ""
              )
                .trim()
                .toUpperCase();

              let badgeText = winner?.[0] || "?";
              let badgeBg = "bg-gray-400";

              if (winner === "AMAR" || winner === "A" || winner === "1") {
                badgeText = "A";
                badgeBg = "bg-[#72bbef]";
              } else if (winner === "AKBAR" || winner === "B" || winner === "2") {
                badgeText = "B";
                badgeBg = "bg-[#f9a9ba]";
              } else if (winner === "ANTHONY" || winner === "C" || winner === "3") {
                badgeText = "C";
                badgeBg = "bg-[#ffff32]";
              }

              return (
                <button
                  key={index}
                  onClick={() => {
                    setSelectedResult(item);
                    setShowTeen20(true);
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

      {showTeen20 && (
        <AAAMatchResult
          isOpen={showTeen20}
          onClose={() => setShowTeen20(false)}
          result={selectedResult}
          gameId={gameId}
        />
      )}
    </div>
  );
};

export default CT990005;
