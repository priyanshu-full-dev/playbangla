import React, { useState, useCallback, useEffect, useMemo } from "react";
import { FaLock } from "react-icons/fa"; // React icon for lock
import { useDispatch, useSelector } from "react-redux";

// Make sure to adjust these paths according to your actual folder structure
import PlaceBet from "../../AuraPlaceBet";
import { handleOpenPlaceBet } from "../../../redux/slices/placeBetSlice";

const FullMarketCard990041 = ({ data, eventId = "99.0041", eventNames = "DRAGON TIGER LION" }) => {
  const dispatch = useDispatch();

  // Fetch placed bets from redux store
  const placedBets = useSelector((state) => state.account.bets) || [];

  const [activeTab, setActiveTab] = useState("Dragon");
  const tabs = ["Dragon", "Tiger", "Lion"];

  const [activeOption, setActiveOption] = useState(null);
  const [activeBet, setActiveBet] = useState(null);

  // Clear states when tab changes or market suspends globally
  useEffect(() => {
    setActiveOption(null);
    setActiveBet(null);
  }, [activeTab, data?.status]);

  // Global Suspension Check
  const isGlobalSuspended = data?.status === "SUSPEND";

  /* =========================================================
     HELPERS FOR DATA EXTRACTION
  ========================================================= */
  const getMarket = (name) => data?.marketArr?.find((m) => m.marketName === name);

  const getRunner = (market, searchStr) => {
    if (!market || !market.runners || !market.runnersName) return null;
    const selId = Object.keys(market.runnersName).find((k) =>
      market.runnersName[k].toUpperCase().includes(searchStr.toUpperCase())
    );
    return selId ? market.runners.find((r) => r.selectionId === selId) : null;
  };

  const tabUpper = activeTab.toUpperCase();

  // Markets
  const winnerMarket = getMarket("WINNER");
  const colorMarket = getMarket(`${tabUpper} CARD COLOR`);
  const oddEvenMarket = getMarket(`${tabUpper} ODD/EVEN`);

  // Runners
  const winnerRunner = getRunner(winnerMarket, tabUpper);
  const redRunner = getRunner(colorMarket, "RED") || colorMarket?.runners?.[0];
  const blackRunner = getRunner(colorMarket, "BLACK") || colorMarket?.runners?.[1];
  const oddRunner = getRunner(oddEvenMarket, "ODD") || oddEvenMarket?.runners?.[0];
  const evenRunner = getRunner(oddEvenMarket, "EVEN") || oddEvenMarket?.runners?.[1];

  // Definition of Rows
  const rows = [
    { id: "winner", label: "Winner", runner: winnerRunner, market: winnerMarket },
    {
      id: "red",
      label: (
        <div className="flex items-center gap-1">
          <img src="/card/HEARTS.png" alt="Hearts" className="w-[25px] h-auto" />
          <img src="/card/DIAMONDS.png" alt="Dimonds" className="w-[25px] h-auto" />
        </div>
      ),
      runner: redRunner,
      market: colorMarket,
    },
    {
      id: "black",
      label: (
        <div className="flex items-center gap-1">
          <img src="/card/CLUBS.png" alt="Clubs" className="w-[25px] h-auto" />
          <img src="/card/SPADES.png" alt="Spades" className="w-[25px] h-auto" />
        </div>
      ),
      runner: blackRunner,
      market: colorMarket,
    },
    { id: "odd", label: "Odd", runner: oddRunner, market: oddEvenMarket },
    { id: "even", label: "Even", runner: evenRunner, market: oddEvenMarket },
  ];

  /* =========================================================
     NEW CARD SECTION HELPERS & DATA
  ========================================================= */
  const exactCardMarket = getMarket(`${tabUpper} CARD`) || data?.marketArr?.find(m => m.marketName?.toUpperCase().includes("CARD") && !m.marketName?.toUpperCase().includes("COLOR"));

  const getExactRunner = (market, exactName) => {
    if (!market || !market.runners || !market.runnersName) return null;
    const selId = Object.keys(market.runnersName).find((k) => {
      const rName = market.runnersName[k].toUpperCase();
      const searchName = exactName.toUpperCase();
      return rName === searchName || rName === `${tabUpper} ${searchName}`.toUpperCase();
    });
    return selId ? market.runners.find((r) => r.selectionId === selId) : null;
  };

  const cardsList = [
    { id: "A", file: 1 }, { id: "2", file: 2 }, { id: "3", file: 3 },
    { id: "4", file: 4 }, { id: "5", file: 5 }, { id: "6", file: 6 },
    { id: "7", file: 7 }, { id: "8", file: 8 }, { id: "9", file: 9 },
    { id: "10", file: 10 }, { id: "J", file: 11 }, { id: "Q", file: 12 }, { id: "K", file: 13 },
  ];

  const mappedCards = cardsList.map((card) => {
    const runner = getExactRunner(exactCardMarket, card.id);
    return { ...card, runner, market: exactCardMarket, label: card.id };
  });

  const topCards = mappedCards.slice(0, 9);
  const bottomCards = mappedCards.slice(9, 13);

  const formatCardPL = (amount) => {
    const abs = Math.abs(amount);
    if (abs >= 1000) {
      const k = abs / 1000;
      return Number.isInteger(k) ? `${k}k` : `${k.toFixed(1)}k`;
    }
    return `${abs}`;
  };

  const CardPnLLabel = ({ total }) => {
    if (total === null || total === undefined || total === 0) {
      return null;
    }
    const isProfit = total > 0;
    const amount = Math.abs(total);
    return (
      <span
        className={`text-[12px] font-bold whitespace-nowrap ${isProfit ? "text-green-500" : "text-red-500"
          }`}
      >
        {isProfit ? formatCardPL(amount) : `-${formatCardPL(amount)}`}
      </span>
    );
  };

  /* =========================================================
     FORMAT RUNNERS FOR PLACEBET COMPONENT
  ========================================================= */
  const formatRunnersForMarket = (market) => {
    if (!market || !market.runners) return [];
    return market.runners.map((r, index) => ({
      sid: r.selectionId,
      selectionId: r.selectionId,
      sectionId: r.selectionId,
      name: market.runnersName?.[r.selectionId] || "Unknown",
      odds: r.price?.back?.[0]?.price ?? 0,
      value: r.price?.back?.[0]?.size ?? 0,
      index,
    }));
  };

  /* =========================================================
     CALCULATE BET VALUES (PROFIT / LOSS)
  ========================================================= */
  const calculateBetValues = useCallback(
    (runner, market) => {
      if (!runner || !market) return 0;
      let total = 0;
      const optSelIdStr = String(runner.selectionId);
      const optMidStr = String(data?.roundId);
      const optMarketIdStr = String(market.marketId);
      const optGameIdStr = String(eventId);

      for (const pb of placedBets) {
        if (
          String(pb.roundId) === optMidStr &&
          String(pb.marketId) === optMarketIdStr &&
          String(pb.matchId) === optGameIdStr
        ) {
          const isThisRunner = String(pb.selectionId) === optSelIdStr;
          const isBack = pb.type === "Back";
          const favour = Math.abs(Number(pb.favourMargin || 0));
          const against = Math.abs(Number(pb.againstMargin || pb.stake || 0));

          if (isThisRunner) {
            total += isBack ? favour : -against;
          } else {
            total += isBack ? -against : favour;
          }
        }
      }
      return total;
    },
    [placedBets, data?.roundId, eventId]
  );

  const getNewCalc = useCallback(
    (runner, market) => {
      if (!activeBet || !runner || !market) return null;
      // Only apply preview if activeBet belongs to the same market
      if (
        activeBet.marketId &&
        market.marketId &&
        String(activeBet.marketId) !== String(market.marketId)
      ) {
        return null;
      }

      const isSame = String(runner.selectionId) === String(activeBet.selectionId);
      const isBack = activeBet.type === "Back";
      const favour = Math.abs(Number(activeBet.favourMargin || 0));
      const against = Math.abs(Number(activeBet.againstMargin || activeBet.stake || 0));

      if (favour === 0 && against === 0) {
        return null;
      }

      let margin = 0;
      if (isBack) {
        margin = isSame ? favour : -against;
      } else {
        margin = isSame ? -against : favour;
      }

      return margin;
    },
    [activeBet]
  );

  /* =========================================================
     HANDLE BET CLICK (DISPATCH & SET STATES)
  ========================================================= */
  const handleMarketCellClick = (row) => {
    const { runner, market } = row;
    if (!runner || !market) return;

    const type = "Back"; // Casino strictly uses Back (Blue) primarily
    const favourMargin = 0;
    const againstMargin = 0;

    const labelName = market.runnersName?.[runner.selectionId] || row.label;
    const formattedRunners = formatRunnersForMarket(market);

    setActiveOption({
      selectionId: runner.selectionId,
      betType: type,
      marketId: market.marketId,
      mid: data?.roundId,
      label: labelName
    });

    setActiveBet({
      selectionId: runner.selectionId,
      marketId: market.marketId,
      type,
      favourMargin,
      againstMargin,
    });

    dispatch(
      handleOpenPlaceBet({
        sportName: "Casino",
        sportId: 1000,
        competitionId: market.marketId,
        marketId: market.marketId,
        market: market?.marketName,
        markettype: "Casino",
        selectionId: runner.selectionId,
        betBoxBgColor: "#72bbef",
        betType: type,
        eventId: eventId,
        runners: formattedRunners,
      })
    );
  };

  /* =========================================================
     PLACE BET RENDERER
  ========================================================= */
  const renderPlaceBet = (row) => {
    if (!row.market || !row.runner) return null;
    const currentBetType = activeOption?.betType || "Back";
    const formattedRunners = formatRunnersForMarket(row.market);
    const labelName = row.market.runnersName?.[row.runner.selectionId] || row.label || "Unknown";
    const selectedOdds = row.runner.price?.back?.[0]?.price ?? (row.market.marketName?.includes("CARD") ? 12 : 0);

    return (
      <PlaceBet
        sportName="Casino"
        sportId={1000}
        competitionId={row.market.marketId}
        marketId={row.market.marketId}
        market={row.market.marketName}
        markettype="Casino"
        selectionId={row.runner.selectionId}
        selection={labelName}
        selectedOdds={selectedOdds}
        betBoxBgColor="#72bbef"
        betType={currentBetType}
        setActiveBet={setActiveBet}
        setActiveOption={setActiveOption}
        eventNames={"DTL TEENPATTI A"}
        eventId={eventId}
        runners={formattedRunners}
        mid={data?.roundId}
        min={row.market.min || 100}
        max={row.market.max || 100000}
        disableOdds={true}
      />
    );
  };

  return (
    <div className="w-full bg-[#2c3236]">
      {/* =====================================================
          TAB HEADERS (DRAGON | TIGER | LION)
      ===================================================== */}
      <div className="flex w-full bg-[#353c42] mb-[10px]">
        {tabs.map((tab) => (
          <div
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`flex-1 text-center py-2 cursor-pointer text-[13px] text-[#e0dfdf] font-normal transition-all duration-200 ${
              activeTab === tab
                ? " border-b-[2px] border-[#fdcf13]"
                : " border-b-[2px] border-transparent"
            }`}
          >
            {tab}
          </div>
        ))}
      </div>

      {/* =====================================================
          DYNAMIC LIST SECTION WITH 2 BOXES LAYOUT
      ===================================================== */}
      <div className="flex flex-col bg-[#2c3236] pt-1">
        {rows.map((row) => {
          const { runner, market } = row;
          const placedBetCalculation = Number(calculateBetValues(runner, market)) || 0;
          const newCalc = getNewCalc(runner, market);
          const total = newCalc !== null ? placedBetCalculation + newCalc : placedBetCalculation;

          const runnerSuspended = runner?.status === "SUSPEND" || market?.status === "SUSPEND";
          const isSuspended = isGlobalSuspended || runnerSuspended || !runner || !runner.price;

          const price = runner?.price?.back?.[0]?.price || "-";
          const isActive = activeOption?.selectionId === runner?.selectionId;

          return (
            <React.Fragment key={row.id}>
              {/* TWO BOXES WRAPPER WITH GAP */}
              <div className="flex justify-between items-center gap-1 mb-2 pr-2">

                {/* 1. LEFT BOX (Label & P/L) */}
                <div className="flex-1 h-[40px] bg-[#353c42] flex justify-between items-center px-3">
                  <div className="text-[#aaafb5] text-[13px] font-medium leading-none flex items-center">
                    {row.label}
                  </div>

                  {/* P/L Logic Mapping */}
                  {total !== 0 && (
                    <div className="flex items-center text-[12px] font-bold leading-none select-none">
                      <span className="text-[#aaafb5] pr-1">
                        {total > 0 ? "P :" : "L :"}
                      </span>
                      <span className={total > 0 ? "text-green-500" : "text-red-500"}>
                        {total > 0 ? Math.round(total) : `-${Math.abs(Math.round(total))}`}
                      </span>
                    </div>
                  )}
                </div>

                {/* 2. RIGHT BOX (Odds or Lock) */}
                <div
                  onClick={!isSuspended ? () => handleMarketCellClick(row) : undefined}
                  className={`w-[34%] h-[40px] border-[2px] border-[#72bbef] flex justify-center items-center transition-colors relative ${isSuspended
                    ? "bg-[#1a2229]/90"
                    : "bg-[#72bbef40] cursor-pointer"
                    }`}
                >
                  <span
                    className={`font-bold text-[12px] ${isSuspended
                      ? "text-[#aaafb5] opacity-80"
                      : "text-white"
                      }`}
                  >
                    {price}
                  </span>

                  {isSuspended && (
                    <FaLock className="absolute text-white text-[16px]" />
                  )}
                </div>
              </div>

              {/* 3. PLACE BET DROPDOWN CONTAINER */}
              {isActive && (
                <div className="w-full mb-1">
                  {renderPlaceBet(row)}
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* =====================================================
          NEW CARDS SECTION (A to K) - IMAGES INTEGRATION
      ===================================================== */}
      <div className="flex flex-col bg-[#353c42] mt-[-3px] pt-2 pb-4 px-2 sm:px-4">
        {/* Title / Heading above cards */}
        <div className="text-center text-[#aaafb5] text-[13px] font-bold mb-3">
          12
        </div>

        {/* All Cards (A to K) in Single Flex Wrap Container */}
        <div className="flex flex-wrap justify-center items-center gap-x-[5px] gap-y-[20px] max-w-[420px] mx-auto px-1">
          {mappedCards.map((cardItem) => {
            const { runner, market, file, id, label } = cardItem;
            const runnerSuspended = runner?.status === "SUSPEND" || market?.status === "SUSPEND";
            const isSuspended = isGlobalSuspended || runnerSuspended || !runner || !runner.price;
            const isActive = activeOption?.selectionId === runner?.selectionId;

            const placedBetCalculation = Number(calculateBetValues(runner, market)) || 0;
            const newCalc = getNewCalc(runner, market);
            const total = newCalc !== null ? placedBetCalculation + newCalc : placedBetCalculation;

            return (
              <div key={id} className="flex flex-col items-center shrink-0">
                <div
                  onClick={!isSuspended ? () => handleMarketCellClick({ runner, market, label }) : undefined}
                  className="relative flex flex-col items-center justify-center cursor-pointer"
                >
                  <img
                    src={`/cards/${id}.webp`}
                    onError={(e) => {
                      e.currentTarget.src = `/card/${file}.jpeg`;
                    }}
                    alt={id}
                    className="w-[36px] h-[50px] sm:w-[40px] sm:h-[55px] "
                  />

                  {isSuspended && (
                    <div className="absolute top-0 right-0 w-full h-full bg-[rgba(0,0,0,0.6)] text-white text-[18px] flex items-center justify-center z-10">
                      <FaLock size={18} />
                    </div>
                  )}
                </div>

                {/* P/L & Bet Preview Label */}
                {total !== 0 && (
                  <div className="text-[12px] mt-0.5 text-center min-h-[16px] flex items-center justify-center">
                    <CardPnLLabel total={total} />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* PLACE BET FOR ACTIVE CARD */}
        {(() => {
          const activeCard = mappedCards.find(
            (c) => activeOption?.selectionId && c.runner?.selectionId === activeOption.selectionId
          );
          if (activeCard) {
            return (
              <div className="w-full mt-3 px-1">
                {renderPlaceBet(activeCard)}
              </div>
            );
          }
          return null;
        })()}
      </div>

    </div>
  );
};

export default FullMarketCard990041;