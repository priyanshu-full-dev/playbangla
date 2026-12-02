import React, { useState, useCallback, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import PlaceBet from "../../AuraPlaceBet";
import { handleOpenPlaceBet } from "../../../redux/slices/placeBetSlice";
import { FaLock } from "react-icons/fa";

/* ---------- static lookups ---------- */

const SUIT_META = {
  SPADES: { symbol: "\u2660", color: "#1a1a1a" },
  HEARTS: { symbol: "\u2665", color: "#c0392b" },
  DIAMONDS: { symbol: "\u2666", color: "#c0392b" },
  CLUBS: { symbol: "\u2663", color: "#1a1a1a" },
};

const RANK_ORDER = [
  "A",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "10",
  "J",
  "Q",
  "K",
];
const SUIT_ORDER = ["SPADES", "HEARTS", "DIAMONDS", "CLUBS"];

/* ---------- helpers ---------- */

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

const getRunner = (market, selectionId) =>
  market?.runners?.find((r) => String(r.selectionId) === String(selectionId));

const buildOption = (market, selectionId, label) => {
  const runner = getRunner(market, selectionId);
  return {
    selectionId,
    label,
    marketId: market?.marketId,
    virtualMarketId: `${market?.marketId}_${selectionId}`,
    marketName: market?.marketName,
    odds: runner?.price?.back?.[0]?.price ?? (market?.marketName === "LUCKY CARD" ? 12 : 1.98),
    value: runner?.price?.back?.[0]?.size ?? 0,
    gstatus: runner?.status,
  };
};

const findIdByName = (market, name) =>
  market
    ? Object.keys(market.runnersName || {}).find(
      (k) => market.runnersName[k] === name
    )
    : null;

/* ---------- component ---------- */

const FullMarketCardAndarBahar990025 = ({
  title = "JOKER TEEN PATTI",
  data,
  gameId = "99.0025",
  eventNames = "JOKER TEEN PATTI",
}) => {
  const dispatch = useDispatch();
  const placedBets = useSelector((state) => state.account.bets) || [];

  const [activeOption, setActiveOption] = useState(null);
  const [activeBetPreview, setActiveBetPreview] = useState(null);

  const roundId = data?.roundId;
  const isRoundSuspended = data?.status === "SUSPEND";
  const marketArr = data?.marketArr || [];

  const winnerMkt = marketArr.find((m) => m.marketName === "WINNER");
  const sideMkt = marketArr.find((m) => m.marketName === "SIDE BET");
  const oddEvenMkt = marketArr.find((m) => m.marketName === "ODD/EVEN");
  const suitMkt = marketArr.find((m) => m.marketName === "CARD SUIT");
  const luckyMkt = marketArr.find((m) => m.marketName === "LUCKY CARD");

  const groupA = [
    sideMkt &&
    buildOption(sideMkt, sideMkt.runners?.[0]?.selectionId, "SIDE BET A"),
    winnerMkt &&
    buildOption(winnerMkt, winnerMkt.runners?.[0]?.selectionId, "1st BET A"),
    winnerMkt &&
    buildOption(winnerMkt, winnerMkt.runners?.[2]?.selectionId, "2st BET A"),
  ].filter(Boolean);

  const groupB = [
    sideMkt &&
    buildOption(sideMkt, sideMkt.runners?.[1]?.selectionId, "SIDE BET B"),
    winnerMkt &&
    buildOption(winnerMkt, winnerMkt.runners?.[1]?.selectionId, "1st BET B"),
    winnerMkt &&
    buildOption(winnerMkt, winnerMkt.runners?.[3]?.selectionId, "2st BET B"),
  ].filter(Boolean);

  const oddEvenList = oddEvenMkt
    ? ["ODD", "EVEN"]
      .map(
        (name) =>
          findIdByName(oddEvenMkt, name) &&
          buildOption(oddEvenMkt, findIdByName(oddEvenMkt, name), name)
      )
      .filter(Boolean)
    : [];

  const suitList = suitMkt
    ? SUIT_ORDER.map(
      (name) =>
        findIdByName(suitMkt, name) &&
        buildOption(suitMkt, findIdByName(suitMkt, name), name)
    ).filter(Boolean)
    : [];

  const luckyList = luckyMkt
    ? RANK_ORDER.map(
      (rank) =>
        findIdByName(luckyMkt, rank) &&
        buildOption(luckyMkt, findIdByName(luckyMkt, rank), rank)
    ).filter(Boolean)
    : [];

  const luckyTop = luckyList.slice(0, 9);
  const luckyBottom = luckyList.slice(9, 13);

  useEffect(() => {
    if (isRoundSuspended && activeOption) {
      setActiveOption(null);
      setActiveBetPreview(null);
    }
  }, [isRoundSuspended, activeOption]);

  /* ---- Combined P/L with Live Bet Preview ---- */
  const calcOptionPL = useCallback(
    (opt) => {
      if (!opt?.marketId) return { total: 0, isProfit: false, isLoss: false, hasValue: false, amount: 0 };

      // 1. Placed bets
      const isRowMarket =
        opt.marketName === "WINNER" || opt.marketName === "SIDE BET";
      const matchMarketId = isRowMarket ? opt.virtualMarketId : opt.marketId;
      const filtered = placedBets.filter(
        (pb) =>
          String(pb.roundId) === String(roundId) &&
          (String(pb.marketId) === String(matchMarketId) || String(pb.marketId) === String(opt.marketId)) &&
          String(pb.matchId) === String(gameId)
      );
      const own = filtered.filter(
        (fb) => String(fb.selectionId) === String(opt.selectionId)
      );
      const others = filtered.filter(
        (fb) => String(fb.selectionId) !== String(opt.selectionId)
      );

      let placedTotal =
        own.reduce(
          (acc, fb) =>
            acc +
            (fb.type === "Back"
              ? Number(fb.favourMargin || 0)
              : -Number(fb.againstMargin || 0)),
          0
        ) +
        others.reduce(
          (acc, fb) =>
            acc +
            (fb.type === "Back"
              ? -Number(fb.againstMargin || 0)
              : Number(fb.favourMargin || 0)),
          0
        );

      // 2. Active Preview Delta
      let previewDelta = 0;
      let hasPreview = false;

      if (activeBetPreview && activeOption) {
        const isSameMarket =
          String(activeOption.marketId) === String(opt.marketId) ||
          String(activeOption._effectiveMarketId) === String(opt.marketId) ||
          String(activeOption.marketName) === String(opt.marketName);

        if (isSameMarket) {
          const isThisRunner =
            String(activeOption.selectionId) === String(opt.selectionId);
          const isBack = (activeBetPreview.type || "Back") === "Back";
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
      }

      const total = hasPreview ? placedTotal + previewDelta : placedTotal;
      return {
        total,
        isProfit: total > 0,
        isLoss: total < 0,
        hasValue: placedTotal !== 0 || hasPreview,
        amount: Math.abs(total),
      };
    },
    [placedBets, roundId, gameId, activeBetPreview, activeOption]
  );

  const handleCellClick = (opt, market) => {
    if (isRoundSuspended || opt.gstatus === "SUSPEND") return;
    if (!opt.odds || Number(opt.odds) <= 0) return;

    const runners = (market?.runners || []).map((r, idx) => ({
      sid: r.selectionId,
      selectionId: r.selectionId,
      sectionId: r.selectionId,
      name: market.runnersName?.[r.selectionId] || r.runnerName || r.name,
      odds: r.price?.back?.[0]?.price ?? (market?.marketName === "LUCKY CARD" ? 12 : 1.98),
      value: r.price?.back?.[0]?.size ?? 0,
      index: idx,
    }));

    const isRowMarket =
      market?.marketName === "WINNER" || market?.marketName === "SIDE BET";
    const effectiveMarketId = isRowMarket ? opt.virtualMarketId : opt.marketId;

    setActiveOption({
      ...opt,
      betType: "Back",
      _market: market,
      _runners: runners,
      _uniqueKey: `${opt.marketId}_${opt.selectionId}`,
      _effectiveMarketId: effectiveMarketId,
    });
    setActiveBetPreview(null);

    dispatch(
      handleOpenPlaceBet({
        sportName: "Casino",
        sportId: 1000,
        competitionId: effectiveMarketId,
        marketId: effectiveMarketId,
        market: market?.marketName,
        markettype: "Casino",
        selectionId: opt.selectionId,
        betBoxBgColor: "#72bbef",
        betType: "Back",
        eventId: gameId,
        runners,
      })
    );
  };

  /* ---------- presentational pieces ---------- */

  const PnLLabel = ({ pl }) => {
    if (!pl || !pl.hasValue || pl.total === 0) {
      return <span className="text-black text-[12px]">0</span>;
    }
    const { isProfit, amount } = pl;
    return (
      <span
        className={
          isProfit
            ? "text-green-600 text-[12px] font-bold whitespace-nowrap"
            : "text-red-600 text-[12px] font-bold whitespace-nowrap"
        }
      >
        {isProfit ? "P :  " : "L : -"}
        {formatNumber(amount)}
      </span>
    );
  };

  const CardPnLLabel = ({ pl }) => {
    if (!pl || !pl.hasValue || pl.total === 0) {
      return <span className="text-black text-[12px]">0</span>;
    }
    const { isProfit, amount } = pl;
    return (
      <span
        className={
          isProfit
            ? "text-green-600 text-[11px] font-bold whitespace-nowrap"
            : "text-red-600 text-[11px] font-bold whitespace-nowrap"
        }
      >
        {isProfit ? formatCardPL(amount) : `-${formatCardPL(amount)}`}
      </span>
    );
  };

  const SingleBox = ({ opt, market }) => {
    const pl = calcOptionPL(opt);
    const isActive =
      activeOption?._uniqueKey === `${opt.marketId}_${opt.selectionId}`;
    const suspended = isRoundSuspended || opt.gstatus === "SUSPEND";
    const isSide = opt.label?.includes("SIDE");
    const textColorClass = isActive || !isSide ? "text-white" : "text-black";

    return (
      <div
        className={`flex flex-col items-center min-w-0 ${isSide ? "flex-[0.8] max-w-[100px]" : "flex-1"
          }`}
      >
        <div
          onClick={() => handleCellClick(opt, market)}
          className={`relative w-full p-2 rounded-[8px] flex flex-col items-center justify-center cursor-pointer border-[3px] border-[#ff0]`}
          style={{
            background: isActive
              ? "#f4496d"
              : isSide
                ? ""
                : "linear-gradient(180deg,#086cb8,#086cb8)",
            boxShadow: isActive ? "inset 0 1px 3px #00000080" : "none",
          }}
        >
          <span className={`text-[12px] truncate px-1 ${textColorClass}`}>
            {opt.label}
          </span>
          <span className={`text-[12px] mt-0.5 ${textColorClass}`}>
            {opt.odds}
          </span>
          {suspended && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/10">
              <div className="bg-[#00000099] h-full w-full flex justify-center items-center p-1.5">
                <FaLock size={18} color="white" />
              </div>
            </div>
          )}
        </div>
        <div className="text-[12px] mt-1 h-[18px] flex items-center justify-center">
          <PnLLabel pl={pl} />
        </div>
      </div>
    );
  };

  const SplitBox = ({ opt, market, display }) => {
    const pl = calcOptionPL(opt);
    const isActive =
      activeOption?._uniqueKey === `${opt.marketId}_${opt.selectionId}`;
    const suspended = isRoundSuspended || opt.gstatus === "SUSPEND";
    const textColorClass = isActive ? "text-white" : "text-black";

    return (
      <div className="flex flex-col items-center flex-1 min-w-0">
        <div
          onClick={() => handleCellClick(opt, market)}
          className="w-full cursor-pointer overflow-hidden"
        >
          <div className="h-[35px] flex items-center justify-center">
            {display}
          </div>
          <div
            className="relative h-[34px] flex items-center justify-center"
            style={{
              background: isActive
                ? "#f4496d"
                : "linear-gradient(180deg,#72bbef,#72bbef)",
              boxShadow: isActive ? "inset 0 1px 3px #00000080" : "none",
            }}
          >
            <span className={`font-bold text-[14px] ${textColorClass}`}>
              {opt.odds}
            </span>
            {suspended && (
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="bg-[#00000099] h-full w-full flex justify-center items-center p-1.5">
                  <FaLock size={18} color="white" />
                </div>
              </div>
            )}
          </div>
        </div>
        <div className="text-[12px] mt-1 h-[18px] flex items-center justify-center">
          <PnLLabel pl={pl} />
        </div>
      </div>
    );
  };

  const LuckyBox = ({ opt }) => {
    const pl = calcOptionPL(opt);
    const isActive =
      activeOption?._uniqueKey === `${opt.marketId}_${opt.selectionId}`;
    const suspended = isRoundSuspended || opt.gstatus === "SUSPEND";

    return (
      <div className="flex flex-col items-center shrink-0">
        <div
          onClick={() => handleCellClick(opt, luckyMkt)}
          className="relative w-full rounded flex flex-col items-center justify-center cursor-pointer"
          style={{
            background: isActive
              ? "#1a8ee1"
              : "linear-gradient(180deg,#8a7d6e,#6b6055)",
          }}
        >
          <img
            className="w-[34px] h-[45px]"
            src={`/cards/${opt.label}.webp`}
            alt=""
          />
          {suspended && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="bg-[#00000099] h-full w-full flex justify-center items-center p-1.5">
                <FaLock size={18} color="white" />
              </div>
            </div>
          )}
        </div>
        <div className="text-[12px] mt-1">
          <CardPnLLabel pl={pl} />
        </div>
      </div>
    );
  };

  /* ---- inline PlaceBet helper ---- */
  const isActiveIn = (...ids) =>
    activeOption &&
    ids.some((id) => id && String(activeOption.marketId) === String(id));

  const renderPlaceBet = () =>
    activeOption ? (
      <PlaceBet
        sportName="Casino"
        sportId={1000}
        competitionId={activeOption._effectiveMarketId || activeOption.marketId}
        marketId={activeOption._effectiveMarketId || activeOption.marketId}
        market={activeOption._market?.marketName}
        markettype="Casino"
        selectionId={activeOption.selectionId}
        selection={activeOption.label}
        selectedOdds={activeOption.odds}
        betBoxBgColor="#72bbef"
        betType="Back"
        setActiveBet={setActiveBetPreview}
        setActiveOption={setActiveOption}
        setActiveIndex={(val) => {
          if (!val) {
            setActiveOption(null);
            setActiveBetPreview(null);
          }
        }}
        eventNames={eventNames}
        eventId={gameId}
        runners={activeOption._runners}
        mid={roundId}
        min={activeOption._market?.min}
        max={activeOption._market?.max}
        disableOdds={true}
      />
    ) : null;

  /* ---------- render ---------- */

  return (
    <div className="w-full border-x border-[#ccc] relative bg-[#ededed] flex flex-col gap-[8px]">
      {/* Section 1: A & B groups */}
      <div className="bg-[#ddd] pb-2">
        {/* Row 1: A group */}
        <div className="px-1 pt-1">
          <div className="flex gap-2 items-center">
            <span className="text-[20px] px-2.5 -mt-6">A</span>
            {groupA.map((opt) => (
              <SingleBox
                key={`${opt.marketId}-${opt.selectionId}`}
                opt={opt}
                market={opt.label.includes("SIDE") ? sideMkt : winnerMkt}
              />
            ))}
            <span className="text-[20px] px-2.5 -mt-6">A</span>
          </div>
        </div>
        {/* PlaceBet for Row A */}
        {activeOption &&
          groupA.some(
            (o) =>
              o._uniqueKey === activeOption._uniqueKey ||
              `${o.marketId}_${o.selectionId}` === activeOption._uniqueKey
          ) &&
          renderPlaceBet()}

        {/* Row 1: B group */}
        <div className="px-1 pt-1">
          <div className="flex items-center gap-2">
            <span className="text-[20px] px-2.5 -mt-6">B</span>
            {groupB.map((opt) => (
              <SingleBox
                key={`${opt.marketId}-${opt.selectionId}`}
                opt={opt}
                market={opt.label.includes("SIDE") ? sideMkt : winnerMkt}
              />
            ))}
            <span className="text-[20px] px-2.5 -mt-6">B</span>
          </div>
        </div>
        {/* PlaceBet for Row B */}
        {activeOption &&
          groupB.some(
            (o) => `${o.marketId}_${o.selectionId}` === activeOption._uniqueKey
          ) &&
          renderPlaceBet()}
      </div>

      {/* Section 2: ODD/EVEN & CARD SUIT */}
      <div className="bg-[#ddd] py-1">
        {/* Row 2a: ODD/EVEN */}
        <div className="flex flex-1 px-4 py-2 gap-6">
          {oddEvenList.map((opt) => (
            <SplitBox
              key={opt.selectionId}
              opt={opt}
              market={oddEvenMkt}
              display={<span className="font-bold text-[18px]">{opt.label}</span>}
            />
          ))}
        </div>
        {isActiveIn(oddEvenMkt?.marketId) && renderPlaceBet()}

        {/* Row 2b: CARD SUIT */}
        <div className="flex flex-1 px-4 py-2 gap-6">
          {suitList.map((opt) => (
            <SplitBox
              key={opt.selectionId}
              opt={opt}
              market={suitMkt}
              display={
                <span
                  className="text-[26px]"
                  style={{ color: SUIT_META[opt.label]?.color }}
                >
                  {SUIT_META[opt.label]?.symbol}
                </span>
              }
            />
          ))}
        </div>
        {isActiveIn(suitMkt?.marketId) && renderPlaceBet()}
      </div>

      {/* Section 3: LUCKY CARD */}
      <div className="px-4 py-2 bg-[#ddd]">
        {luckyList[0] && (
          <p className="text-center font-bold text-[14px] mb-1">
            {luckyList[0].odds}
          </p>
        )}
        <div className="flex flex-wrap justify-center gap-1 pb-1">
          {luckyList.map((opt) => (
            <LuckyBox key={opt.selectionId} opt={opt} />
          ))}
        </div>
      </div>
      {isActiveIn(luckyMkt?.marketId) && renderPlaceBet()}
    </div>
  );
};

export default FullMarketCardAndarBahar990025;
