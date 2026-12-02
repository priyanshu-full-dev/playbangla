import React, { useState, useCallback, useEffect, useMemo } from "react";

import { IoInformationCircle } from "react-icons/io5";

import { useDispatch, useSelector } from "react-redux";

import PlaceBet from "../../AuraPlaceBet";

import { handleOpenPlaceBet } from "../../../redux/slices/placeBetSlice";

const FullMarketCard990005 = ({
  title,
  options,
  eventId,
  eventNames,
  isSuspended,
  min,
  max,
  compact10XThing = false,
  cardMarket = false,
  sharedState = null,
  hidePlaceBetPanel = false,
}) => {
  const dispatch = useDispatch();

  const placedBets = useSelector((state) => state.account.bets) || [];

  const [localActiveOption, setLocalActiveOption] = useState(null);
  const [localActiveBet, setLocalActiveBet] = useState(null);

  const activeOption = sharedState
    ? sharedState.activeOption
    : localActiveOption;

  const setActiveOption = sharedState
    ? sharedState.setActiveOption
    : setLocalActiveOption;

  const activeBet = sharedState ? sharedState.activeBet : localActiveBet;

  const setActiveBet = sharedState
    ? sharedState.setActiveBet
    : setLocalActiveBet;

  const [tooltipIndex, setTooltipIndex] = useState(null);

  const toggleTooltip = (index) => {
    setTooltipIndex(tooltipIndex === index ? null : index);
  };

  /* =========================================================
     RUNNERS
     ========================================================= */

  const runners = useMemo(
    () =>
      options.map((opt, index) => ({
        sid: opt.selectionId,

        selectionId: opt.selectionId,

        sectionId: opt.selectionId,

        name: opt.label,

        odds: opt.back.odds,

        value: opt.back.value,

        index,
      })),

    [options],
  );

  /* =========================================================
     CALCULATE BET VALUES
     ========================================================= */

  const calculateBetValues = useCallback(
    (opt) => {
      let total = 0;

      const optSelIdStr = String(opt.selectionId);

      const optMidStr = String(opt.mid);

      const optMarketIdStr = String(opt.marketId);

      const optGameIdStr = String(opt.gameId);

      for (const pb of placedBets) {
        if (
          String(pb.roundId) === optMidStr &&
          String(pb.marketId) === optMarketIdStr &&
          String(pb.matchId) === optGameIdStr
        ) {
          const isThisRunner = String(pb.selectionId) === optSelIdStr;

          const isBack = pb.type === "Back";

          const favour = Number(pb.favourMargin);

          const against = Number(pb.againstMargin);

          if (isThisRunner) {
            total += isBack ? favour : -against;
          } else {
            total += isBack ? -against : favour;
          }
        }
      }

      return total.toFixed(0);
    },

    [placedBets],
  );

  /* =========================================================
     HANDLE BET CLICK
     ========================================================= */

  const handleMarketCellClick = (opt, type) => {
    setActiveOption({
      ...opt,
      betType: type,
      marketTitle: title,
      parentMin: min,
      parentMax: max,
      parentEventNames: eventNames,
      parentRunners: runners,
    });

    setActiveBet({
      selectionId: opt.selectionId,

      type,

      favourMargin: opt.back.value,

      againstMargin: opt.lay.value,
    });

    dispatch(
      handleOpenPlaceBet({
        sportName: "Casino",

        sportId: 1000,

        competitionId: opt.marketId,

        marketId: opt.marketId,

        market: title,

        markettype: "Casino",

        selectionId: opt.selectionId,

        betBoxBgColor: type === "Back" ? "#72bbef" : "#f9c9d4",

        betType: type,

        eventId,

        runners,
      }),
    );
  };

  /* =========================================================
     SUSPEND
     ========================================================= */

  useEffect(() => {
    if (isSuspended) {
      setActiveOption(null);
      setActiveBet(null);
    }
  }, [isSuspended]);

  /* =========================================================
     RUNNER-LEVEL SUSPEND CHECK
     ========================================================= */

  const isRunnerSuspendedStatus = (opt) => {
    const status = String(opt?.gstatus || "").toUpperCase();
    return status === "SUSPEND" || status === "SUSPENDED";
  };

  /* =========================================================
     PLACE BET
     ========================================================= */

  const renderPlaceBet = (opt) => {
    const currentBetType = activeOption?.betType || "Back";

    return (
      <PlaceBet
        sportName="Casino"
        sportId={1000}
        competitionId={opt.marketId}
        marketId={opt.marketId}
        market={title}
        markettype="Casino"
        selectionId={opt.selectionId}
        selection={opt.label}
        selectedOdds={currentBetType === "Back" ? opt.back.odds : opt.lay.odds}
        betBoxBgColor={currentBetType === "Back" ? "#72bbef" : "#f9c9d4"}
        betType={currentBetType}
        setActiveBet={setActiveBet}
        setActiveOption={setActiveOption}
        eventNames={eventNames}
        eventId={eventId}
        runners={runners}
        mid={opt.mid}
        min={min}
        max={max}
        disableOdds={true}
      />
    );
  };

  /* =========================================================
     NEW CALCULATION
     ========================================================= */

  const getNewCalc = (opt) => {
    if (!activeBet || !activeOption) return null;

    // Important: Check if this bet belongs to the current market
    if (
      String(opt.marketId) !==
      String(activeOption.marketId || activeBet.marketId)
    ) {
      return null;
    }

    const isSame = String(opt.selectionId) === String(activeBet.selectionId);

    const margin =
      activeBet.type === "Back"
        ? isSame
          ? activeBet.favourMargin
          : activeBet.againstMargin
        : isSame
          ? activeBet.againstMargin
          : activeBet.favourMargin;

    return Number(margin).toFixed(0);
  };

  /* =========================================================
     CARD MARKET
     ========================================================= */

  if (cardMarket) {
    return (
      <div className="w-full relative border-x border-[#7e97a7] mt-[2px]">
        {/* ================= HEADER ================= */}

        <div
          className="h-[20px] flex items-center px-[3px] text-white text-[10px] font-bold rounded-t-[3px]"
          style={{
            background: "linear-gradient(-180deg, #2E4B5E 0%, #243A48 82%)",
          }}
        >
          <span className="leading-none">{title}</span>
        </div>

        {/* ================= SUSPEND OVERLAY ================= */}

        <div className="relative">
          {isSuspended && (
            <div className="absolute inset-0 z-40 flex items-center justify-center bg-white/60 border-2 border-[#ca1010] pointer-events-none">
              <span className="text-[#ca1010] font-bold text-xl">
                SUSPENDED
              </span>
            </div>
          )}

          {/* ================= MIN/MAX + BACK ================= */}

          <div className="flex w-full h-[25px] border-b border-[#7e97a7] bg-white">
            <div className="w-[60%] p-[3px]">
              <div className="w-full h-full flex items-center justify-end pr-[6px] bg-[#d3e3ea] rounded-[2px]">
                <span className="text-[9px] leading-none font-bold text-[#3a3a3a] whitespace-nowrap">
                  Min/Max&nbsp;&nbsp;{min} - {max}
                </span>
              </div>
            </div>

            <div className="w-[40%] flex items-center justify-center bg-[#72bbef] border-l border-white">
              <span className="text-[12px] font-bold text-[#243A48]">Back</span>
            </div>
          </div>

          {/* ================= CARD OPTIONS ================= */}

          <div>
            {options.map((opt) => {
              const placedBetCalculation = calculateBetValues(opt);

              const newCalc = getNewCalc(opt);

              const isActive =
                activeOption?.selectionId === opt.selectionId &&
                activeOption?.betType === "Back";

              const runnerSuspended = isRunnerSuspendedStatus(opt);

              return (
                <div key={opt.selectionId}>
                  {/* ================= CARD ROW ================= */}

                  <div className="flex w-full h-[41px] border-b border-[#7e97a7]">
                    <div className="w-[60%] relative flex items-center bg-[#f5f5f5]">
                      <img
                        src={`/card/${opt.cardImageIndex}.jpeg`}
                        alt={opt.label}
                        className="h-[31px] w-auto object-contain ml-[2px]"
                      />

                      {Math.abs(Number(placedBetCalculation)) !== 0 && (
                        <span
                          className={`absolute left-[30px] bottom-[1px] text-[11px] font-bold ${Number(placedBetCalculation) > 0
                              ? "text-green-600"
                              : "text-red-600"
                            }`}
                        >
                          {Number(placedBetCalculation) > 0 ? "P:" : "L:"}

                          {Math.abs(Number(placedBetCalculation))}
                        </span>
                      )}

                      {activeBet && newCalc && (
                        <span
                          className={`absolute right-[3px] bottom-[1px] text-[11px] font-bold ${Number(newCalc) + Number(placedBetCalculation) > 0
                              ? "text-green-600"
                              : "text-red-600"
                            }`}
                        >
                          {Number(newCalc) + Number(placedBetCalculation) > 0
                            ? "P:"
                            : "L:"}

                          {Math.abs(
                            Number(newCalc) + Number(placedBetCalculation),
                          )}
                        </span>
                      )}
                    </div>

                    <div
                      className={`w-[40%] flex flex-col items-center justify-center cursor-pointer border-l border-white`}
                      style={{
                        backgroundColor: isActive ? "#1a8ee1" : "#72bbef",

                        color: isActive ? "#ffffff" : "#000000",

                        boxShadow: isActive
                          ? "inset 0 1px 3px #00000080"
                          : "none",
                      }}
                      onClick={() => {
                        if (
                          !isSuspended &&
                          !runnerSuspended &&
                          Number(opt.back?.odds) > 0
                        ) {
                          handleMarketCellClick(opt, "Back");
                        }
                      }}
                    >
                      <p className="text-[11px] font-bold leading-[13px]">
                        {opt.back.odds}
                      </p>

                      <span className="text-[8px] leading-[10px]">
                        {opt.back.value}
                      </span>
                    </div>
                  </div>

                  {/* ================= PLACE BET ================= */}

                  {activeOption?.selectionId === opt.selectionId &&
                    !hidePlaceBetPanel &&
                    renderPlaceBet(opt)}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  /* =========================================================
     10XTHING COMPACT MARKET
     ========================================================= */

  if (compact10XThing) {
    return (
      <div className="w-full relative border-r ">
        <div
          className="h-[20px] flex items-center px-[3px] mt-[2px] text-white text-[10px] font-bold rounded-t-[3px]"
          style={{
            background: "linear-gradient(-180deg, #2E4B5E 0%, #243A48 82%)",
          }}
        >
          <span className="leading-none">{title}</span>
        </div>

        <div className="h-[25px] mb-[1px] bg-white p-[3px]">
          <div className="w-full h-full flex items-center justify-center bg-[#d3e3ea] rounded-[2px]">
            <span className="text-[9px] leading-none font-bold text-[#3a3a3a] whitespace-nowrap">
              Min/Max{min} - {max}
            </span>
          </div>
        </div>

        {isSuspended && (
          <div className="absolute top-[45px] bottom-0 left-0 right-0 z-20 flex items-center justify-center bg-white/40 pointer-events-none border-2 border-[#ca1010]">
            <span className="text-[#ca1010] font-bold text-[15px]">
              SUSPENDED
            </span>
          </div>
        )}

        <div>
          {options.map((opt) => {
            const placedBetCalculation = calculateBetValues(opt);

            const newCalc = getNewCalc(opt);

            const isActive = activeOption?.selectionId === opt.selectionId;

            const runnerSuspended = isRunnerSuspendedStatus(opt);

            const rowBackground =
              opt.label === "ODD" ||
                opt.label === "RED" ||
                opt.label === "UNDER 7"
                ? "linear-gradient(to top, #93212d 0%, #af2736 100%)"
                : "linear-gradient(-180deg, #1285e2 0, #0b5795 100%)";

            const activeBackground =
              opt.label === "ODD" ||
                opt.label === "RED" ||
                opt.label === "UNDER 7"
                ? "#8f1420"
                : "#05649f";

            return (
              <div key={opt.selectionId}>
                <div
                  className={`relative h-[55px] flex flex-col items-center justify-center text-white cursor-pointer`}
                  style={{
                    background: isActive ? activeBackground : rowBackground,

                    boxShadow: isActive ? "inset 0 1px 4px #00000090" : "none",
                  }}
                  onClick={() => {
                    if (
                      !isSuspended &&
                      !runnerSuspended &&
                      Number(opt.back?.odds) > 0
                    ) {
                      handleMarketCellClick(opt, "Back");
                    }
                  }}
                >
                  <p className="text-[11px] font-bold leading-[14px]">
                    {String(opt.label).toUpperCase() === "RED" ? (
                      <span className="text-red-600 text-[14px]">♥ ♦</span>
                    ) : String(opt.label).toUpperCase() === "BLACK" ? (
                      <span className="text-black text-[14px]">♠ ♣</span>
                    ) : (
                      opt.label
                    )}
                  </p>

                  <p className="text-[12px] font-bold leading-[17px]">
                    {opt.back.odds}
                  </p>

                  <span className="text-[9px] font-bold leading-[13px]">
                    {opt.back.value}
                  </span>

                  {Math.abs(Number(placedBetCalculation)) !== 0 && (
                    <span
                      className={`absolute left-[2px] bottom-[1px] text-[11px] font-bold ${Number(placedBetCalculation) > 0
                          ? "text-green-600"
                          : "text-red-600"
                        }`}
                    >
                      {placedBetCalculation > 0 ? "P:" : "L:"}

                      {Math.abs(Number(placedBetCalculation))}
                    </span>
                  )}

                  {activeBet && newCalc && (
                    <span
                      className={`absolute right-[2px] bottom-[1px] text-[11px] font-bold ${Number(newCalc) + Number(placedBetCalculation) > 0
                          ? "text-green-600"
                          : "text-red-600"
                        }`}
                    >
                      {Number(newCalc) + Number(placedBetCalculation) > 0
                        ? "P:"
                        : "L:"}

                      {Math.abs(Number(newCalc) + Number(placedBetCalculation))}
                    </span>
                  )}
                </div>

                {isActive && !hidePlaceBetPanel && (
                  <div className="w-full relative z-10">
                    {renderPlaceBet(opt)}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  /* =========================================================
     NORMAL WINNER MARKET
     ========================================================= */

  return (
    <div className="w-full border-x border-[#ccc] relative">
      {/* ================= HEADER ================= */}

      <div
        className="text-white flex rounded-t-md justify-between items-center px-1 py-1 text-[12px] font-bold"
        style={{
          background: "linear-gradient(-180deg, #2E4B5E 0%, #243A48 82%)",
        }}
      >
        <span>{title}</span>

        <IoInformationCircle
          size={16}
          className="cursor-pointer"
          onClick={() => toggleTooltip(title)}
        />

        {tooltipIndex === title && (
          <div
            onClick={() => setTooltipIndex(null)}
            className="absolute right-0 px-4 bg-[#000] text-white text-[10px] py-[4.5px] rounded shadow-lg z-20"
          >
            <p>
              Min/Max: {min}-{max}
            </p>
          </div>
        )}
      </div>

      <div className="relative">
        {/* ================= SUSPEND ================= */}

        {isSuspended && (
          <div className="absolute top-0 left-0 right-0 bottom-0 z-20 flex items-center justify-center bg-white/60 border-2 border-[#ca1010]">
            <span className="text-[#ca1010] font-bold text-xl">SUSPENDED</span>
          </div>
        )}

        {/* ================= TOP HEADER ================= */}

        <div className="flex w-full h-[30px] border-b border-[#7e97a7] bg-white">
          <div className="w-[60%] p-1">
            <div className="flex items-center justify-end bg-[#d3e3ea] border-r border-white h-full p-[6px] rounded-[3px]">
              <span className="text-[10px] font-bold text-[#3a3a3a] tracking-[0.2px]">
                Min/Max&nbsp;&nbsp;{min} - {max}
              </span>
            </div>
          </div>

          <div className="w-[20%] flex items-center justify-center bg-[#72bbef] border-r border-white">
            <span className="text-[14px] font-bold text-[#243A48]">Back</span>
          </div>

          <div className="w-[20%] flex items-center justify-center bg-[#f9c9d4]">
            <span className="text-[14px] font-bold text-[#3f3f3f]">Lay</span>
          </div>
        </div>

        {/* ================= OPTIONS ================= */}

        <div>
          {options.map((opt) => {
            const placedBetCalculation = calculateBetValues(opt);

            const newCalc = getNewCalc(opt);

            const runnerSuspended = isRunnerSuspendedStatus(opt);

            return (
              <div key={opt.selectionId}>
                <div className="flex h-[41px] border-b border-[#7e97a7]">
                  {/* PLAYER LABEL */}

                  <div className="w-[60%] flex flex-col justify-center p-1 font-bold text-[11px]">
                    <p>{opt.label}</p>

                    <div className="flex flex-row items-center">
                      {Math.abs(Number(placedBetCalculation)) !== 0 && (
                        <p
                          className={`flex items-center text-[11px] font-bold ml-1 ${placedBetCalculation > 0
                              ? "text-green-600"
                              : "text-red-600"
                            }`}
                        >
                          <span className="pr-1 text-black">
                            {placedBetCalculation > 0 ? "P:" : "L:"}
                          </span>

                          {Math.abs(Number(placedBetCalculation))}
                        </p>
                      )}

                      {activeBet && newCalc && (
                        <p
                          className={`flex items-center text-[11px] font-bold ml-1 ${Number(newCalc) + Number(placedBetCalculation) > 0
                              ? "text-green-600"
                              : "text-red-500"
                            }`}
                        >
                          <span className="pr-1 text-black">
                            {Number(newCalc) + Number(placedBetCalculation) > 0
                              ? "P:"
                              : "L:"}
                          </span>

                          {Math.abs(
                            Number(newCalc) + Number(placedBetCalculation),
                          )}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* BACK / LAY */}

                  <div className={`w-[40%] flex`}>
                    {/* BACK */}

                    <div
                      className="w-1/2 flex flex-col justify-center items-center cursor-pointer"
                      style={{
                        backgroundColor:
                          activeOption?.selectionId === opt.selectionId &&
                            activeOption?.betType === "Back"
                            ? "#1a8ee1"
                            : "#72bbef",

                        color:
                          activeOption?.selectionId === opt.selectionId &&
                            activeOption?.betType === "Back"
                            ? "#ffffff"
                            : "black",

                        boxShadow:
                          activeOption?.selectionId === opt.selectionId &&
                            activeOption?.betType === "Back"
                            ? "inset 0 1px 3px #00000080"
                            : "none",
                      }}
                      onClick={() => {
                        if (
                          !isSuspended &&
                          !runnerSuspended &&
                          Number(opt.back?.odds) > 0
                        ) {
                          handleMarketCellClick(opt, "Back");
                        }
                      }}
                    >
                      <p className="font-bold text-[12px]">{opt.back.odds}</p>

                      <span className="text-[10px]">{opt.back.value}</span>
                    </div>

                    {/* LAY */}

                    <div
                      className="w-1/2 flex flex-col justify-center items-center cursor-pointer"
                      style={{
                        backgroundColor:
                          activeOption?.selectionId === opt.selectionId &&
                            activeOption?.betType === "Lay"
                            ? "#f4496d"
                            : "#f9c9d4",

                        color:
                          activeOption?.selectionId === opt.selectionId &&
                            activeOption?.betType === "Lay"
                            ? "#ffffff"
                            : "black",

                        boxShadow:
                          activeOption?.selectionId === opt.selectionId &&
                            activeOption?.betType === "Lay"
                            ? "inset 0 1px 3px #00000080"
                            : "none",
                      }}
                      onClick={() => {
                        if (
                          !isSuspended &&
                          !runnerSuspended &&
                          Number(opt.lay?.odds) > 0
                        ) {
                          handleMarketCellClick(opt, "Lay");
                        }
                      }}
                    >
                      <p className="font-bold text-[12px]">{opt.lay.odds}</p>

                      <span className="text-[10px]">{opt.lay.value}</span>
                    </div>
                  </div>
                </div>

                {/* ================= PLACE BET ================= */}

                {activeOption?.selectionId === opt.selectionId &&
                  !hidePlaceBetPanel &&
                  renderPlaceBet(opt)}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default FullMarketCard990005;
