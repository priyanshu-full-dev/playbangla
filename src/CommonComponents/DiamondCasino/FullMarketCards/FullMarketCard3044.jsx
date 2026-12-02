import React, { useState, useCallback, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import PlaceBet from "../../AuraPlaceBet";
import { handleOpenPlaceBet } from "../../../redux/slices/placeBetSlice";
import { selectSiteTopHeaderColor } from "../../../utils/helper/commonSelectors";

const FullMarketCards = ({
  title,
  options,
  eventId,
  eventNames,
  isSuspended,
  min,
  max,
}) => {
  const dispatch = useDispatch();
  const placedBets = useSelector((state) => state.account.bets) || [];
  const TopHeaderColor = useSelector(selectSiteTopHeaderColor());
  const [activeIndex, setActiveIndex] = useState(null);
  const [activeBet, setActiveBet] = useState(null);
  const [selfSelectedOdds, setSelfSelectedOdds] = useState(0);

  const runners = options.map((opt, index) => ({
    sid: opt.selectionId,
    selectionId: opt.selectionId,
    sectionId: opt.selectionId,
    name: opt.label,
    odds: opt.odds || 0,
    value: opt.value || 0,
    index,
  }));

  const calculateBetValues = useCallback(
    (opt) => {
      const filteredBets = placedBets.filter(
        (pb) =>
          pb.roundId === opt.mid &&
          pb.marketId === opt.marketId &&
          pb.matchId?.toString() ===
          (opt?.event_id || opt?.game_id)?.toString(),
      );

      const fbOfThisRunner = filteredBets.filter(
        (fb) => fb.selectionId.toString() === opt.selectionId.toString(),
      );

      const fbOfOtherRunners = filteredBets.filter(
        (fb) => fb.selectionId.toString() !== opt.selectionId.toString(),
      );

      const pairPlusMarkets = ["FLUSH", "STRAIGHT", "TRIO", "STRAIGHT FLUSH"];
      const isPairPlus = pairPlusMarkets.includes(opt.market);

      const total =
        fbOfThisRunner.reduce((acc, fbr) => {
          if (isPairPlus) {
            return (
              acc +
              (fbr.type === "Back"
                ? Number(fbr.againstMargin)
                : -Number(fbr.favourMargin))
            );
          } else {
            return (
              acc +
              (fbr.type === "Back"
                ? Number(fbr.favourMargin)
                : -Number(fbr.againstMargin))
            );
          }
        }, 0) +
        fbOfOtherRunners.reduce((acc, fbor) => {
          if (isPairPlus) {
            return (
              acc +
              (fbor.type === "Back"
                ? -Number(fbor.favourMargin)
                : Number(fbor.againstMargin))
            );
          } else {
            return (
              acc +
              (fbor.type === "Back"
                ? -Number(fbor.againstMargin)
                : Number(fbor.favourMargin))
            );
          }
        }, 0);

      return isPairPlus ? -Number(total).toFixed(0) : Number(total).toFixed(0);
    },
    [placedBets],
  );

  const handleMarketCellClick = (opt, index) => {
    if (isSuspended) return;

    const uniqueKey = `${opt.marketId}-${opt.label}`;
    setActiveIndex(uniqueKey);
    setSelfSelectedOdds(opt.odds || 0);

    setActiveBet({
      selectionId: opt.selectionId,
      type: "Back",
      favourMargin: opt.favourMargin || 0,
      againstMargin: opt.againstMargin || 0,
      index,
    });

    dispatch(
      handleOpenPlaceBet({
        sportName: "Casino",
        sportId: 1000,
        competitionId: opt.marketId,
        marketId: opt.marketId,
        market: opt.market,
        markettype: "Casino",
        selectionId: opt.selectionId,
        betBoxBgColor: "#cfebff",
        betType: "Back",
        eventId,
        runners,
      }),
    );
  };

  const activeOption = options.find(
    (opt) => activeIndex === `${opt.marketId}-${opt.label}`,
  );

  useEffect(() => {
    if (isSuspended) {
      dispatch(
        handleOpenPlaceBet({
          sportName: "",
          sportId: "",
          competitionId: "",
          marketId: "",
          market: "",
          markettype: "",
          selectionId: "",
          betBoxBgColor: "",
          betType: "",
          eventId: "",
          runners: [],
        }),
      );
      setActiveIndex(null);
      setActiveBet(null);
    }
  }, [isSuspended, dispatch]);

  return (
    <div className="w-full relative uc-poker-markets-scroll !bg-transparent">
      <div className="pokerMarkets !bg-transparent">
        <div className="row uc-poker-market-row">
          <div className="win-mark-con col-12">
            <span className="market-name-section">
              <b>{title}</b>
              <span className="minMaxMbl-desk">{/* Min/Max Icon */}</span>
            </span>

            <div className="w-full">
              {/* Options Grid - 2 Columns */}
              <div className="grid grid-cols-2 px-2 pb-2 gap-2.5">
                {options.map((opt, index) => {
                  const uniqueKey = `${opt.marketId}-${opt.label}`;
                  const isActive = activeIndex === uniqueKey;
                  const placedBetCalculation = calculateBetValues(opt);

                  let newCalc = 0;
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

                  return (
                    <React.Fragment key={uniqueKey}>
                      <div
                        className="flex flex-col items-center -mb-1 cursor-pointer"
                        onClick={() => handleMarketCellClick(opt, index)}
                      >
                        <div className="dyna-pos w-full">
                          <button
                            type="button"
                            className={`back-1 count sportbook-minwidth p-rltv uc-poker-odds-btn w-full`}
                            disabled={isSuspended}
                          >
                            <div
                              className="inside-back"
                              style={{
                                background: `linear-gradient(180deg, ${TopHeaderColor?.start || "#045662"
                                  }, ${TopHeaderColor?.end || "#045662"})`,
                              }}
                            >
                              <span className="poker-odds-col">
                                <b
                                  className={`inside-back-price ${isActive ? "text-[white]" : "text-[black]"
                                    }`}
                                >
                                  {opt.odds}
                                </b>
                                <span
                                  className={`inside-back-size !text-[12px] !mt-2 ${isActive ? "text-[white]" : "text-[black]"
                                    }`}
                                >
                                  {opt.value}
                                </span>
                              </span>
                            </div>
                          </button>
                        </div>

                        {/* Placed Bet Display */}

                        <div className="uc-poker-pl-bar">
                          <div className="flex flex-row items-center">
                            {Math.abs(Number(placedBetCalculation)) !== 0 && (
                              <p
                                className={`flex items-center text-[11px] font-bold ${placedBetCalculation > 0
                                    ? "text-green-600"
                                    : "text-red-600"
                                  }`}
                              >
                                <span className="pr-1 text-black">
                                  {placedBetCalculation > 0 ? "P" : "L"}
                                </span>
                                {Math.abs(Number(placedBetCalculation))}
                              </p>
                            )}

                            {activeBet && newCalc ? (
                              <p
                                className={`flex items-center text-[11px] font-bold ml-2 ${Number(newCalc) +
                                    Number(placedBetCalculation) >
                                    0
                                    ? "text-green-600"
                                    : "text-red-500"
                                  }`}
                              >
                                {Math.abs(
                                  Number(newCalc) +
                                  Number(placedBetCalculation),
                                )}
                              </p>
                            ) : null}
                          </div>
                        </div>
                      </div>
                    </React.Fragment>
                  );
                })}
              </div>

              {/* Suspended Overlay */}
              {isSuspended && (
                <div className="absolute inset-0 z-10 flex items-center justify-center rounded-tl-[50px] rounded-br-[70px] bg-white/50 border-2 border-red-500">
                  <span className="text-red-600/70 font-bold text-xl">
                    SUSPENDED
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* PlaceBet - Opens Below */}
        {activeOption && (
          <div>
            <PlaceBet
              sportName="Casino"
              sportId={1000}
              competitionId={activeOption.marketId}
              marketId={activeOption.marketId}
              market={activeOption.market}
              markettype="Casino"
              selectionId={activeOption.selectionId}
              selection={activeOption.label}
              selectedOdds={activeOption.odds}
              betBoxBgColor="#cfebff"
              betType="Back"
              setActiveBet={setActiveBet}
              setActiveIndex={setActiveIndex}
              eventNames={eventNames}
              eventId={eventId}
              runners={runners}
              mid={activeOption.mid}
              min={min}
              max={max}
              disableOdds={true}
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default FullMarketCards;
