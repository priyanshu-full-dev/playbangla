import React, { useState, useCallback, useEffect } from "react";
import { IoInformationCircle } from "react-icons/io5";
import { useDispatch, useSelector } from "react-redux";
import PlaceBet from "../../AuraPlaceBet";
import { handleOpenPlaceBet } from "../../../redux/slices/placeBetSlice";

const FullMarketCard990046 = ({
  title,
  options = [],
  eventId,
  eventNames,
  isSuspended,
  min,
  max,
}) => {
  const dispatch = useDispatch();
  const placedBets = useSelector((state) => state.account.bets) || [];

  const [activeOption, setActiveOption] = useState(null);
  const [activeBet, setActiveBet] = useState(null);
  const [tooltipIndex, setTooltipIndex] = useState(null);

  const toggleTooltip = (index) => {
    setTooltipIndex(tooltipIndex === index ? null : index);
  };

  const runners = options.map((opt, index) => ({
    sid: opt.selectionId,
    selectionId: opt.selectionId,
    sectionId: opt.selectionId,
    name: opt.label,
    odds: opt.back?.odds || 0,
    value: opt.back?.value || 0,
    index,
  }));

  const calculateBetValues = useCallback(
    (opt) => {
      const filteredBets = placedBets.filter((pb) => {
        const cond1 = String(pb.roundId) === String(opt.mid);
        const cond2 = String(pb.marketId) === String(opt.marketId);
        const cond3 = String(pb.matchId) === String(opt.gameId);

        return cond1 && cond2 && cond3;
      });

      const fbOfThisRunner = filteredBets.filter(
        (fb) => fb.selectionId.toString() === opt.selectionId.toString(),
      );

      const fbOfOtherRunners = filteredBets.filter(
        (fb) => fb.selectionId.toString() !== opt.selectionId.toString(),
      );

      const total =
        fbOfThisRunner.reduce(
          (acc, fbr) =>
            acc +
            (fbr.type === "Back"
              ? Number(fbr.favourMargin)
              : -Number(fbr.againstMargin)),
          0,
        ) +
        fbOfOtherRunners.reduce(
          (acc, fbor) =>
            acc +
            (fbor.type === "Back"
              ? -Number(fbor.againstMargin)
              : Number(fbor.favourMargin)),
          0,
        );

      return Number(total).toFixed(0);
    },
    [placedBets],
  );

  const handleMarketCellClick = (opt, type) => {
    const newBet = {
      selectionId: opt.selectionId,
      type,
      favourMargin: opt.back.value,
      againstMargin: opt.lay?.value || 0,
    };

    setActiveOption({ ...opt, betType: type });
    setActiveBet(newBet);

    dispatch(
      handleOpenPlaceBet({
        sportName: "Casino",
        sportId: 1000,
        competitionId: opt.marketId,
        marketId: opt.marketId,
        market: opt.marketName,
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
    if (isSuspended) {
      setActiveOption(null);
    }
  }, [isSuspended]);

  return (
    <div className="w-full border-x border-[#ccc] relative">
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
        {isSuspended && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/50 border border-red-500 z-10">
            <span className="text-red-600/70 font-bold text-xl">SUSPENDED</span>
          </div>
        )}

        <div>
          {options?.map((opt) => {
            const placedBetCalculation = calculateBetValues(opt);

            let newCalc;
            if (activeBet) {
              if (
                opt.selectionId === activeBet.selectionId &&
                activeBet.type === "Back"
              ) {
                newCalc = Number(activeBet.favourMargin).toFixed(0);
              } else if (
                opt.selectionId === activeBet.selectionId &&
                activeBet.type === "Lay"
              ) {
                newCalc = Number(activeBet.againstMargin).toFixed(0);
              } else if (
                opt.selectionId !== activeBet.selectionId &&
                activeBet.type === "Back"
              ) {
                newCalc = Number(activeBet.againstMargin).toFixed(0);
              } else if (
                opt.selectionId !== activeBet.selectionId &&
                activeBet.type === "Lay"
              ) {
                newCalc = Number(activeBet.favourMargin).toFixed(0);
              }
            }

            const renderSuits = (label) => {
              if (label === "RED") {
                return (
                  <span>
                    <span style={{ color: "red" }}>♥ ♦</span>
                  </span>
                );
              }
              if (label === "BLACK") {
                return (
                  <span>
                    <span style={{ color: "black" }}>♠ ♣</span>
                  </span>
                );
              }
              if (label === "ANY SUIT") {
                return (
                  <span>
                    <span style={{ color: "red" }}>♥</span>{" "}
                    <span style={{ color: "black" }}>♠</span>{" "}
                    <span style={{ color: "red" }}>♦</span>{" "}
                    <span style={{ color: "black" }}>♣</span>
                  </span>
                );
              }
              return null;
            };

            return (
              <div key={opt.selectionId}>
                <div
                  className={`flex  border-b border-[#7e97a7] bg-white ${title == "RACE WINNER" ? "h-[43px]" : "h-[41px]"}`}
                >
                  <div className="w-[70%] flex  p-1 font-bold text-[11px]">
                    <div className="flex items-center gap-1 ">
                      {opt.cardSrc ? (
                        <img
                          src={opt.cardSrc}
                          alt={opt.label}
                          className="w-[30px] h-[38px] object-contain shrink-0"
                        />
                      ) : null}
                      {title !== "RACE WINNER" && (
                        <p className="flex items-center gap-1">
                          <span>{opt?.label}</span>
                          {renderSuits(opt?.label)}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-row items-center">
                      {Math.abs(Number(placedBetCalculation)) !== 0 && (
                        <p
                          className={`flex items-center text-[11px] font-bold ml-1 ${placedBetCalculation > 0
                              ? "text-green-600"
                              : "text-red-600"
                            }`}
                        >
                          <span className="pr-1 text-[black]">
                            {placedBetCalculation > 0 ? "P:" : "L:"}
                          </span>
                          {Math.abs(Number(placedBetCalculation))}
                        </p>
                      )}

                      {activeBet && newCalc ? (
                        <p
                          className={`flex items-center text-[11px] font-bold ml-1 ${Number(newCalc || 0) +
                              Number(placedBetCalculation) >
                              0
                              ? "text-green-600"
                              : "text-red-500"
                            }`}
                        >
                          <span className="pr-1 text-[black]">
                            {newCalc > 0 ? "P:" : "L:"}
                          </span>
                          {Math.abs(
                            Number(newCalc) + Number(placedBetCalculation),
                          )}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div
                    className={`w-[30%] flex ${opt.gstatus === "SUSPENDED"
                        ? "suspended opacity-50 pointer-events-none"
                        : ""
                      }`}
                  >
                    <div
                      className="w-full flex flex-col justify-center items-center cursor-pointer"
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
                        if (!isSuspended && Number(opt.back?.odds) > 0) {
                          handleMarketCellClick(opt, "Back");
                        }
                      }}
                    >
                      <p className="font-bold text-[12px]">{opt.back.odds}</p>
                      <span className="text-[10px]">{opt.back.value}</span>
                    </div>
                  </div>
                </div>

                {activeOption &&
                  activeOption.selectionId === opt.selectionId && (
                    <PlaceBet
                      sportName="Casino"
                      sportId={1000}
                      competitionId={opt.marketId}
                      marketId={opt.marketId}
                      market={opt.marketName}
                      markettype="Casino"
                      selectionId={opt.selectionId}
                      selection={opt.label}
                      selectedOdds={opt.back.odds}
                      betBoxBgColor={
                        activeOption?.betType === "Back" ? "#72bbef" : "#f9c9d4"
                      }
                      betType={activeOption?.betType || "Back"}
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
                  )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default FullMarketCard990046;
