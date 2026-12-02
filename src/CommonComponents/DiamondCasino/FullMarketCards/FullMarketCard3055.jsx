import React, { useState, useCallback } from "react";
import { IoIosLock } from "react-icons/io";
import { useDispatch, useSelector } from "react-redux";
import { handleOpenPlaceBet } from "../../../redux/slices/placeBetSlice";
import { placeBet } from "../../../socketClient";
import {
  updateAvailableBalance,
  updateExposureBalance,
} from "../../../redux/slices/userSlice";
import { toast } from "react-toastify";

/* -------------------- CHIP IMAGES -------------------- */
const CHIP_IMAGES = [
  { label: "1k", src: "/chips1k.svg", value: 1000 },
  { label: "5k", src: "/chips5.svg", value: 5000 },
  { label: "10k", src: "/chips10.svg", value: 10000 },
  { label: "25k", src: "/chips20.svg", value: 25000 },
  { label: "50k", src: "/chips1k.svg", value: 50000 },
  { label: "100k", src: "/chips1k.svg", value: 100000 },
  { label: "200k", src: "/chips1k.svg", value: 200000 },
  { label: "500k", src: "/chips1k.svg", value: 500000 },
];

/* -------------------- helpers for the new payload shape --------------------
   New round shape (per market in marketArr):
   {
     marketId, marketName: "WINNER" | "TIE" | "PAIR",
     min, max,
     runners: [{ selectionId, status, price: { back: [{ size, price }] } }],
     runnersName: { [selectionId]: "PLAYER" | "BANKER" | "TIE" | "PLAYER PAIR" | "BANKER PAIR" }
   }
----------------------------------------------------------------------------- */
const findRunner = (market, name) => {
  if (!market) return null;
  const id = Object.keys(market.runnersName || {}).find(
    (key) => market.runnersName[key] === name,
  );
  return market.runners?.find((r) => r.selectionId === id) || null;
};

const getOdds = (runner) => runner?.price?.back?.[0]?.price ?? null;

const ExposureBadge = ({ value }) => {
  if (!value) return null;
  const isProfit = value >= 0;
  return (
    <span
      className={`text-[12px] font-bold ${isProfit ? "text-green-400" : "text-red-400"}`}
    >
      {isProfit ? "P" : "L"} : {Math.round(value).toLocaleString()}
    </span>
  );
};

export default function FullMarketCard3055({
  marketArr = [],
  eventId,
  roundId,
  eventNames,
  isSuspended,
}) {
  const dispatch = useDispatch();
  const placedBets = useSelector((state) => state.account.bets) || [];
  const userData = useSelector((state) => state?.user?.userData);
  const isLoggedIn = useSelector((state) => state?.user?.isLoggedIn);

  const [selectedChip, setSelectedChip] = useState(null);

  const toggleChip = (value) => {
    setSelectedChip((prev) => (prev === value ? null : value));
  };

  const winnerMarket = marketArr.find((m) => m.marketName === "WINNER");
  const tieMarket = marketArr.find((m) => m.marketName === "TIE");
  const pairMarket = marketArr.find((m) => m.marketName === "PAIR");

  const playerRunner = findRunner(winnerMarket, "PLAYER");
  const bankerRunner = findRunner(winnerMarket, "BANKER");
  const tieRunner =
    findRunner(tieMarket, "TIE") || tieMarket?.runners?.[0] || null;
  const playerPairRunner = findRunner(pairMarket, "PLAYER PAIR");
  const bankerPairRunner = findRunner(pairMarket, "BANKER PAIR");

  /* ---------------- Live P:/L: exposure preview, every market ----------------
     For a given market + runner, sums all bets placed this round on that
     market: bets ON this runner contribute their win-profit (Back ->
     favourMargin) or liability (Lay -> -againstMargin); bets on the OTHER
     runner(s) in the same market contribute the mirror image. Same logic
     the rest of the app already uses for other games, just re-pointed at
     the new roundId/marketId/selectionId fields.
  --------------------------------------------------------------------------- */
  const calculateBetValues = useCallback(
    (market, runner) => {
      if (!market || !runner) return 0;

      const filteredBets = placedBets.filter((pb) => {
        return (
          String(pb.roundId) === String(roundId) &&
          String(pb.marketId) === String(market.marketId) &&
          String(pb.matchId) === String(eventId)
        );
      });

      const isBackBet = (bet) =>
        String(bet?.type ?? bet?.betType ?? "")
          .trim()
          .toLowerCase() === "back";

      const fbOfThisRunner = filteredBets.filter(
        (fb) => String(fb.selectionId) === String(runner.selectionId),
      );

      const fbOfOtherRunners = filteredBets.filter(
        (fb) => String(fb.selectionId) !== String(runner.selectionId),
      );

      const total =
        fbOfThisRunner.reduce((acc, bet) => {
          const favour = Number(bet.favourMargin ?? 0);
          const against = Number(bet.againstMargin ?? 0);

          return acc + (isBackBet(bet) ? favour : -against);
        }, 0) +
        fbOfOtherRunners.reduce((acc, bet) => {
          const favour = Number(bet.favourMargin ?? 0);
          const against = Number(bet.againstMargin ?? 0);

          return acc + (isBackBet(bet) ? -against : favour);
        }, 0);

      return Number(total.toFixed(0));
    },
    [placedBets, roundId, eventId],
  );

  const handleSelection = async (runner, market, name) => {
    if (!runner || !market) return;
    if (isSuspended || runner.status === "SUSPEND") return;

    if (!isLoggedIn) {
      toast.error("Please login to place bet");
      return;
    }

    if (!selectedChip) {
      toast.error("Please select a chip first");
      return;
    }

    const availableBalance = Number(userData?.availableBalance || 0);
    const exposure = Number(userData?.exposure || 0);
    const usableBalance = availableBalance - exposure;

    if (usableBalance <= 0 || usableBalance < selectedChip) {
      toast.error("Insufficient Balance");
      return;
    }

    if (market.min && selectedChip < market.min) {
      toast.warning(`Minimum bet is ${market.min}`);
      return;
    }
    if (market.max && selectedChip > market.max) {
      toast.warning(`Maximum bet is ${market.max}`);
      return;
    }

    /* ---------------- ODDS ---------------- */
    const oddsValue = Number(getOdds(runner) ?? 0);
    if (!oddsValue || oddsValue <= 0) {
      toast.error("Odds not available, please try again");
      return;
    }

    /* ---------------- FAVOUR MARGIN (CORRECT) ---------------- */
    let favourMargin = (oddsValue - 1) * selectedChip;

    // ✅ Banker commission (5%)
    if (name?.toUpperCase() === "BANKER") {
      favourMargin = favourMargin * 0.95;
    }

    /* ---------------- Runner List (for payload) ---------------- */
    const runners = (market.runners || []).map((r, idx) => ({
      sid: r.selectionId,
      selectionId: r.selectionId,
      sectionId: r.selectionId,
      name: market.runnersName?.[r.selectionId],
      odds: getOdds(r),
      value: selectedChip,
      index: idx,
    }));

    /* ---------------- Payload ---------------- */
    const payload = {
      sportsName: "Casino",
      sportId: 1000,

      competitionId: eventId,
      marketId: market.marketId,
      roundId: roundId,
      market: market.marketName,
      markettype: "Casino",
      selectionId: runner.selectionId,
      selection: name,
      oddsReq: oddsValue,

      stake: selectedChip,

      type: "Back",
      betType: "Back",

      favourMargin: Number(favourMargin.toFixed(2)),
      againstMargin: selectedChip,

      matchId: eventId,
      legueId: eventId,
      eventId,
      event: eventNames,
      runners,

      min: market.min,
      max: market.max,
      placeTime: new Date().toISOString(),
    };

    dispatch(handleOpenPlaceBet(payload));

    try {
      const placeBetResponse = await placeBet(payload);

      if (
        placeBetResponse?.success === false ||
        (placeBetResponse?.statusCode && placeBetResponse.statusCode !== 200)
      ) {
        toast.error(placeBetResponse?.message || "Bet placement failed");
        return;
      }

      if (placeBetResponse?.message) {
        toast.success(placeBetResponse.message);
      }

      if (placeBetResponse?.userData?.availableBalance !== undefined) {
        dispatch(
          updateAvailableBalance(placeBetResponse.userData.availableBalance),
        );
      }
      if (placeBetResponse?.exposure !== undefined) {
        dispatch(updateExposureBalance(placeBetResponse.exposure));
      }
    } catch (err) {
      toast.error("Bet placement failed, please try again");
      console.error("placeBet error:", err);
    }
  };

  const PAIR_COLORS = [
    "linear-gradient(-180deg, #af2736 0, #93212d 100%)",
    "linear-gradient(-180deg, #1285e2 0, #0b5795 100%)",
  ];

  const pairs = [
    { runner: playerPairRunner, name: "PLAYER PAIR" },
    { runner: bankerPairRunner, name: "BANKER PAIR" },
  ];

  return (
    <div className="w-full bg-[#e9e9e9] p-1 select-none relative">
      <div className="relative w-full flex justify-between items-end mb-6">
        {/* PLAYER */}
        <div
          className="relative flex-1 h-[90px] rounded-l-2xl text-white font-bold 
                     flex flex-col justify-center pl-4 cursor-pointer"
          style={{
            background: "linear-gradient(-180deg, #1285e2 0, #0b5795 100%)",
          }}
          onClick={() => handleSelection(playerRunner, winnerMarket, "PLAYER")}
        >
          <span className="text-[15px] font-extrabold leading-tight">
            PLAYER
          </span>
          <span className="text-[15px] font-extrabold leading-tight -mt-0.5">
            {getOdds(playerRunner) ?? "-"}
          </span>
          <ExposureBadge
            value={calculateBetValues(winnerMarket, playerRunner)}
          />

          {(isSuspended || playerRunner?.status === "SUSPEND") && (
            <div className="absolute inset-0 bg-black/50 rounded-l-2xl flex items-center justify-center">
              <IoIosLock className="text-white text-3xl opacity-95" />
            </div>
          )}
        </div>

        <div
          className="absolute left-1/2 -translate-x-1/2 
                     w-[90px] h-[90px] rounded-full border-[2px] border-black
                     flex flex-col justify-center items-center 
                     text-white font-bold cursor-pointer z-10"
          style={{
            background: "linear-gradient(-180deg, #11b24b 0, #1c6235 100%)",
          }}
          onClick={() => handleSelection(tieRunner, tieMarket, "TIE")}
        >
          <span className="text-[14px] font-extrabold leading-tight">TIE</span>
          <span className="text-[15px] font-extrabold leading-tight -mt-0.5">
            {getOdds(tieRunner) ?? "-"}
          </span>
          <ExposureBadge value={calculateBetValues(tieMarket, tieRunner)} />

          {(isSuspended || tieRunner?.status === "SUSPEND") && (
            <div className="absolute inset-0 bg-black/50 rounded-full flex items-center justify-center">
              <IoIosLock className="text-white text-4xl opacity-95" />
            </div>
          )}
        </div>

        {/* BANKER */}
        <div
          className="relative flex-1 h-[90px] rounded-r-2xl text-white font-bold 
                     flex flex-col justify-center items-end pr-4 cursor-pointer"
          style={{
            background: "linear-gradient(-180deg, #af2736 0, #93212d 100%)",
          }}
          onClick={() => handleSelection(bankerRunner, winnerMarket, "BANKER")}
        >
          <span className="text-[15px] font-extrabold leading-tight">
            BANKER
          </span>
          <span className="text-[15px] font-extrabold leading-tight -mt-0.5">
            {getOdds(bankerRunner) ?? "-"}
          </span>
          <ExposureBadge
            value={calculateBetValues(winnerMarket, bankerRunner)}
          />

          {(isSuspended || bankerRunner?.status === "SUSPEND") && (
            <div className="absolute inset-0 bg-black/50 rounded-r-2xl flex items-center justify-center">
              <IoIosLock className="text-white text-3xl opacity-95" />
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-4">
        {pairs.map((p, i) => (
          <div
            key={p.name}
            onClick={() => handleSelection(p.runner, pairMarket, p.name)}
            className={`relative text-white rounded-[3px] font-bold cursor-pointer
                        flex flex-col justify-center items-center h-[70px]
                        transition-all mt-[5px] duration-200
                        ${isSuspended ? "pointer-events-none" : "active:scale-95"}`}
            style={{ background: PAIR_COLORS[i] }}
          >
            {(isSuspended || p.runner?.status === "SUSPEND") && (
              <div className="absolute inset-0 rounded-[3px] bg-black/50 flex items-center justify-center">
                <IoIosLock className="text-white text-3xl opacity-90" />
              </div>
            )}

            <span>{p.name}</span>
            <span className="text-[13px]">{getOdds(p.runner) ?? "-"}</span>
            <ExposureBadge value={calculateBetValues(pairMarket, p.runner)} />
          </div>
        ))}
      </div>

      <div
        className="flex justify-between items-center w-full px-1 py-3 my-1 overflow-x-auto scrollbar-hide select-none [&::-webkit-scrollbar]:hidden"
        style={{
          scrollbarWidth: "none",
          msOverflowStyle: "none",
        }}
      >
        {CHIP_IMAGES.map((chip, idx) => {
          const active = selectedChip === chip.value;

          return (
            <div
              key={idx}
              onClick={() => toggleChip(chip.value)}
              className={`relative w-[44px] h-[44px] sm:w-[46px] sm:h-[46px] flex items-center justify-center cursor-pointer transition-all duration-150 shrink-0 ${active ? "translate-y-[-6px] scale-110" : "hover:scale-105"
                }`}
            >
              {active && (
                <div className="absolute inset-0 rounded-full border-2 border-yellow-400 shadow-md animate-pulse pointer-events-none" />
              )}

              <img
                src={chip.src}
                alt={chip.label}
                className="w-full h-full object-contain pointer-events-none drop-shadow"
              />

              <span className="absolute inset-0 flex items-center justify-center font-normal text-[10.5px] sm:text-[11px] text-black pointer-events-none select-none -translate-y-[2.5px]">
                {chip.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
