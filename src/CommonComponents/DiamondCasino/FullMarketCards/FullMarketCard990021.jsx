import React, { useState, useCallback, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { IoInformationCircle } from "react-icons/io5";
import { FaLock } from "react-icons/fa";
import PlaceBet from "../../AuraPlaceBet";
import { handleOpenPlaceBet } from "../../../redux/slices/placeBetSlice";

/* =========================================================
   ACTIVE SHADOW (Click pe shadow)
========================================================= */
const activeShadowStyle = {
  boxShadow: "1px 0 9px 2px #086cb8c2",
  WebkitBoxShadow: "1px 0px 9px 2px rgba(8, 108, 184, .76)",
};

const formatCardPL = (amount) => {
  const abs = Math.abs(amount);
  if (abs >= 1000) {
    const k = abs / 1000;
    return Number.isInteger(k) ? `${k}k` : `${k.toFixed(1)}k`;
  }
  return `${abs}`;
};

const formatNumber = (amount) => {
  return Math.abs(amount).toLocaleString();
};

const OddsAboveBtn = ({
  odds,
  label,
  isActive,
  isSuspended,
  onClick,
  colorText,
}) => (
  <div className="flex-1">
    {/* Odds */}
    <div className="h-[28px] flex items-center justify-center mt-[-2px]">
      <span className="text-[13px] font-bold text-[#333]">{odds}</span>
    </div>

    {/* Button */}
    <div className="flex justify-center">
      <button
        onClick={!isSuspended ? onClick : undefined}
        className="relative w-[78px] h-[52px] rounded-[16px] flex items-center justify-center text-[13px] font-[300] transition-all cursor-pointer"
        style={{
          background: "linear-gradient(-180deg, #14805e 0, #184438 100%)",
          color: "black",
          fontWeight: 300,
          ...(isActive ? activeShadowStyle : {}),
        }}
      >
        <span
          className={`font-[300] ${colorText || ""}`}
          style={{ fontWeight: 300 }}
        >
          {label}
        </span>

        {isSuspended && (
          <span
            className="absolute inset-0 flex items-center justify-center rounded-[16px] z-10"
            style={{
              position: "absolute",
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              height: "100%",
              right: 0,
              top: 0,
              width: "100%",
              background: "rgba(0, 0, 0, 0.6)",
              color: "#fff",
              zIndex: 10,
            }}
          >
            <FaLock className="text-white text-[18px]" />
          </span>
        )}
      </button>
    </div>
  </div>
);

const MinMaxRow = ({ min, max, halved }) =>
  halved ? (
    <div className="flex w-full"></div>
  ) : (
    <div className="text-right text-[12px] text-black py-1.5 pr-2">
      Min:{min} Max:{max}
    </div>
  );

const PLBadge = ({ value, isCard = false }) => {
  if (!value || !value.hasValue) return null;
  const { isProfit, amount } = value;

  if (isCard) {
    const formatted = formatCardPL(amount);
    return (
      <div className="font-bold text-[10px] text-black mt-0.5 text-center whitespace-nowrap leading-tight">
        {isProfit ? "P : " : "L : "}
        <span className={isProfit ? "text-green-600" : "text-red-600"}>
          {isProfit ? formatted : `-${formatted}`}
        </span>
      </div>
    );
  }

  const formatted = formatNumber(amount);
  return (
    <div className="font-bold text-[11px] text-black mt-0.5 text-center whitespace-nowrap leading-tight">
      {isProfit ? "P : " : "L : "}
      <span className={isProfit ? "text-green-600" : "text-red-600"}>
        {isProfit ? formatted : `-${formatted}`}
      </span>
    </div>
  );
};

const FullMarketCard990021 = ({
  marketArr = [],
  eventId,
  eventNames = "20-20 Dragon Tiger",
  isSuspended = false,
  roundId,
}) => {
  const dispatch = useDispatch();
  const placedBets = useSelector((s) => s.account.bets) || [];

  const [activeTab, setActiveTab] = useState("DRAGON");
  const [activeKey, setActiveKey] = useState(null);
  const [activeBet, setActiveBet] = useState(null);
  const [activeBetPreview, setActiveBetPreview] = useState(null);

  const getMarket = (name) => marketArr.find((m) => m.marketName === name);

  const getRunner = (marketName, selectionId) => {
    const market = getMarket(marketName);
    if (!market?.runners) return {};
    return (
      market.runners.find(
        (runner) => String(runner.selectionId) === String(selectionId)
      ) || {}
    );
  };

  const isRunnerSuspended = (marketName, selectionId) => {
    if (isSuspended) return true;
    const runner = getRunner(marketName, selectionId);
    const status = String(runner?.status || "").toUpperCase();
    return status === "SUSPEND" || status === "SUSPENDED";
  };

  useEffect(() => {
    if (isSuspended && activeKey) {
      setActiveKey(null);
      setActiveBet(null);
      setActiveBetPreview(null);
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
        })
      );
    }
  }, [isSuspended, activeKey, dispatch]);

  /* ── Dynamic ID Finder ── */
  const getSelectionId = (market, runnerName) => {
    if (!market?.runnersName) return null;
    return Object.keys(market.runnersName).find(
      (key) =>
        String(market.runnersName[key]).toUpperCase() ===
        String(runnerName).toUpperCase()
    );
  };

  const winnerM = getMarket("WINNER");
  const pairM = getMarket("PAIR");
  const dragonOEM = getMarket("DRAGON ODD/EVEN");
  const tigerOEM = getMarket("TIGER ODD/EVEN");
  const dragonColorM = getMarket("DRAGON CARD COLOR");
  const tigerColorM = getMarket("TIGER CARD COLOR");
  const dragonCardM = getMarket("DRAGON CARD");
  const tigerCardM = getMarket("TIGER CARD");

  /* ── Dynamic IDs ── */
  const DRAGON_ID =
    getSelectionId(winnerM, "DRAGON") || winnerM?.runners?.[0]?.selectionId;
  const TIGER_ID =
    getSelectionId(winnerM, "TIGER") || winnerM?.runners?.[1]?.selectionId;
  const TIE_ID =
    getSelectionId(pairM, "PAIR (TIE)") ||
    getSelectionId(pairM, "PAIR") ||
    getSelectionId(pairM, "TIE") ||
    pairM?.runners?.[0]?.selectionId;

  const D_ODD_ID =
    getSelectionId(dragonOEM, "DRAGON ODD") ||
    getSelectionId(dragonOEM, "ODD") ||
    dragonOEM?.runners?.[0]?.selectionId;

  const D_EVEN_ID =
    getSelectionId(dragonOEM, "DRAGON EVEN") ||
    getSelectionId(dragonOEM, "EVEN") ||
    dragonOEM?.runners?.[1]?.selectionId;

  const T_ODD_ID =
    getSelectionId(tigerOEM, "TIGER ODD") ||
    getSelectionId(tigerOEM, "ODD") ||
    tigerOEM?.runners?.[0]?.selectionId;

  const T_EVEN_ID =
    getSelectionId(tigerOEM, "TIGER EVEN") ||
    getSelectionId(tigerOEM, "EVEN") ||
    tigerOEM?.runners?.[1]?.selectionId;

  const D_RED_ID =
    getSelectionId(dragonColorM, "RED") ||
    dragonColorM?.runners?.[0]?.selectionId;

  const D_BLACK_ID =
    getSelectionId(dragonColorM, "BLACK") ||
    dragonColorM?.runners?.[1]?.selectionId;

  const T_RED_ID =
    getSelectionId(tigerColorM, "RED") ||
    tigerColorM?.runners?.[0]?.selectionId;

  const T_BLACK_ID =
    getSelectionId(tigerColorM, "BLACK") ||
    tigerColorM?.runners?.[1]?.selectionId;

  const backOdds = (marketName, selectionId) => {
    const r = getRunner(marketName, selectionId);
    const p =
      r?.price?.back?.[0]?.price ??
      r?.back?.[0]?.price ??
      r?.back?.[0]?.odds ??
      r?.odds ??
      r?.b1;

    if (p !== undefined && p !== null && !isNaN(Number(p)) && Number(p) > 0) {
      return Number(p);
    }

    if (marketName === "WINNER") return 1.98;
    if (marketName === "PAIR") return 11.0;
    if (marketName.includes("ODD/EVEN")) return 1.95;
    if (marketName.includes("COLOR")) return 1.95;
    if (marketName.includes("CARD")) return 12.0;

    return 1.95;
  };

  const backSize = (marketName, selectionId) => {
    const r = getRunner(marketName, selectionId);
    return (
      r?.price?.back?.[0]?.size ??
      r?.back?.[0]?.size ??
      r?.back?.[0]?.value ??
      r?.value ??
      "1000000"
    );
  };

  const layOdds = (marketName, selectionId) => {
    const r = getRunner(marketName, selectionId);
    const p =
      r?.price?.lay?.[0]?.price ??
      r?.lay?.[0]?.price ??
      r?.lay?.[0]?.odds ??
      r?.l1;

    if (p !== undefined && p !== null && !isNaN(Number(p)) && Number(p) > 0) {
      return Number(p);
    }
    return 2.02;
  };

  const laySize = (marketName, selectionId) => {
    const r = getRunner(marketName, selectionId);
    return (
      r?.price?.lay?.[0]?.size ??
      r?.lay?.[0]?.size ??
      r?.lay?.[0]?.value ??
      "1000000"
    );
  };

  const buildRunners = (market) => {
    if (!market) return [];
    if (Array.isArray(market.runners) && market.runners.length > 0) {
      return market.runners.map((runner) => ({
        sid: runner.selectionId,
        selectionId: runner.selectionId,
        sectionId: runner.selectionId,
        name:
          market.runnersName?.[runner.selectionId] ||
          runner.runnerName ||
          runner.name ||
          runner.selectionId,
        odds:
          runner.price?.back?.[0]?.price ??
          runner.back?.[0]?.odds ??
          runner.odds ??
          runner.b1 ??
          (market.marketName?.includes("CARD") ? 12 : 1.95),
        value:
          runner.price?.back?.[0]?.size ??
          runner.back?.[0]?.value ??
          runner.bs1 ??
          0,
      }));
    }
    if (market.runnersName && typeof market.runnersName === "object") {
      return Object.keys(market.runnersName).map((selId) => ({
        sid: selId,
        selectionId: selId,
        sectionId: selId,
        name: market.runnersName[selId],
        odds: market.marketName?.includes("CARD") ? 12 : 1.95,
        value: 0,
      }));
    }
    return [];
  };

  /* =========================================================
     COMBINED P/L (Placed Bets + Active Preview)
  ========================================================= */
  const calcCombinedPL = useCallback(
    (marketId, selId) => {
      // 1. Placed bets baseline
      const filtered = placedBets.filter(
        (pb) =>
          pb.roundId?.toString() === roundId?.toString() &&
          pb.marketId?.toString() === marketId?.toString() &&
          pb.matchId?.toString() === eventId?.toString()
      );
      const mine = filtered.filter(
        (b) => b.selectionId?.toString() === selId?.toString()
      );
      const others = filtered.filter(
        (b) => b.selectionId?.toString() !== selId?.toString()
      );
      let placedTotal =
        mine.reduce(
          (acc, b) =>
            acc +
            (b.type === "Back"
              ? Math.abs(Number(b.favourMargin || 0))
              : -Math.abs(Number(b.againstMargin || b.stake || 0))),
          0
        ) +
        others.reduce(
          (acc, b) =>
            acc +
            (b.type === "Back"
              ? -Math.abs(Number(b.againstMargin || b.stake || 0))
              : Math.abs(Number(b.favourMargin || 0))),
          0
        );

      // 2. Active Bet preview delta
      let previewDelta = 0;
      let hasPreview = false;

      if (
        activeBetPreview &&
        activeBetPreview.marketId &&
        String(activeBetPreview.marketId) === String(marketId)
      ) {
        const isThisRunner =
          String(activeBetPreview.selectionId) === String(selId);
        const isBack = activeBetPreview.type === "Back";
        const favour = Math.abs(Number(activeBetPreview.favourMargin || 0));
        const against = Math.abs(
          Number(activeBetPreview.againstMargin || activeBetPreview.stake || 0)
        );

        if (favour > 0 || against > 0) {
          hasPreview = true;
          if (isBack) {
            previewDelta = isThisRunner ? favour : -against;
          } else {
            previewDelta = isThisRunner ? -against : favour;
          }
        }
      }

      const total = hasPreview ? placedTotal + previewDelta : placedTotal;
      return {
        total,
        hasValue: placedTotal !== 0 || hasPreview,
        isProfit: total > 0,
        isLoss: total < 0,
        amount: Math.abs(total),
      };
    },
    [placedBets, roundId, eventId, activeBetPreview]
  );

  const openBet = (opt, runnerSuspended) => {
    if (isSuspended || runnerSuspended || !opt?.marketId) return;

    const rawOdds = Number(opt.odds);
    const validOdds =
      !isNaN(rawOdds) && rawOdds > 0
        ? rawOdds
        : String(opt?.market || "").includes("CARD")
          ? 12
          : 1.95;
    const key = `${opt.marketId}__${opt.selectionId}__${opt.betType}`;

    if (activeKey === key) return;

    setActiveKey(key);
    setActiveBet({ ...opt, odds: validOdds, key });
    setActiveBetPreview(null);

    dispatch(
      handleOpenPlaceBet({
        sportName: "Casino",
        sportId: 1000,
        competitionId: opt.marketId,
        marketId: opt.marketId,
        market: opt.market,
        markettype: "Casino",
        selectionId: opt.selectionId,
        betBoxBgColor: opt.betType === "Back" ? "#72bbef" : "#f9a9ba",
        betType: opt.betType,
        eventId,
        runners: opt.runners ?? [],
      })
    );
  };

  const isActive = (marketId, selId, betType = "Back") =>
    activeKey === `${marketId}__${selId}__${betType}`;

  const isActiveIn = (...ids) =>
    activeBet && ids.some((id) => id && String(activeBet.marketId) === String(id));

  const renderPlaceBet = () => {
    if (!activeBet) return null;

    return (
      <div className="w-full mt-2 mb-2">
        <PlaceBet
          sportName="Casino"
          sportId={1000}
          competitionId={activeBet.marketId}
          marketId={activeBet.marketId}
          market={activeBet.market}
          markettype="Casino"
          selectionId={activeBet.selectionId}
          selection={activeBet.label}
          betType={activeBet.betType || "Back"}
          selectedOdds={activeBet.odds}
          setActiveBet={setActiveBetPreview}
          setActiveIndex={(val) => {
            if (!val) {
              setActiveKey(null);
              setActiveBet(null);
              setActiveBetPreview(null);
            }
          }}
          eventNames={eventNames}
          eventId={eventId}
          runners={activeBet.runners ?? []}
          mid={roundId}
          min={activeBet.min || 100}
          max={activeBet.max || 100000}
          disableOdds={true}
        />
      </div>
    );
  };

  const handleWinnerClick = (side, selId, betType) => {
    const runnerSuspended = isRunnerSuspended("WINNER", selId);
    openBet(
      {
        label: side,
        betType,
        odds:
          betType === "Back"
            ? backOdds("WINNER", selId)
            : layOdds("WINNER", selId),
        marketId: winnerM?.marketId,
        market: "WINNER",
        selectionId: selId,
        min: winnerM?.min,
        max: winnerM?.max,
        runners: buildRunners(winnerM),
      },
      runnerSuspended
    );
  };

  // Winner PL
  const dragonPL = calcCombinedPL(winnerM?.marketId, DRAGON_ID);
  const tigerPL = calcCombinedPL(winnerM?.marketId, TIGER_ID);

  return (
    <div className="w-full bg-[#ededed] select-none">
      {/* =====================================================
          1. WINNER SECTION (Exact Match with Reference Image)
      ===================================================== */}
      <div className="w-full pt-3 pb-2 select-none">
        {/* Titles DRAGON and TIGER */}
        <div className="flex justify-between w-[78%] mx-auto mb-3">
          <div className="font-extrabold text-center text-[16px] text-[#222]">
            DRAGON
          </div>
          <div className="font-extrabold text-center text-[16px] text-[#222]">
            TIGER
          </div>
        </div>

        {/* Capsule Container */}
        <div className="w-[95%] mx-auto bg-white rounded-full shadow-[0_2px_8px_rgba(0,0,0,0.18)] relative overflow-hidden flex flex-col justify-center">
          {/* Top P/L Row */}
          {(dragonPL.hasValue || tigerPL.hasValue) && (
            <div className="flex justify-between items-center px-8 pt-1.5 -mb-1">
              <div>
                {dragonPL.hasValue && (
                  <span className="text-[12px] font-bold text-black">
                    {dragonPL.isProfit ? "P : " : "L : "}
                    <span
                      className={
                        dragonPL.isProfit ? "text-green-600" : "text-red-600"
                      }
                    >
                      {dragonPL.amount.toFixed(2)}
                    </span>
                  </span>
                )}
              </div>

              <div>
                {tigerPL.hasValue && (
                  <span className="text-[12px] font-bold text-black">
                    {tigerPL.isProfit ? "P : " : "L : "}
                    <span
                      className={
                        tigerPL.isProfit ? "text-green-600" : "text-red-600"
                      }
                    >
                      {tigerPL.amount.toFixed(2)}
                    </span>
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Pills Row (Embedded flush inside capsule ends) */}
          <div className="flex justify-between items-center w-full">
            {/* Dragon Pill (Left) */}
            <div className="flex rounded-full overflow-hidden">
              {/* Back (Blue) */}
              <button
                onClick={() => handleWinnerClick("Dragon", DRAGON_ID, "Back")}
                disabled={isRunnerSuspended("WINNER", DRAGON_ID)}
                className="relative w-[70px] h-[70px] flex flex-col items-center justify-center rounded-l-full transition-all cursor-pointer"
                style={{
                  background: "#9fd2f6",
                  ...(isActive(winnerM?.marketId, DRAGON_ID, "Back")
                    ? activeShadowStyle
                    : {}),
                }}
              >
                <span className="text-[14px] font-bold text-black leading-tight">
                  {backOdds("WINNER", DRAGON_ID)}
                </span>
                <span className="text-[11px] font-bold text-black leading-tight">
                  {backSize("WINNER", DRAGON_ID)}
                </span>

                {isRunnerSuspended("WINNER", DRAGON_ID) && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/60 z-10 rounded-l-full">
                    <FaLock className="text-white text-[16px]" />
                  </div>
                )}
              </button>

              {/* Lay (Pink) */}
              <button
                onClick={() => handleWinnerClick("Dragon", DRAGON_ID, "Lay")}
                disabled={isRunnerSuspended("WINNER", DRAGON_ID)}
                className="relative w-[70px] h-[70px] flex flex-col items-center justify-center rounded-r-full transition-all cursor-pointer"
                style={{
                  background: "#f7c7d2",
                  ...(isActive(winnerM?.marketId, DRAGON_ID, "Lay")
                    ? activeShadowStyle
                    : {}),
                }}
              >
                <span className="text-[14px] font-bold text-black leading-tight">
                  {layOdds("WINNER", DRAGON_ID)}
                </span>
                <span className="text-[11px] font-bold text-black leading-tight">
                  {laySize("WINNER", DRAGON_ID)}
                </span>

                {isRunnerSuspended("WINNER", DRAGON_ID) && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/60 z-10 rounded-r-full">
                    <FaLock className="text-white text-[16px]" />
                  </div>
                )}
              </button>
            </div>

            {/* Tiger Pill (Right) */}
            <div className="flex rounded-full overflow-hidden">
              {/* Back (Blue) */}
              <button
                onClick={() => handleWinnerClick("Tiger", TIGER_ID, "Back")}
                disabled={isRunnerSuspended("WINNER", TIGER_ID)}
                className="relative w-[70px] h-[70px] flex flex-col items-center justify-center rounded-l-full transition-all cursor-pointer"
                style={{
                  background: "#9fd2f6",
                  ...(isActive(winnerM?.marketId, TIGER_ID, "Back")
                    ? activeShadowStyle
                    : {}),
                }}
              >
                <span className="text-[14px] font-bold text-black leading-tight">
                  {backOdds("WINNER", TIGER_ID)}
                </span>
                <span className="text-[11px] font-bold text-black leading-tight">
                  {backSize("WINNER", TIGER_ID)}
                </span>

                {isRunnerSuspended("WINNER", TIGER_ID) && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/60 z-10 rounded-l-full">
                    <FaLock className="text-white text-[16px]" />
                  </div>
                )}
              </button>

              {/* Lay (Pink) */}
              <button
                onClick={() => handleWinnerClick("Tiger", TIGER_ID, "Lay")}
                disabled={isRunnerSuspended("WINNER", TIGER_ID)}
                className="relative w-[70px] h-[70px] flex flex-col items-center justify-center rounded-r-full transition-all cursor-pointer"
                style={{
                  background: "#f7c7d2",
                  ...(isActive(winnerM?.marketId, TIGER_ID, "Lay")
                    ? activeShadowStyle
                    : {}),
                }}
              >
                <span className="text-[14px] font-bold text-black leading-tight">
                  {layOdds("WINNER", TIGER_ID)}
                </span>
                <span className="text-[11px] font-bold text-black leading-tight">
                  {laySize("WINNER", TIGER_ID)}
                </span>

                {isRunnerSuspended("WINNER", TIGER_ID) && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/60 z-10 rounded-r-full">
                    <FaLock className="text-white text-[16px]" />
                  </div>
                )}
              </button>
            </div>
          </div>
        </div>

        {isActiveIn(winnerM?.marketId) && renderPlaceBet()}
      </div>

      {/* =====================================================
          2. PAIR (TIE)
      ===================================================== */}
      <div className="mt-1">
        {(() => {
          const runnerSuspended = isRunnerSuspended("PAIR", TIE_ID);
          const isPairActive = isActive(pairM?.marketId, TIE_ID, "Back");
          return (
            <button
              onClick={() =>
                openBet(
                  {
                    label: "Pair (Tie)",
                    betType: "Back",
                    odds: backOdds("PAIR", TIE_ID),
                    marketId: pairM?.marketId,
                    market: "PAIR",
                    selectionId: TIE_ID,
                    min: pairM?.min,
                    max: pairM?.max,
                    runners: buildRunners(pairM),
                  },
                  runnerSuspended
                )
              }
              disabled={runnerSuspended}
              className="relative w-[95%] m-auto flex items-center justify-between px-5 py-5 rounded-[22px] overflow-hidden transition-all cursor-pointer"
              style={{
                background:
                  "linear-gradient(180deg, #14805e 0%, #184438 100%)",
                ...(isPairActive ? activeShadowStyle : {}),
              }}
            >
              <span
                className="text-[14px] text-black font-[100]"
                style={{ fontWeight: 100 }}
              >
                PAIR (TIE)
              </span>

              <span className="text-[16px] font-bold text-black">
                {backOdds("PAIR", TIE_ID)}
              </span>

              {runnerSuspended && (
                <div
                  className="absolute inset-0 flex items-center justify-center z-10"
                  style={{
                    position: "absolute",
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    height: "100%",
                    right: 0,
                    top: 0,
                    width: "100%",
                    background: "rgba(0, 0, 0, 0.6)",
                    color: "#fff",
                    zIndex: 10,
                  }}
                >
                  <FaLock className="text-white text-[18px]" />
                </div>
              )}
            </button>
          );
        })()}
        <PLBadge value={calcCombinedPL(pairM?.marketId, TIE_ID)} />
        {isActiveIn(pairM?.marketId) && renderPlaceBet()}
        <MinMaxRow min={pairM?.min} max={pairM?.max} />
      </div>

      {/* =====================================================
          3. DRAGON / TIGER TABS
      ===================================================== */}
      <div
        className="flex w-full mt-[1px]"
        style={{
          background: "linear-gradient(-180deg, #14805e 0, #184438 100%)",
        }}
      >
        <button
          onClick={() => {
            setActiveTab("DRAGON");
            setActiveKey(null);
            setActiveBet(null);
            setActiveBetPreview(null);
          }}
          className={`flex-1 py-2 text-center font-bold text-black text-[16px] transition-all border-r border-r-gray-200 ${activeTab === "DRAGON"
              ? "border-t-2 border-t-black"
              : "border-t-2 border-t-transparent"
            }`}
        >
          DRAGON
        </button>

        <button
          onClick={() => {
            setActiveTab("TIGER");
            setActiveKey(null);
            setActiveBet(null);
            setActiveBetPreview(null);
          }}
          className={`flex-1 py-2 text-center font-bold text-black text-[16px] transition-all ${activeTab === "TIGER"
              ? "border-t-2 border-t-black"
              : "border-t-2 border-t-transparent"
            }`}
        >
          TIGER
        </button>
      </div>

      {/* =====================================================
          4. DRAGON TAB CONTENT
      ===================================================== */}
      {activeTab === "DRAGON" && (
        <>
          <div className="mt-[15px]">
            <div className="flex gap-[8px]">
              {/* EVEN ODD */}
              <div className="w-1/2 bg-[#f1f5f8] py-1">
                <div className="flex">
                  <div className="flex-1 flex flex-col items-center">
                    <OddsAboveBtn
                      odds={backOdds("DRAGON ODD/EVEN", D_EVEN_ID)}
                      label="EVEN"
                      isActive={isActive(dragonOEM?.marketId, D_EVEN_ID)}
                      isSuspended={isRunnerSuspended(
                        "DRAGON ODD/EVEN",
                        D_EVEN_ID
                      )}
                      onClick={() =>
                        openBet(
                          {
                            label: "EVEN",
                            betType: "Back",
                            odds: backOdds("DRAGON ODD/EVEN", D_EVEN_ID),
                            marketId: dragonOEM?.marketId,
                            market: "DRAGON ODD/EVEN",
                            selectionId: D_EVEN_ID,
                            min: dragonOEM?.min,
                            max: dragonOEM?.max,
                            runners: buildRunners(dragonOEM),
                          },
                          false
                        )
                      }
                    />
                    <PLBadge
                      value={calcCombinedPL(dragonOEM?.marketId, D_EVEN_ID)}
                    />
                  </div>

                  <div className="flex-1 flex flex-col items-center">
                    <OddsAboveBtn
                      odds={backOdds("DRAGON ODD/EVEN", D_ODD_ID)}
                      label="ODD"
                      isActive={isActive(dragonOEM?.marketId, D_ODD_ID)}
                      isSuspended={isRunnerSuspended(
                        "DRAGON ODD/EVEN",
                        D_ODD_ID
                      )}
                      onClick={() =>
                        openBet(
                          {
                            label: "ODD",
                            betType: "Back",
                            odds: backOdds("DRAGON ODD/EVEN", D_ODD_ID),
                            marketId: dragonOEM?.marketId,
                            market: "DRAGON ODD/EVEN",
                            selectionId: D_ODD_ID,
                            min: dragonOEM?.min,
                            max: dragonOEM?.max,
                            runners: buildRunners(dragonOEM),
                          },
                          false
                        )
                      }
                    />
                    <PLBadge
                      value={calcCombinedPL(dragonOEM?.marketId, D_ODD_ID)}
                    />
                  </div>
                </div>

                <div className="text-center text-[11px] py-2">
                  Min:{dragonOEM?.min} Max:{dragonOEM?.max}
                </div>
              </div>

              {/* COLOR */}
              <div className="w-1/2 bg-[#f1f5f8] py-1">
                <div className="flex">
                  <div className="flex-1 flex flex-col items-center">
                    <OddsAboveBtn
                      odds={backOdds("DRAGON CARD COLOR", D_RED_ID)}
                      label="♦ ♥"
                      colorText="text-red-500"
                      isActive={isActive(dragonColorM?.marketId, D_RED_ID)}
                      isSuspended={isRunnerSuspended(
                        "DRAGON CARD COLOR",
                        D_RED_ID
                      )}
                      onClick={() =>
                        openBet(
                          {
                            label: "RED",
                            betType: "Back",
                            odds: backOdds("DRAGON CARD COLOR", D_RED_ID),
                            marketId: dragonColorM?.marketId,
                            market: "DRAGON CARD COLOR",
                            selectionId: D_RED_ID,
                            min: dragonColorM?.min,
                            max: dragonColorM?.max,
                            runners: buildRunners(dragonColorM),
                          },
                          false
                        )
                      }
                    />
                    <PLBadge
                      value={calcCombinedPL(dragonColorM?.marketId, D_RED_ID)}
                    />
                  </div>

                  <div className="flex-1 flex flex-col items-center">
                    <OddsAboveBtn
                      odds={backOdds("DRAGON CARD COLOR", D_BLACK_ID)}
                      label="♣ ♠"
                      isActive={isActive(dragonColorM?.marketId, D_BLACK_ID)}
                      isSuspended={isRunnerSuspended(
                        "DRAGON CARD COLOR",
                        D_BLACK_ID
                      )}
                      onClick={() =>
                        openBet(
                          {
                            label: "BLACK",
                            betType: "Back",
                            odds: backOdds("DRAGON CARD COLOR", D_BLACK_ID),
                            marketId: dragonColorM?.marketId,
                            market: "DRAGON CARD COLOR",
                            selectionId: D_BLACK_ID,
                            min: dragonColorM?.min,
                            max: dragonColorM?.max,
                            runners: buildRunners(dragonColorM),
                          },
                          false
                        )
                      }
                    />
                    <PLBadge
                      value={calcCombinedPL(dragonColorM?.marketId, D_BLACK_ID)}
                    />
                  </div>
                </div>

                <div className="text-center text-[11px] py-2">
                  Min:{dragonColorM?.min} Max:{dragonColorM?.max}
                </div>
              </div>
            </div>
          </div>

          {isActiveIn(dragonOEM?.marketId, dragonColorM?.marketId) &&
            renderPlaceBet()}
          <MinMaxRow min={dragonColorM?.min} max={dragonColorM?.max} halved />

          {/* DRAGON CARD SECTION */}
          {dragonCardM && (
            <div className="bg-[#eef2f5] mt-3 pb-3">
              <div className="grid grid-cols-3 items-center px-2 pt-2 pb-1">
                <span className="font-bold text-[13px] text-[#333] text-left">
                  DRAGON CARD
                </span>
                <span className="font-bold text-[14px] text-[#333] text-center">
                  {dragonCardM.runners?.[0]?.price?.back?.[0]?.price || "12"}
                </span>
                <div className="flex justify-end">
                  <IoInformationCircle className="text-[#444]" size={18} />
                </div>
              </div>

              <div className="flex flex-wrap justify-center items-center gap-x-[5px] gap-y-[20px] max-w-[420px] mx-auto px-1 pt-1 pb-3">
                {(dragonCardM.runners || []).map((runner) => {
                  const label =
                    dragonCardM.runnersName?.[runner.selectionId] ??
                    runner.selectionId;
                  const suspended = isRunnerSuspended(
                    "DRAGON CARD",
                    runner.selectionId
                  );
                  const isCardActive = isActive(
                    dragonCardM.marketId,
                    runner.selectionId,
                    "Back"
                  );
                  const cardOdds = backOdds(
                    "DRAGON CARD",
                    runner.selectionId
                  );

                  return (
                    <div
                      key={runner.selectionId}
                      className="flex flex-col items-center shrink-0"
                    >
                      <button
                        onClick={() =>
                          openBet(
                            {
                              label,
                              betType: "Back",
                              odds: cardOdds,
                              marketId: dragonCardM.marketId,
                              market: "DRAGON CARD",
                              selectionId: runner.selectionId,
                              min: dragonCardM.min,
                              max: dragonCardM.max,
                              runners: buildRunners(dragonCardM),
                            },
                            suspended
                          )
                        }
                        disabled={suspended}
                        className="relative flex flex-col items-center justify-center cursor-pointer"
                      >
                        <img
                          src={`/cards/${label}.webp`}
                          alt={label}
                          className="w-[36px] h-[50px] sm:w-[40px] sm:h-[55px] pointer-events-none"
                        />
                        {suspended && (
                          <div className="absolute top-0 right-0 w-full h-full bg-[rgba(0,0,0,0.6)] text-white text-[18px] flex items-center justify-center z-10">
                            <FaLock size={18} />
                          </div>
                        )}
                      </button>
                      <PLBadge
                        value={calcCombinedPL(
                          dragonCardM.marketId,
                          runner.selectionId
                        )}
                        isCard
                      />
                    </div>
                  );
                })}
              </div>

              {isActiveIn(dragonCardM.marketId) && renderPlaceBet()}
            </div>
          )}
        </>
      )}

      {/* =====================================================
          5. TIGER TAB CONTENT
      ===================================================== */}
      {activeTab === "TIGER" && (
        <>
          <div className="mt-[15px]">
            <div className="flex gap-[8px]">
              {/* EVEN ODD */}
              <div className="w-1/2 bg-[#f1f5f8] py-1">
                <div className="flex">
                  <div className="flex-1 flex flex-col items-center">
                    <OddsAboveBtn
                      odds={backOdds("TIGER ODD/EVEN", T_EVEN_ID)}
                      label="EVEN"
                      isActive={isActive(tigerOEM?.marketId, T_EVEN_ID)}
                      isSuspended={isRunnerSuspended(
                        "TIGER ODD/EVEN",
                        T_EVEN_ID
                      )}
                      onClick={() =>
                        openBet(
                          {
                            label: "EVEN",
                            betType: "Back",
                            odds: backOdds("TIGER ODD/EVEN", T_EVEN_ID),
                            marketId: tigerOEM?.marketId,
                            market: "TIGER ODD/EVEN",
                            selectionId: T_EVEN_ID,
                            min: tigerOEM?.min,
                            max: tigerOEM?.max,
                            runners: buildRunners(tigerOEM),
                          },
                          false
                        )
                      }
                    />
                    <PLBadge
                      value={calcCombinedPL(tigerOEM?.marketId, T_EVEN_ID)}
                    />
                  </div>

                  <div className="flex-1 flex flex-col items-center">
                    <OddsAboveBtn
                      odds={backOdds("TIGER ODD/EVEN", T_ODD_ID)}
                      label="ODD"
                      isActive={isActive(tigerOEM?.marketId, T_ODD_ID)}
                      isSuspended={isRunnerSuspended(
                        "TIGER ODD/EVEN",
                        T_ODD_ID
                      )}
                      onClick={() =>
                        openBet(
                          {
                            label: "ODD",
                            betType: "Back",
                            odds: backOdds("TIGER ODD/EVEN", T_ODD_ID),
                            marketId: tigerOEM?.marketId,
                            market: "TIGER ODD/EVEN",
                            selectionId: T_ODD_ID,
                            min: tigerOEM?.min,
                            max: tigerOEM?.max,
                            runners: buildRunners(tigerOEM),
                          },
                          false
                        )
                      }
                    />
                    <PLBadge
                      value={calcCombinedPL(tigerOEM?.marketId, T_ODD_ID)}
                    />
                  </div>
                </div>

                <div className="text-center text-[11px] py-2">
                  Min:{tigerOEM?.min} Max:{tigerOEM?.max}
                </div>
              </div>

              {/* COLOR */}
              <div className="w-1/2 bg-[#f1f5f8] py-1">
                <div className="flex">
                  <div className="flex-1 flex flex-col items-center">
                    <OddsAboveBtn
                      odds={backOdds("TIGER CARD COLOR", T_RED_ID)}
                      label="♦ ♥"
                      colorText="text-red-500"
                      isActive={isActive(tigerColorM?.marketId, T_RED_ID)}
                      isSuspended={isRunnerSuspended(
                        "TIGER CARD COLOR",
                        T_RED_ID
                      )}
                      onClick={() =>
                        openBet(
                          {
                            label: "RED",
                            betType: "Back",
                            odds: backOdds("TIGER CARD COLOR", T_RED_ID),
                            marketId: tigerColorM?.marketId,
                            market: "TIGER CARD COLOR",
                            selectionId: T_RED_ID,
                            min: tigerColorM?.min,
                            max: tigerColorM?.max,
                            runners: buildRunners(tigerColorM),
                          },
                          false
                        )
                      }
                    />
                    <PLBadge
                      value={calcCombinedPL(tigerColorM?.marketId, T_RED_ID)}
                    />
                  </div>

                  <div className="flex-1 flex flex-col items-center">
                    <OddsAboveBtn
                      odds={backOdds("TIGER CARD COLOR", T_BLACK_ID)}
                      label="♣ ♠"
                      isActive={isActive(tigerColorM?.marketId, T_BLACK_ID)}
                      isSuspended={isRunnerSuspended(
                        "TIGER CARD COLOR",
                        T_BLACK_ID
                      )}
                      onClick={() =>
                        openBet(
                          {
                            label: "BLACK",
                            betType: "Back",
                            odds: backOdds("TIGER CARD COLOR", T_BLACK_ID),
                            marketId: tigerColorM?.marketId,
                            market: "TIGER CARD COLOR",
                            selectionId: T_BLACK_ID,
                            min: tigerColorM?.min,
                            max: tigerColorM?.max,
                            runners: buildRunners(tigerColorM),
                          },
                          false
                        )
                      }
                    />
                    <PLBadge
                      value={calcCombinedPL(tigerColorM?.marketId, T_BLACK_ID)}
                    />
                  </div>
                </div>

                <div className="text-center text-[11px] py-2">
                  Min:{tigerColorM?.min} Max:{tigerColorM?.max}
                </div>
              </div>
            </div>
          </div>

          {isActiveIn(tigerOEM?.marketId, tigerColorM?.marketId) &&
            renderPlaceBet()}
          <MinMaxRow min={tigerColorM?.min} max={tigerColorM?.max} halved />

          {/* TIGER CARD SECTION */}
          {tigerCardM && (
            <div className="bg-[#eef2f5] mt-3 pb-3">
              <div className="grid grid-cols-3 items-center px-2 pt-2 pb-1">
                <span className="font-bold text-[13px] text-[#333] text-left">
                  TIGER CARD
                </span>
                <span className="font-bold text-[14px] text-[#333] text-center">
                  {tigerCardM.runners?.[0]?.price?.back?.[0]?.price || "12"}
                </span>
                <div className="flex justify-end">
                  <IoInformationCircle className="text-[#444]" size={18} />
                </div>
              </div>

              <div className="flex flex-wrap justify-center items-center gap-x-[5px] gap-y-[20px] max-w-[420px] mx-auto px-1 pt-1 pb-3">
                {(tigerCardM.runners || []).map((runner) => {
                  const label =
                    tigerCardM.runnersName?.[runner.selectionId] ??
                    runner.selectionId;
                  const suspended = isRunnerSuspended(
                    "TIGER CARD",
                    runner.selectionId
                  );
                  const isCardActive = isActive(
                    tigerCardM.marketId,
                    runner.selectionId,
                    "Back"
                  );
                  const cardOdds = backOdds(
                    "TIGER CARD",
                    runner.selectionId
                  );

                  return (
                    <div
                      key={runner.selectionId}
                      className="flex flex-col items-center shrink-0"
                    >
                      <button
                        onClick={() =>
                          openBet(
                            {
                              label,
                              betType: "Back",
                              odds: cardOdds,
                              marketId: tigerCardM.marketId,
                              market: "TIGER CARD",
                              selectionId: runner.selectionId,
                              min: tigerCardM.min,
                              max: tigerCardM.max,
                              runners: buildRunners(tigerCardM),
                            },
                            suspended
                          )
                        }
                        disabled={suspended}
                        className="relative flex flex-col items-center justify-center cursor-pointer"
                      >
                        <img
                          src={`/cards/${label}.webp`}
                          alt={label}
                          className="w-[36px] h-[50px] sm:w-[40px] sm:h-[55px] pointer-events-none"
                        />
                        {suspended && (
                          <div className="absolute top-0 right-0 w-full h-full bg-[rgba(0,0,0,0.6)] text-white text-[18px] flex items-center justify-center z-10">
                            <FaLock size={18} />
                          </div>
                        )}
                      </button>
                      <PLBadge
                        value={calcCombinedPL(
                          tigerCardM.marketId,
                          runner.selectionId
                        )}
                        isCard
                      />
                    </div>
                  );
                })}
              </div>

              {isActiveIn(tigerCardM.marketId) && renderPlaceBet()}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default FullMarketCard990021;
