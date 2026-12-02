/* eslint-disable react/prop-types */
import { useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { FaLock } from "react-icons/fa";
import PlaceBet from "../../AuraPlaceBet";
import { handleOpenPlaceBet } from "../../../redux/slices/placeBetSlice";

const CASINO_WAR_ROWS = [
  { key: "WINNER", label: "WINNER", group: "winner", defaultOdds: 1.98, aliases: ["WINNER", "WIN"] },
  { key: "BLACK", label: "BLACK", group: "color", defaultOdds: 1.97, aliases: ["BLACK"] },
  { key: "RED", label: "RED", group: "color", defaultOdds: 1.97, aliases: ["RED"] },
  { key: "ODD", label: "ODD", group: "parity", defaultOdds: 1.83, aliases: ["ODD"] },
  { key: "EVEN", label: "EVEN", group: "parity", defaultOdds: 2.12, aliases: ["EVEN"] },
  { key: "SPADE", label: "SPADE", group: "suit", defaultOdds: 3.85, aliases: ["SPADE", "SPADES"] },
  { key: "CLUB", label: "CLUB", group: "suit", defaultOdds: 3.85, aliases: ["CLUB", "CLUBS"] },
  { key: "HEART", label: "HEART", group: "suit", defaultOdds: 3.85, aliases: ["HEART", "HEARTS"] },
  { key: "DIAMOND", label: "DIAMOND", group: "suit", defaultOdds: 3.85, aliases: ["DIAMOND", "DIAMONDS"] },
];

const SUIT_CONFIG = {
  SPADE: { symbol: "♠", colorClass: "text-black" },
  CLUB: { symbol: "♣", colorClass: "text-black" },
  HEART: { symbol: "♥", colorClass: "text-[#e11d1d]" },
  DIAMOND: { symbol: "♦", colorClass: "text-[#e11d1d]" },
};

const norm = (val) => String(val ?? "").toUpperCase().trim();

const formatPL = (val) => {
  const abs = Math.abs(Number(val) || 0);
  if (abs === 0) return "0";
  if (abs >= 1000) {
    const k = abs / 1000;
    return Number.isInteger(k) ? `${k}k` : `${k.toFixed(1)}k`;
  }
  return Number.isInteger(abs) ? `${abs}` : abs.toFixed(1);
};

const getRunnerName = (market, runner) => {
  const sid = runner?.selectionId ?? runner?.sid ?? runner?.sectionId;
  return (
    (sid !== undefined && market?.runnersName?.[sid]) ||
    runner?.runnerName ||
    runner?.name ||
    runner?.nat ||
    runner?.nation ||
    ""
  );
};

const nameHasPlayerNum = (nameStr, playerNum) => {
  const u = norm(nameStr);
  const n = String(playerNum);
  return (
    new RegExp(`(^|[^0-9])${n}([^0-9]|$)`).test(u) ||
    u.includes(`PLAYER ${n}`) ||
    u.includes(`PLAYER_${n}`) ||
    u.includes(`P${n}`) ||
    u.includes(`HAND ${n}`)
  );
};

const nameMatchesRow = (nameStr, rowDef) => {
  const u = norm(nameStr);
  return rowDef.aliases.some((alias) => new RegExp(`\\b${alias}\\b`).test(u));
};

const extractOddsAndSize = (runner, defaultOdds) => {
  const rawPrice =
    runner?.price?.back?.[0]?.price ??
    runner?.back?.[0]?.price ??
    runner?.back?.[0]?.odds ??
    runner?.b1 ??
    runner?.odds ??
    runner?.rate ??
    null;

  const numPrice = Number(rawPrice);
  const odds =
    rawPrice !== null && rawPrice !== undefined && Number.isFinite(numPrice) && numPrice > 0
      ? numPrice
      : defaultOdds;

  const rawSize =
    runner?.price?.back?.[0]?.size ??
    runner?.back?.[0]?.size ??
    runner?.back?.[0]?.value ??
    runner?.bs1 ??
    runner?.value ??
    null;

  const size =
    rawSize !== null && rawSize !== undefined && Number(rawSize) > 0
      ? rawSize
      : 1000000;

  return { odds, size };
};

const isRunnerClosed = (runner, market, isGlobalSuspended) => {
  if (isGlobalSuspended || !runner) return true;
  const mStatus = norm(market?.status);
  const rStatus = norm(runner?.status || runner?.gstatus);
  if (["SUSPEND", "SUSPENDED", "CLOSED", "LOCKED", "0"].includes(mStatus)) return true;
  if (["SUSPEND", "SUSPENDED", "CLOSED", "LOCKED", "0"].includes(rStatus)) return true;
  return false;
};

const formatMarketRunners = (market) => {
  if (!market || !Array.isArray(market.runners)) return [];
  return market.runners.map((r, index) => {
    const sid = r.selectionId ?? r.sid ?? r.sectionId ?? index;
    const { odds, size } = extractOddsAndSize(r, 0);
    return {
      sid,
      selectionId: sid,
      sectionId: sid,
      name: getRunnerName(market, r) || `Runner ${index + 1}`,
      odds,
      value: size,
      index,
    };
  });
};

const OddsButton = ({
  odds,
  size,
  closed,
  isSelected,
  pl,
  onClick,
  className = "w-[104px] sm:w-[120px] h-[44px]",
}) => (
  <div className="flex flex-col items-center">
    <button
      type="button"
      onClick={onClick}
      disabled={closed}
      className={`relative rounded-[6px] shadow-[0_3px_6px_rgba(0,0,0,0.28)] flex flex-col items-center justify-center transition-all ${className} ${
        closed
          ? "bg-[#576875] cursor-not-allowed"
          : isSelected
            ? "bg-[#5eb7f5] ring-2 ring-[#0f172a] cursor-pointer"
            : "bg-[#8ad1ff] hover:bg-[#72c3fa] cursor-pointer"
      }`}
    >
      <span className="text-[14px] font-bold text-[#0f172a] leading-tight">
        {Number(odds).toFixed(2).replace(/\.00$/, "")}
      </span>
      <span className="text-[11px] font-normal text-[#111827] leading-tight">
        {size}
      </span>
      {closed && (
        <span className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <FaLock className="text-white text-[18px] drop-shadow" />
        </span>
      )}
    </button>
    {pl?.hasValue && (
      <span
        className={`text-[11px] font-bold mt-1 leading-none ${
          pl.total >= 0 ? "text-green-600" : "text-red-600"
        }`}
      >
        {pl.total >= 0 ? `P: ${formatPL(pl.total)}` : `L: -${formatPL(pl.total)}`}
      </span>
    )}
  </div>
);

const SuitButton = ({ suitKey, closed, isSelected, pl, onClick }) => {
  const { symbol, colorClass } = SUIT_CONFIG[suitKey];
  return (
    <div className="flex flex-col items-center">
      <button
        type="button"
        onClick={onClick}
        disabled={closed}
        className={`relative w-[64px] sm:w-[82px] h-[46px] rounded-[6px] shadow-[0_3px_6px_rgba(0,0,0,0.28)] flex items-center justify-center transition-all ${
          closed
            ? "bg-[#506270] cursor-not-allowed"
            : isSelected
              ? "bg-[#5eb7f5] ring-2 ring-[#0f172a] cursor-pointer"
              : "bg-[#8ad1ff] hover:bg-[#72c3fa] cursor-pointer"
        }`}
      >
        <span className={`text-[24px] leading-none ${closed ? "opacity-75" : ""} ${colorClass}`}>
          {symbol}
        </span>
        {closed && (
          <span className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <FaLock className="text-white text-[16px] drop-shadow" />
          </span>
        )}
      </button>
      {pl?.hasValue && (
        <span
          className={`text-[10px] font-bold mt-1 leading-none ${
            pl.total >= 0 ? "text-green-600" : "text-red-600"
          }`}
        >
          {pl.total >= 0 ? `P: ${formatPL(pl.total)}` : `L: -${formatPL(pl.total)}`}
        </span>
      )}
    </div>
  );
};

const FullMarketCard990027 = ({
  marketArr = [],
  t2 = [],
  eventId = "99.0027",
  eventNames = "CASINO WAR",
  isSuspended = false,
  roundId = "",
  selectedPlayer = 1,
}) => {
  const dispatch = useDispatch();
  const rawPlacedBets = useSelector((state) => state.account.bets);
  const placedBets = useMemo(() => rawPlacedBets || [], [rawPlacedBets]);

  const [activeOption, setActiveOption] = useState(null);
  const [activeBetPreview, setActiveBetPreview] = useState(null);

  const clearSelection = useCallback(() => {
    setActiveOption(null);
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
  }, [dispatch]);

  useEffect(() => {
    if (isSuspended && activeOption) {
      clearSelection();
    }
  }, [isSuspended, activeOption, clearSelection]);

  useEffect(() => {
    if (
      activeOption &&
      ((activeOption.mid && roundId && activeOption.mid !== roundId) ||
        Number(activeOption.playerNum) !== Number(selectedPlayer))
    ) {
      clearSelection();
    }
  }, [roundId, selectedPlayer, activeOption, clearSelection]);

  const resolveCell = useCallback(
    (rowKey) => {
      const rowIdx = CASINO_WAR_ROWS.findIndex((r) => r.key === rowKey);
      const rowDef = CASINO_WAR_ROWS[rowIdx];
      const playerNum = Number(selectedPlayer) || 1;
      const markets = Array.isArray(marketArr) ? marketArr : [];

      if (!rowDef) return { market: null, runner: null, isCategoryScoped: true, rowDef: {} };

      // 1. Per-category markets ("WINNER", "BLACK", "RED", "ODD", "EVEN", "SPADE", "CLUB", "HEART", "DIAMOND")
      const categoryMarket = markets.find((m) => {
        const mName = norm(m?.marketName);
        return mName === rowDef.key || rowDef.aliases.some((a) => mName === a);
      });

      if (categoryMarket) {
        const runners = Array.isArray(categoryMarket.runners) ? categoryMarket.runners : [];
        let matchedRunner = runners.find((r) =>
          nameHasPlayerNum(getRunnerName(categoryMarket, r), playerNum)
        );
        if (!matchedRunner && runners.length === 6) {
          matchedRunner = runners[playerNum - 1];
        }
        if (matchedRunner) {
          return { market: categoryMarket, runner: matchedRunner, isCategoryScoped: true, rowDef };
        }
      }

      // 2. Player-scoped sub-markets ("PLAYER 1 COLOR", "PLAYER 1 ODD/EVEN", "PLAYER 1 SUIT")
      const playerSubMarkets = markets.filter((m) => nameHasPlayerNum(m?.marketName, playerNum));
      for (const mkt of playerSubMarkets) {
        const runners = Array.isArray(mkt.runners) ? mkt.runners : [];
        const matched = runners.find((r) => nameMatchesRow(getRunnerName(mkt, r), rowDef));
        if (matched) {
          return { market: mkt, runner: matched, isCategoryScoped: false, rowDef };
        }
      }

      // 3. Per-player market ("PLAYER 1".."PLAYER 6" or "1".."6")
      const playerMarket = markets.find((m) => {
        const mName = norm(m?.marketName);
        return (
          new RegExp(`^(PLAYER[\\s_-]*|P[\\s_-]*|HAND[\\s_-]*)?${playerNum}$`).test(mName) ||
          mName.startsWith(`PLAYER ${playerNum} `) ||
          mName.startsWith(`PLAYER_${playerNum}`)
        );
      });

      if (playerMarket) {
        const runners = Array.isArray(playerMarket.runners) ? playerMarket.runners : [];
        const matched =
          runners.find((r) => nameMatchesRow(getRunnerName(playerMarket, r), rowDef)) ||
          (runners.length >= 9 ? runners[rowIdx] : null);
        if (matched) {
          return { market: playerMarket, runner: matched, isCategoryScoped: false, rowDef };
        }
      }

      // 4. Flat multi-runner markets
      for (const mkt of markets) {
        const runners = Array.isArray(mkt?.runners) ? mkt.runners : [];
        const matched = runners.find((r) => {
          const rName = getRunnerName(mkt, r);
          return nameMatchesRow(rName, rowDef) && nameHasPlayerNum(rName, playerNum);
        });
        if (matched) {
          return { market: mkt, runner: matched, isCategoryScoped: true, rowDef };
        }
      }

      // 5. Legacy t2 flat array fallback
      if (Array.isArray(t2) && t2.length > 0) {
        const named = t2.find((r) => {
          const rName = norm(r?.nat || r?.nation || r?.runnerName || r?.name);
          return nameMatchesRow(rName, rowDef) && nameHasPlayerNum(rName, playerNum);
        });
        const fallbackItem = named || t2[(playerNum - 1) * 9 + rowIdx] || null;
        if (fallbackItem) {
          const fallbackMarket = {
            marketId: markets?.[0]?.marketId || fallbackItem?.mid || eventId,
            marketName: fallbackItem?.mname || rowDef.key,
            min: markets?.[0]?.min || 100,
            max: markets?.[0]?.max || 100000,
            runners: t2,
          };
          return { market: fallbackMarket, runner: fallbackItem, isCategoryScoped: true, rowDef };
        }
      }

      return {
        market: categoryMarket || playerMarket || null,
        runner: null,
        isCategoryScoped: true,
        rowDef,
      };
    },
    [marketArr, t2, eventId, selectedPlayer]
  );

  const calcCellPL = useCallback(
    (cell, selectionId, marketId) => {
      if (!marketId || selectionId === undefined || selectionId === null) {
        return { total: 0, hasValue: false };
      }

      const selIdStr = String(selectionId);
      const mktIdStr = String(marketId);
      const rIdStr = String(roundId || "");
      const evtIdStr = String(eventId || "");
      const market = cell?.market;
      const cellGroup = cell?.rowDef?.group;

      // Determine selection IDs belonging to the same mutually-exclusive subgroup within this market
      const sameSubgroupSelIds = new Set();
      if (!cell?.isCategoryScoped && Array.isArray(market?.runners)) {
        for (const r of market.runners) {
          const rSid = String(r?.selectionId ?? r?.sid ?? r?.sectionId ?? "");
          const rName = getRunnerName(market, r);
          const matchedRow = CASINO_WAR_ROWS.find((row) =>
            nameMatchesRow(rName, row)
          );
          if (matchedRow?.group === cellGroup) {
            sameSubgroupSelIds.add(rSid);
          }
        }
      }

      const matchingBets = placedBets.filter(
        (pb) =>
          String(pb.roundId) === rIdStr &&
          String(pb.marketId) === mktIdStr &&
          String(pb.matchId) === evtIdStr
      );

      let placedTotal = 0;

      for (const b of matchingBets) {
        const betSid = String(b.selectionId);
        const isMine = betSid === selIdStr;
        const isSameSubgroup =
          !cell?.isCategoryScoped &&
          sameSubgroupSelIds.has(betSid) &&
          cellGroup !== "winner";
        const favour = Math.abs(Number(b.favourMargin || 0));
        const against = Math.abs(Number(b.againstMargin || b.stake || 0));

        if (isMine) {
          placedTotal += b.type === "Back" ? favour : -against;
        } else if (isSameSubgroup) {
          placedTotal += b.type === "Back" ? -against : favour;
        }
      }

      let previewDelta = 0;
      let hasPreview = false;

      if (activeBetPreview && String(activeBetPreview.marketId) === mktIdStr) {
        const previewSid = String(activeBetPreview.selectionId);
        const isMine = previewSid === selIdStr;
        const isSameSubgroup =
          !cell?.isCategoryScoped &&
          sameSubgroupSelIds.has(previewSid) &&
          cellGroup !== "winner";
        const favour = Math.abs(Number(activeBetPreview.favourMargin || 0));
        const against = Math.abs(
          Number(activeBetPreview.againstMargin || activeBetPreview.stake || 0)
        );
        if ((isMine || isSameSubgroup) && (favour > 0 || against > 0)) {
          hasPreview = true;
          if (activeBetPreview.type === "Back") {
            previewDelta = isMine ? favour : -against;
          } else {
            previewDelta = isMine ? -against : favour;
          }
        }
      }

      const total = hasPreview ? placedTotal + previewDelta : placedTotal;
      return {
        total,
        hasValue: placedTotal !== 0 || hasPreview,
      };
    },
    [placedBets, roundId, eventId, activeBetPreview]
  );

  const handleCellClick = (sectionGroup, cell) => {
    const { market, runner, rowDef } = cell;
    if (!market || !runner) return;

    const closed = isRunnerClosed(runner, market, isSuspended);
    if (closed) return;

    const playerNum = Number(selectedPlayer) || 1;
    const selectionId = runner.selectionId ?? runner.sid ?? runner.sectionId;
    const marketId = market.marketId;
    const marketName = market.marketName || rowDef.key;
    const rawName = getRunnerName(market, runner);
    const label = rawName || `${rowDef.label} ${playerNum}`;
    const { odds } = extractOddsAndSize(runner, rowDef.defaultOdds);
    const formattedRunners = formatMarketRunners(market);

    const cellKey = `${rowDef.key}:${playerNum}:${selectionId}`;
    if (activeOption?.cellKey === cellKey) {
      clearSelection();
      return;
    }

    setActiveOption({
      cellKey,
      sectionGroup,
      rowKey: rowDef.key,
      playerNum,
      selectionId,
      marketId,
      marketName,
      betType: "Back",
      label,
      odds,
      min: market.min || 100,
      max: market.max || 100000,
      runners: formattedRunners,
      mid: roundId,
    });

    setActiveBetPreview({
      selectionId,
      marketId,
      type: "Back",
      favourMargin: 0,
      againstMargin: 0,
    });

    dispatch(
      handleOpenPlaceBet({
        sportName: "Casino",
        sportId: 1000,
        competitionId: marketId,
        marketId,
        market: marketName,
        markettype: "Casino",
        selectionId,
        betBoxBgColor: "#72bbef",
        betType: "Back",
        eventId,
        runners: formattedRunners,
      })
    );
  };

  const renderPlaceBetForGroup = (groupName) => {
    if (!activeOption || activeOption.sectionGroup !== groupName || isSuspended) {
      return null;
    }
    return (
      <div className="w-full">
        <PlaceBet
          sportName="Casino"
          sportId={1000}
          competitionId={activeOption.marketId}
          marketId={activeOption.marketId}
          market={activeOption.marketName}
          markettype="Casino"
          selectionId={activeOption.selectionId}
          selection={activeOption.label}
          selectedOdds={activeOption.odds}
          betBoxBgColor="#72bbef"
          betType="Back"
          setActiveBet={setActiveBetPreview}
          setActiveOption={setActiveOption}
          eventNames={eventNames}
          eventId={eventId}
          runners={activeOption.runners}
          mid={roundId}
          min={activeOption.min}
          max={activeOption.max}
          disableOdds={true}
        />
      </div>
    );
  };

  const getCellMeta = (rowKey, sectionGroup) => {
    const cell = resolveCell(rowKey);
    const { market, runner, rowDef } = cell;
    const closed = isRunnerClosed(runner, market, isSuspended);
    const { odds, size } = extractOddsAndSize(runner, rowDef.defaultOdds);
    const selectionId = runner?.selectionId ?? runner?.sid ?? runner?.sectionId;
    const cellKey = `${rowKey}:${selectedPlayer}:${selectionId}`;
    const isSelected = activeOption?.cellKey === cellKey;
    const pl = calcCellPL(cell, selectionId, market?.marketId);

    return {
      odds,
      size,
      closed,
      isSelected,
      pl,
      onClick: () => handleCellClick(sectionGroup, cell),
    };
  };

  const winnerMeta = getCellMeta("WINNER", "winner");
  const blackMeta = getCellMeta("BLACK", "color");
  const redMeta = getCellMeta("RED", "color");
  const oddMeta = getCellMeta("ODD", "parity");
  const evenMeta = getCellMeta("EVEN", "parity");

  const suitKeys = ["SPADE", "CLUB", "HEART", "DIAMOND"];
  const suitMetas = suitKeys.map((k) => ({ key: k, ...getCellMeta(k, "suit") }));
  const suitDisplayOdds = suitMetas[0]?.odds ?? 3.85;

  return (
    <div className="w-full bg-[#efefef] pt-[8px] pb-2 select-none flex flex-col gap-[10px]">
      {/* Card 1: WINNER {player} */}
      <div className="mx-[4px] bg-white rounded-[18px] shadow-[0_2px_7px_rgba(0,0,0,0.14)] px-3 pt-3.5 pb-6">
        <h3 className="text-center text-[15px] font-bold text-black uppercase mb-2 tracking-wide leading-tight">
          WINNER {selectedPlayer}
        </h3>
        <div className="flex justify-center">
          <OddsButton {...winnerMeta} />
        </div>
      </div>
      {renderPlaceBetForGroup("winner")}

      {/* Card 2: BLACK & RED */}
      <div className="mx-[4px] bg-white rounded-[18px] shadow-[0_2px_7px_rgba(0,0,0,0.14)] px-3 pt-2.5 pb-5">
        <div className="grid grid-cols-2 gap-2">
          <div className="flex flex-col items-center">
            <div className="flex items-center justify-center gap-1.5 text-[15px] font-bold text-black mb-2 leading-tight">
              <span>BLACK</span>
              <span className="text-[16px] leading-none text-black">♠♣</span>
            </div>
            <OddsButton {...blackMeta} />
          </div>

          <div className="flex flex-col items-center">
            <div className="flex items-center justify-center gap-1.5 text-[15px] font-bold text-black mb-2 leading-tight">
              <span>RED</span>
              <span className="text-[16px] leading-none text-[#e11d1d]">♥♦</span>
            </div>
            <OddsButton {...redMeta} />
          </div>
        </div>
      </div>
      {renderPlaceBetForGroup("color")}

      {/* Card 3: ODD & EVEN */}
      <div className="mx-[4px] bg-white rounded-[18px] shadow-[0_2px_7px_rgba(0,0,0,0.14)] px-3 pt-2.5 pb-5">
        <div className="grid grid-cols-2 gap-2">
          <div className="flex flex-col items-center">
            <div className="text-[15px] font-bold text-black mb-2 leading-tight">
              ODD
            </div>
            <OddsButton {...oddMeta} />
          </div>

          <div className="flex flex-col items-center">
            <div className="text-[15px] font-bold text-black mb-2 leading-tight">
              EVEN
            </div>
            <OddsButton {...evenMeta} />
          </div>
        </div>
      </div>
      {renderPlaceBetForGroup("parity")}

      {/* Card 4: Suits (3.85 + 4 Suit Buttons) */}
      <div className="mx-[4px] bg-white rounded-[18px] shadow-[0_2px_7px_rgba(0,0,0,0.14)] px-2 pt-3 pb-5">
        <div className="text-center text-[15px] font-medium text-[#111] mb-2.5 leading-tight">
          {Number(suitDisplayOdds).toFixed(2).replace(/\.00$/, "")}
        </div>
        <div className="grid grid-cols-4 justify-items-center gap-2 sm:gap-4 px-1">
          {suitMetas.map(({ key, ...meta }) => (
            <SuitButton key={key} suitKey={key} {...meta} />
          ))}
        </div>
      </div>
      {renderPlaceBetForGroup("suit")}
    </div>
  );
};

export default FullMarketCard990027;
