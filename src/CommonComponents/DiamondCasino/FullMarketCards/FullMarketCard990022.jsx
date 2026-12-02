import React, { useState, useCallback, useEffect, useMemo } from "react";

import { IoInformationCircle } from "react-icons/io5";

import { useDispatch, useSelector } from "react-redux";

import PlaceBet from "../../AuraPlaceBet";

import { handleOpenPlaceBet } from "../../../redux/slices/placeBetSlice";

const FullMarketCard990022 = ({
  title,
  options,
  eventId,
  eventNames,
  isSuspended,
  min,
  max,
  compact10XThing = false,
  cardMarket = false,
}) => {
  const dispatch = useDispatch();

  const placedBets = useSelector((state) => state.account.bets) || [];

  const [activeOption, setActiveOption] = useState(null);

  const [activeBet, setActiveBet] = useState(null);

  const [tooltipIndex, setTooltipIndex] = useState(null);

  /* =========================================================
     TOOLTIP
  ========================================================= */

  const toggleTooltip = (index) => {
    setTooltipIndex(tooltipIndex === index ? null : index);
  };

  const marketHasLay = useMemo(
    () => options.some((opt) => Number(opt.lay?.odds) > 0),
    [options],
  );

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

        odds: opt.back?.odds ?? 0,

        value: opt.back?.value ?? 0,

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

          const favour = Number(pb.favourMargin) || 0;

          const against = Number(pb.againstMargin) || 0;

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
    const favourMargin =
      type === "Back" ? (opt.back?.value ?? 0) : (opt.lay?.value ?? 0);

    const againstMargin =
      type === "Back" ? (opt.lay?.value ?? 0) : (opt.back?.value ?? 0);

    setActiveOption({
      ...opt,
      betType: type,
    });

    setActiveBet({
      selectionId: opt.selectionId,

      type,

      favourMargin,

      againstMargin,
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

  useEffect(() => {
    setActiveOption(null);
    setActiveBet(null);
  }, [title]);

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
        selectedOdds={
          currentBetType === "Back"
            ? (opt.back?.odds ?? 0)
            : (opt.lay?.odds ?? 0)
        }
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
    if (!activeBet) {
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

    return Number(margin || 0).toFixed(0);
  };

  return (
    <div className="w-full border-x border-[#ccc] relative bg-[#ffffff]">
      {/* =====================================================
          HEADER
      ===================================================== */}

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
            className="absolute right-0 px-4 bg-[#000] text-white text-[10px] py-[4.5px] rounded shadow-lg z-30"
          >
            <p>
              Min/Max: {min}-{max}
            </p>
          </div>
        )}
      </div>

      {/* =====================================================
          MARKET BODY
      ===================================================== */}

      <div className="relative bg-[#ffffff]">
        {/* ===================================================
            SUSPENDED OVERLAY
        =================================================== */}

        {isSuspended && (
          <div className="absolute top-0 left-0 right-0 bottom-0 z-20 flex items-center justify-center bg-white/40 border border-[#ca1010]/70">
            <span className="text-[#ca1010]/70 font-bold text-2xl tracking-wider select-none">
              SUSPENDED
            </span>
          </div>
        )}

        {/* ===================================================
            OPTIONS
        =================================================== */}

        <div className="bg-[#ffffff]">
          {options.map((opt) => {
            const placedBetCalculation = calculateBetValues(opt);

            const newCalc = getNewCalc(opt);

            const runnerSuspended =
              opt.gstatus === "SUSPEND" || opt.gstatus === "SUSPENDED";

            return (
              <div key={opt.selectionId} className="bg-[#ffffff]">
                <div className="flex h-[41px] border-b border-[#ccc] bg-[#ffffff]">
                  <div
                    className={`${marketHasLay ? "w-[60%]" : "w-[70%]"
                      } flex flex-col justify-center p-1 font-bold text-[11px] bg-[#ffffff]`}
                  >
                    <p>{opt.label}</p>

                    <div className="flex flex-row items-center">
                      {Math.abs(Number(placedBetCalculation)) !== 0 && (
                        <p
                          className={`flex items-center text-[11px] font-bold ml-1 ${Number(placedBetCalculation) > 0
                              ? "text-green-600"
                              : "text-red-600"
                            }`}
                        >
                          <span className="pr-1 text-black">
                            {Number(placedBetCalculation) > 0 ? "P" : "L"}
                          </span>

                          {Math.abs(Number(placedBetCalculation))}
                        </p>
                      )}

                      {activeBet && newCalc !== null && (
                        <p
                          className={`flex items-center text-[11px] font-bold ml-1 ${Number(newCalc) + Number(placedBetCalculation) > 0
                              ? "text-green-600"
                              : "text-red-500"
                            }`}
                        >
                          <span className="pr-1 text-black">
                            {Number(newCalc) + Number(placedBetCalculation) > 0
                              ? "P"
                              : "L"}
                          </span>

                          {Math.abs(
                            Number(newCalc) + Number(placedBetCalculation),
                          )}
                        </p>
                      )}
                    </div>
                  </div>

                  <div
                    className={`${marketHasLay ? "w-[40%]" : "w-[30%]"} flex`}
                  >
                    {/* =======================================
                        BACK
                    ======================================= */}

                    <div
                      className={`${marketHasLay ? "w-1/2" : "w-full"
                        } flex flex-col justify-center items-center cursor-pointer`}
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
                      <p className="font-bold text-[12px]">
                        {Number(opt.back?.odds) > 0 ? opt.back.odds : "--"}
                      </p>

                      <span className="text-[10px]">
                        {Number(opt.back?.value) > 0 ? opt.back.value : "--"}
                      </span>
                    </div>

                    {marketHasLay && (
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
                        <p className="font-bold text-[12px]">
                          {opt.lay?.odds ?? 0}
                        </p>

                        <span className="text-[10px]">
                          {opt.lay?.value ?? 0}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* ===========================================
                    PLACE BET
                =========================================== */}

                {activeOption?.selectionId === opt.selectionId &&
                  renderPlaceBet(opt)}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default FullMarketCard990022;
