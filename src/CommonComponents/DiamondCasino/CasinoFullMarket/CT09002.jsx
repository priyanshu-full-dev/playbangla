import React, { useEffect, useRef, useState, useMemo } from "react";
import FullMarketCard09002 from "../FullMarketCards/FullMarketCard09002";
import CT09002CasinoIframe from "../CasinoIframe/CT09002";

const CT09002 = ({ gameId = "88.0020", data, socketDis, result = [] }) => {
  const [selectedResult, setSelectedResult] = useState(null);
  const [roundId, setRoundId] = useState(null);
  const [selfSuspend, setSelfSuspend] = useState(false);

  const iframeWrapperRef = useRef(null);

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

  useEffect(() => {
    const newRoundId =
      diamondData?.roundId ||
      diamondData?.mid ||
      data?.roundId ||
      data?.mid;

    if (newRoundId !== undefined && newRoundId !== null) {
      setRoundId(newRoundId);
    }
  }, [diamondData, data]);

  const isSuspended = useMemo(() => {
    if (selfSuspend) return true;
    if (socketDis) return true;

    const rawStatus = (diamondData?.status || data?.status || "").toUpperCase();
    if (rawStatus === "SUSPEND" || rawStatus === "SUSPENDED" || rawStatus === "CLOSED") {
      return true;
    }

    const sec = Number(
      diamondData?.leftSec ??
      diamondData?.seconds ??
      data?.leftSec ??
      data?.seconds ??
      -1
    );

    // 45s socket cycle: betting locks when leftSec <= 25
    if (sec >= 0 && sec <= 25) {
      return true;
    }

    return false;
  }, [diamondData, data, selfSuspend, socketDis]);

  const marketArr = useMemo(() => {
    return (
      diamondData?.marketArr ||
      diamondData?.data?.marketArr ||
      data?.marketArr ||
      []
    );
  }, [diamondData, data]);

  const options = useMemo(() => {
    const winnerMarket =
      marketArr.find(
        (m) =>
          String(m.marketName || "").toUpperCase() === "WINNER" ||
          String(m.marketName || "").toUpperCase() === "DREAM CATCHER"
      ) || marketArr[0];

    const currentMarketId = winnerMarket?.marketId || "8202508204030";
    const currentMin = winnerMarket?.min || 100;
    const currentMax = winnerMarket?.max || 100000;

    if (winnerMarket && Array.isArray(winnerMarket.runners) && winnerMarket.runners.length > 0) {
      return winnerMarket.runners.map((r, i) => {
        const rawOdds = r.back?.[0]?.odds ?? r.odds ?? 1.95;
        const odds = parseFloat(rawOdds);
        return {
          label: r.nat || r.runnerName || r.name || String(i + 1),
          selectionId: r.sid || r.selectionId || String(i + 1),
          marketId: currentMarketId,
          marketName: winnerMarket.marketName || "WINNER",
          min: currentMin,
          max: currentMax,
          mid: roundId,
          gameId,
          back: {
            odds: isNaN(odds) ? 1.95 : odds,
            value: 0,
          },
          lay: {
            odds: 0,
            value: 0,
          },
          status: r.gstatus || winnerMarket.gstatus || "ONLINE",
        };
      });
    }

    // Default 6 Dream Catcher runners
    const defaultCards = [
      { label: "1", odds: 2.0 },
      { label: "2", odds: 3.0 },
      { label: "5", odds: 6.0 },
      { label: "10", odds: 11.0 },
      { label: "20", odds: 21.0 },
      { label: "40", odds: 41.0 },
    ];

    return defaultCards.map((c) => ({
      label: c.label,
      selectionId: c.label,
      marketId: currentMarketId,
      marketName: winnerMarket?.marketName || "WINNER",
      min: currentMin,
      max: currentMax,
      mid: roundId,
      gameId,
      back: {
        odds: c.odds,
        value: 0,
      },
      lay: {
        odds: 0,
        value: 0,
      },
      status: "ONLINE",
    }));
  }, [marketArr, roundId, gameId]);

  const gameResult = useMemo(() => {
    const res =
      diamondData?.gameResult ??
      diamondData?.win ??
      diamondData?.result ??
      data?.badgeresult ??
      data?.win ??
      null;

    if (res !== null && res !== undefined && String(res).trim() !== "") {
      return String(res).trim();
    }
    return null;
  }, [diamondData, data]);

  return (
    <div className="dreamcatcher-page w-full min-h-[calc(100vh-106px)] bg-[#000000] text-white select-none flex flex-col">
      {/* ================= IFRAME / WHEEL SECTION ================= */}
      <div ref={iframeWrapperRef} className="w-full bg-black relative z-20">
        <CT09002CasinoIframe
          gameId={gameId}
          data={data}
          setSelfSuspend={setSelfSuspend}
          result={result}
        />
      </div>

      {/* ================= BETTING & CHIPS & RECENT RESULTS ================= */}
      <div className="w-full bg-black flex-1 flex flex-col pb-8">
        <FullMarketCard09002
          title="DREAM CATCHER"
          options={options}
          min={100}
          max={100000}
          eventId={gameId}
          eventNames="DREAM CATCHER"
          isSuspended={isSuspended}
          roundId={roundId}
          gameResult={gameResult}
          result={result}
          onSelectResult={(item) => setSelectedResult(item)}
        />
      </div>
    </div>
  );
};

export default CT09002;