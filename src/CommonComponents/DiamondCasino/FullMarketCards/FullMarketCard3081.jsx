import React, { useCallback, useState } from "react";
import { IoIosLock } from "react-icons/io";
import { useDispatch, useSelector } from "react-redux";
import { placeBet } from "../../../socketClient";
import {
  updateAvailableBalance,
  updateExposureBalance,
} from "../../../redux/slices/userSlice";
import { toast } from "react-toastify";

/* -------------------- CHIP IMAGES -------------------- */
const CHIP_IMAGES = [
  { label: "1k", value: 1000, img: "/chips1k.svg", fontSize: "11px" },
  { label: "5k", value: 5000, img: "/chips5.svg", fontSize: "11px" },
  { label: "10k", value: 10000, img: "/chips10.svg", fontSize: "10px" },
  { label: "25k", value: 25000, img: "/chips20.svg", fontSize: "10px" },
  { label: "50k", value: 50000, img: "/chips1k.svg", fontSize: "9px" },
  { label: "100k", value: 100000, img: "/chips1k.svg", fontSize: "8px" },
  { label: "200k", value: 200000, img: "/chips1k.svg", fontSize: "8px" },
  { label: "500k", value: 500000, img: "/chips1k.svg", fontSize: "8px" },
];

const getCardImage = (card) => {
  if (!card || card === "1") return "/cards/0.webp";
  return `/patti/${card}.jpg`;
};

export default function FullMarketCard3081({
  options = [],
  eventId,
  min,
  max,
  isSuspended,
  roundId
}) {
  const dispatch = useDispatch();
  const placedBets = useSelector((state) => state.account.bets) || [];

  const [selectedChip, setSelectedChip] = useState(null);

  const toggleChip = (value) => {
    setSelectedChip((prev) => (prev === value ? null : value));
  };

  const market = Array.isArray(options) ? options[0] : options;


  const marketId = market?.marketId;

  const cards = market?.card ? market.card.split(",") : [];

  const runners = market?.runners || [];
  const runnersName = market?.runnersName || {};

  const mainRunners = runners.map((r) => ({
    sid: r.selectionId,
    label: runnersName[r.selectionId] || r.selectionId,
    b1: r.price?.back?.[0]?.price || 0,
    status: r.status,
  }));

  const calculateBetValues = useCallback(
    (opt) => {
      if (!opt) return 0;

      const filteredBets = placedBets.filter(
        (pb) =>
          String(pb.roundId) === String(roundId) &&
          String(pb.marketId) === String(marketId) &&
          String(pb.matchId) === String(eventId),
      );

      let total = 0;

      filteredBets.forEach((bet) => {
        const isSameRunner = String(bet.selectionId) === String(opt.sid);

        if (isSameRunner) {
          total +=
            bet.type === "Back"
              ? Number(bet.favourMargin)
              : -Number(bet.againstMargin);
        } else {
          total +=
            bet.type === "Back"
              ? -Number(bet.againstMargin)
              : Number(bet.favourMargin);
        }
      });

      return total.toFixed(0);
    },
    [placedBets, eventId, marketId],
  );

  const handleSelection = async (opt) => {
    if (isSuspended) {
      toast.error("This selection is suspended");
      return;
    }

    if (!selectedChip) {
      toast.error("Please select a chip first");
      return;
    }

    const runnersForBet = mainRunners.map((o, idx) => ({
      sid: o.sid,
      selectionId: o.sid,
      sectionId: o.sid,
      name: o.label,
      odds: o.b1,
      value: selectedChip,
      index: idx,
    }));

    const oddsValue = Number(opt?.b1 || 0);

    if (oddsValue <= 0) {
      toast.error("Odds not available, please try again");
      return;
    }

    const favourMargin = (oddsValue - 1) * selectedChip;

    const payload = {
      sportsName: "Casino",
      sportId: 1000,
      competitionId: eventId,
      legueId: eventId,
      marketId,
      roundId: roundId,
      market: market?.marketName || "WINNER",
      markettype: "Casino",
      selectionId: opt.sid,
      selection: opt.label,
      oddsReq: oddsValue,
      stake: selectedChip,
      betType: "Back",
      favourMargin: Number(favourMargin.toFixed(2)),
      againstMargin: selectedChip,
      matchId: eventId,
      eventId,
      event: "Muflis Teenpatti",
      runners: runnersForBet,
      min,
      max,
      placeTime: new Date().toISOString(),
    };

    try {
      const res = await placeBet(payload);
      toast.success(res.message);

      dispatch(updateAvailableBalance(res?.userData?.availableBalance));
      dispatch(updateExposureBalance(res?.exposure));
    } catch (err) {
      toast.error("Bet placement failed, please try again");
      console.error("placeBet error:", err);
    }
  };

  // ✅ FIX: main ab mainRunners (properly-mapped) se aata hai
  const main = mainRunners.slice(0, 2);

  const playerA = cards.filter((_, i) => i % 2 === 0);
  const playerB = cards.filter((_, i) => i % 2 === 1);

  const pnlA = main[0] ? calculateBetValues(main[0]) : 0;
  const pnlB = main[1] ? calculateBetValues(main[1]) : 0;

  const isAsuspended = isSuspended;
  const isBsuspended = isSuspended;

  return (
    <div className="w-full bg-[#e9e9e9] select-none relative">
      <div className="relative w-full flex items-end mb-2 mt-1">
        <div className="w-[50%] flex justify-center">
          {playerA.map((card, i) => (
            <img
              key={i}
              src={getCardImage(card)}
              className="w-[35px] h-[45px] border border-[#aaa]"
            />
          ))}
        </div>

        <div className="w-[50%] flex justify-center">
          {playerB.map((card, i) => (
            <img
              key={i}
              src={getCardImage(card)}
              className="w-[35px] h-[45px] border border-[#aaa]"
            />
          ))}
        </div>
      </div>

      <div className="relative w-full flex gap-2 justify-between items-end">
        {/* PLAYER A */}
        <div
          className="relative bg-black flex-1 h-[90px] rounded-l-[22px] text-white font-bold flex flex-col pt-1 items-center cursor-pointer"
          onClick={() => handleSelection(main[0])}
        >
          <span className="text-[20px]">{main[0]?.label || "PLAYER A"}</span>

          <span className="text-[20px]">{main[0]?.b1 || "-"}</span>

          {Number(pnlA) !== 0 && (
            <span
              className={`text-[13px] font-normal ${Number(pnlA) > 0 ? "text-green-500" : "text-red-500"
                }`}
            >
              {Number(pnlA) > 0 ? (
                <>
                  <b>P:</b> {pnlA}
                </>
              ) : (
                <>
                  <b>L:</b> {Math.abs(pnlA)}
                </>
              )}
            </span>
          )}

          {isAsuspended && (
            <div className="absolute inset-0 bg-black/50 rounded-l-[22px] flex items-center justify-center">
              <IoIosLock className="text-white text-3xl opacity-95" />
            </div>
          )}
        </div>

        {/* PLAYER B */}
        <div
          className="relative bg-black flex-1 h-[90px] rounded-r-[22px] text-white font-bold flex flex-col pt-1 items-center pr-4 cursor-pointer"
          onClick={() => handleSelection(main[1])}
        >
          <span className="text-[20px]">{main[1]?.label || "PLAYER B"}</span>
          <span className="text-[20px]">{main[1]?.b1 || "-"}</span>

          {Number(pnlB) !== 0 && (
            <span
              className={`text-[13px] font-normal ${Number(pnlB) > 0 ? "text-green-500" : "text-red-500"
                }`}
            >
              {Number(pnlB) > 0 ? (
                <>
                  <b>P:</b> {pnlB}
                </>
              ) : (
                <>
                  <b>L:</b> {Math.abs(pnlB)}
                </>
              )}
            </span>
          )}

          {isBsuspended && (
            <div className="absolute inset-0 bg-black/50 rounded-r-[22px] flex items-center justify-center">
              <IoIosLock className="text-white text-3xl opacity-95" />
            </div>
          )}
        </div>
      </div>

      {/* CHIPS */}
      <div
        className="flex justify-center items-center gap-[6px] sm:gap-[8px] pt-6 pb-4 w-full px-2 overflow-x-auto select-none [&::-webkit-scrollbar]:hidden"
        style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
      >
        {CHIP_IMAGES.map((chip, i) => {
          const active = selectedChip === chip.value;

          return (
            <div
              key={i}
              className={`relative w-[47px] h-[47px] sm:w-[52px] sm:h-[52px] flex items-center justify-center cursor-pointer transition-all duration-200 select-none shrink-0 ${active ? "-translate-y-1.5 scale-105" : "hover:scale-105"
                }`}
              onClick={() => toggleChip(chip.value)}
            >
              <img
                src={chip.img}
                alt={chip.label}
                className="w-full h-full object-contain pointer-events-none select-none"
                style={{
                  filter: active
                    ? "drop-shadow(0 2px 6px rgba(245, 130, 32, 0.85))"
                    : "drop-shadow(0 2px 5px rgba(230, 120, 20, 0.55))",
                }}
              />
              <span
                className="absolute top-0 left-0 right-0 h-[86%] flex items-center justify-center text-black font-[100] text-center pointer-events-none select-none leading-none"
                style={{
                  fontSize: chip.fontSize,
                  fontWeight: 100,
                  fontFamily: "Tahoma, Arial, sans-serif",
                }}
              >
                {chip.label}
              </span>
              {active && (
                <div className="absolute inset-0 rounded-full border-2 border-[#fd8f3b] shadow-[0_0_8px_#fd8f3b] pointer-events-none animate-pulse" />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
