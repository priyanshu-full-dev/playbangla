import React, { useEffect, useMemo, useRef, useState } from "react";
import CT09001CasinoIframe from "../CasinoIframe/CT09001";
import FullMarketCard09001 from "../FullMarketCards/FullMarketCard09001";

const CT09001 = ({ gameId = "88.0019", data, socketDis, result }) => {
  const [selfSuspend, setSelfSuspend] = useState(false);
  const [selectedResult, setSelectedResult] = useState(null);

  const iframeWrapperRef = useRef(null);
  const [iframeHeight, setIframeHeight] = useState(0);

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

  // Extract diamondCasinoOdds or fallback data payload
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

  const roundId = useMemo(() => {
    return String(
      diamondData?.roundId ||
      data?.roundId ||
      data?.diamondCasinoOdds?.roundId ||
      ""
    );
  }, [diamondData, data]);

  const isSuspended = useMemo(() => {
    const st = String(
      diamondData?.status ||
      data?.status ||
      data?.diamondCasinoOdds?.status ||
      ""
    ).toUpperCase();

    const isSettlement = Number(
      diamondData?.isSettlement ?? data?.isSettlement ?? 0
    );

    const sec = Number(
      diamondData?.leftSec ??
      diamondData?.left_sec ??
      diamondData?.seconds ??
      data?.leftSec ??
      data?.left_sec ??
      data?.seconds ??
      -1
    );

    return (
      st === "SUSPEND" ||
      st === "SUSPENDED" ||
      isSettlement !== 0 ||
      (sec >= 0 && sec <= 25) ||
      selfSuspend
    );
  }, [diamondData, data, selfSuspend]);

  const marketArr = useMemo(() => {
    return (
      diamondData?.marketArr ||
      data?.marketArr ||
      data?.diamondCasinoOdds?.marketArr ||
      []
    );
  }, [diamondData, data]);

  // Map all runners across WINNER, ODD/EVEN, COLOR markets
  const options = useMemo(() => {
    const resultOptions = [];

    const winnerMarket = marketArr.find(
      (m) => String(m.marketName).toUpperCase() === "WINNER"
    );
    const oddEvenMarket = marketArr.find(
      (m) =>
        String(m.marketName).toUpperCase() === "ODD/EVEN" ||
        String(m.marketName).toUpperCase() === "ODD_EVEN"
    );
    const colorMarket = marketArr.find(
      (m) => String(m.marketName).toUpperCase() === "COLOR"
    );

    // 1. Process 0 to 9 numbers from WINNER market
    const defaultNumbers = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];
    defaultNumbers.forEach((numStr) => {
      const runner = winnerMarket?.runners?.find(
        (r) =>
          String(r?.selectionId) === numStr ||
          String(winnerMarket?.runnersName?.[r?.selectionId]) === numStr
      );

      resultOptions.push({
        label: numStr,
        selectionId: runner?.selectionId || numStr,
        marketId: winnerMarket?.marketId || "WINNER",
        marketName: "WINNER",
        mid: roundId,
        gameId,
        min: winnerMarket?.min || 100,
        max: winnerMarket?.max || 100000,
        back: {
          odds: runner?.price?.back?.[0]?.price ?? 9.5,
          value: runner?.price?.back?.[0]?.size ?? 0,
        },
        lay: {
          odds: runner?.price?.lay?.[0]?.price ?? 0,
          value: runner?.price?.lay?.[0]?.size ?? 0,
        },
        status: runner?.status || "ONLINE",
      });
    });

    // 2. Process EVEN & ODD from ODD/EVEN market
    const evenRunner = oddEvenMarket?.runners?.find((r) => {
      const name = String(
        r?.name || oddEvenMarket?.runnersName?.[r?.selectionId] || ""
      ).toUpperCase();
      return name === "EVEN" || String(r?.selectionId).includes("EVEN");
    }) || oddEvenMarket?.runners?.[0];

    const oddRunner = oddEvenMarket?.runners?.find((r) => {
      const name = String(
        r?.name || oddEvenMarket?.runnersName?.[r?.selectionId] || ""
      ).toUpperCase();
      return name === "ODD" || String(r?.selectionId).includes("ODD");
    }) || oddEvenMarket?.runners?.[1];

    resultOptions.push({
      label: "EVEN",
      selectionId: evenRunner?.selectionId || "EVEN",
      marketId: oddEvenMarket?.marketId || "ODD_EVEN",
      marketName: "ODD/EVEN",
      mid: roundId,
      gameId,
      min: oddEvenMarket?.min || 100,
      max: oddEvenMarket?.max || 100000,
      back: {
        odds: evenRunner?.price?.back?.[0]?.price ?? 1.95,
        value: evenRunner?.price?.back?.[0]?.size ?? 0,
      },
      lay: { odds: 0, value: 0 },
      status: evenRunner?.status || "ONLINE",
    });

    // 3. Process RED & BLACK from COLOR market
    const redRunner = colorMarket?.runners?.find((r) => {
      const name = String(
        r?.name || colorMarket?.runnersName?.[r?.selectionId] || ""
      ).toUpperCase();
      return name === "RED" || String(r?.selectionId).includes("RED");
    }) || colorMarket?.runners?.[0];

    const blackRunner = colorMarket?.runners?.find((r) => {
      const name = String(
        r?.name || colorMarket?.runnersName?.[r?.selectionId] || ""
      ).toUpperCase();
      return name === "BLACK" || String(r?.selectionId).includes("BLACK");
    }) || colorMarket?.runners?.[1];

    resultOptions.push({
      label: "RED",
      selectionId: redRunner?.selectionId || "RED",
      marketId: colorMarket?.marketId || "COLOR",
      marketName: "COLOR",
      mid: roundId,
      gameId,
      min: colorMarket?.min || 100,
      max: colorMarket?.max || 100000,
      back: {
        odds: redRunner?.price?.back?.[0]?.price ?? 1.95,
        value: redRunner?.price?.back?.[0]?.size ?? 0,
      },
      lay: { odds: 0, value: 0 },
      status: redRunner?.status || "ONLINE",
    });

    resultOptions.push({
      label: "BLACK",
      selectionId: blackRunner?.selectionId || "BLACK",
      marketId: colorMarket?.marketId || "COLOR",
      marketName: "COLOR",
      mid: roundId,
      gameId,
      min: colorMarket?.min || 100,
      max: colorMarket?.max || 100000,
      back: {
        odds: blackRunner?.price?.back?.[0]?.price ?? 1.95,
        value: blackRunner?.price?.back?.[0]?.size ?? 0,
      },
      lay: { odds: 0, value: 0 },
      status: blackRunner?.status || "ONLINE",
    });

    resultOptions.push({
      label: "ODD",
      selectionId: oddRunner?.selectionId || "ODD",
      marketId: oddEvenMarket?.marketId || "ODD_EVEN",
      marketName: "ODD/EVEN",
      mid: roundId,
      gameId,
      min: oddEvenMarket?.min || 100,
      max: oddEvenMarket?.max || 100000,
      back: {
        odds: oddRunner?.price?.back?.[0]?.price ?? 1.95,
        value: oddRunner?.price?.back?.[0]?.size ?? 0,
      },
      lay: { odds: 0, value: 0 },
      status: oddRunner?.status || "ONLINE",
    });

    return resultOptions;
  }, [marketArr, roundId, gameId]);

  const gameResult = useMemo(() => {
    const directWinner =
      diamondData?.winner ??
      diamondData?.win ??
      diamondData?.gameResult ??
      data?.winner ??
      data?.win ??
      data?.badgeresult;

    if (
      directWinner !== null &&
      directWinner !== undefined &&
      typeof directWinner !== "object" &&
      String(directWinner).trim() !== "" &&
      !String(directWinner).includes("[object")
    ) {
      return String(directWinner).trim();
    }

    // 2. Check marketArr from socket for WINNER market runner
    const markets = diamondData?.marketArr || data?.marketArr || [];
    if (Array.isArray(markets) && markets.length > 0) {
      const winnerMarket = markets.find(
        (m) => String(m?.marketName || m?.market).toUpperCase() === "WINNER"
      );
      if (Array.isArray(winnerMarket?.runners)) {
        const winRunner = winnerMarket.runners.find(
          (r) => String(r?.result || r?.status).toUpperCase() === "WINNER"
        );
        if (winRunner && winRunner.selectionId !== undefined) {
          return String(winRunner.selectionId).trim();
        }
      }
    }

    // 3. Result or resultsArr array from socket payload
    const list =
      diamondData?.result ||
      diamondData?.resultsArr ||
      diamondData?.data?.result ||
      diamondData?.data?.resultsArr ||
      data?.result ||
      data?.resultsArr ||
      data?.diamondCasinoOdds?.result ||
      data?.diamondCasinoOdds?.resultsArr ||
      data?.data?.result ||
      data?.data?.resultsArr;

    if (Array.isArray(list) && list.length > 0) {
      const matchingRound = roundId && roundId !== "----"
        ? list.find((r) => String(r?.roundId || r?.mid).trim() === String(roundId).trim())
        : null;
      const targetObj = matchingRound || (isSuspended ? list[0] : null);
      if (targetObj) {
        const rw = targetObj?.winner ?? targetObj?.gameResult ?? targetObj?.win;
        if (
          rw !== null &&
          rw !== undefined &&
          typeof rw !== "object" &&
          String(rw).trim() !== "" &&
          !String(rw).includes("[object")
        ) {
          return String(rw).trim();
        }

        const subResults = targetObj?.results;
        if (Array.isArray(subResults)) {
          const subWinnerMarket = subResults.find(
            (m) => String(m?.marketName || m?.market).toUpperCase() === "WINNER"
          );
          if (Array.isArray(subWinnerMarket?.runners)) {
            const winRunner = subWinnerMarket.runners.find(
              (r) => String(r?.result || r?.status).toUpperCase() === "WINNER"
            );
            if (winRunner && winRunner.selectionId !== undefined) {
              return String(winRunner.selectionId).trim();
            }
          }
        }
      }
    }

    // 4. Fallback: recent results list matching this roundId or first item
    const activeResults = Array.isArray(result) && result.length > 0 ? result : [];
    if (activeResults.length > 0) {
      const matching = roundId && roundId !== "----"
        ? activeResults.find((r) => String(r?.roundId || r?.mid).trim() === String(roundId).trim())
        : null;
      const target = matching || (isSuspended ? activeResults[0] : null);
      if (target) {
        const w = target?.winner ?? target?.gameResult ?? target?.result ?? target?.win;
        if (
          w !== null &&
          w !== undefined &&
          typeof w !== "object" &&
          String(w).trim() !== "" &&
          !String(w).includes("[object")
        ) {
          return String(w).trim();
        }
      }
    }

    return null;
  }, [diamondData, data, result, roundId, isSuspended]);

  return (
    <div className="lucky09-page w-full min-h-[calc(100vh-112px)] pb-2 bg-[#000000] text-white select-none flex flex-col">
      {/* ================= IFRAME / WHEEL SECTION ================= */}
      <div ref={iframeWrapperRef} className="w-full bg-black relative z-20">
        <CT09001CasinoIframe
          gameId={gameId}
          data={data}
          result={result}
          setSelfSuspend={setSelfSuspend}
        />
      </div>

      {/* ================= BETTING & CHIPS & RECENT RESULTS ================= */}
      <div className="w-full bg-black flex-1 flex flex-col pb-2">
        <FullMarketCard09001
          title="LUCKY 0 TO 9"
          options={options}
          min={100}
          max={100000}
          eventId={gameId}
          eventNames="LUCKY 0 TO 9"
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

export default CT09001;
