import { useCallback, useMemo, useState } from "react";
import headImg from "/head-bet.jpg";
import tailImg from "/tails-bet.jpg";
import { FaLock } from "react-icons/fa6";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import {
  updateAvailableBalance,
  updateExposureBalance,
} from "../../../../redux/slices/userSlice";
import { placeBet } from "../../../../socketClient";

const CHIP_IMAGES = [
  { label: "100", src: "/chips1.svg", value: 100 },
  { label: "200", src: "/chips1.svg", value: 200 },
  { label: "500", src: "/chips1.svg", value: 500 },
  { label: "1k", src: "/chips1k.svg", value: 1000 },
  { label: "5k", src: "/chips5.svg", value: 5000 },
  { label: "10k", src: "/chips10.svg", value: 10000 },
  { label: "25k", src: "/chips20.svg", value: 25000 },
  { label: "50k", src: "/chips1k.svg", value: 50000 },
  { label: "100k", src: "/chips1k.svg", value: 100000 },
];

export default function BetPanel({ locked, eventId, data }) {
  const [selectedChip, setSelectedChip] = useState(null);
  const dispatch = useDispatch();
  const rawPlacedBets = useSelector((state) => state.account.bets);
  const placedBets = useMemo(
    () => (Array.isArray(rawPlacedBets) ? rawPlacedBets : []),
    [rawPlacedBets],
  );

  const toggleChip = (value) => {
    setSelectedChip((prev) => (prev === value ? null : value));
  };

  const market =
    (data?.marketArr || []).find(
      (m) => String(m.marketName).toUpperCase() === "WINNER"
    ) || data?.marketArr?.[0];

  const currentRoundId = String(data?.roundId || data?.mid || "");
  const currentMarketId = String(
    market?.marketId || data?.mid || currentRoundId
  );

  const runners =
    market?.runners && market.runners.length > 0
      ? market.runners.map((r, idx) => {
        const rawName = String(
          market?.runnersName?.[r.selectionId] ||
          r?.runnerName ||
          r?.name ||
          (idx === 0 ? "HEADS" : "TAILS")
        ).toUpperCase();
        const shortName = rawName.startsWith("HEAD") ? "HEAD" : "TAIL";
        const oddsVal = Number(
          r.price?.back?.[0]?.price || r.back?.[0]?.price || r.odds || 1.9
        );
        // Stable selectionId: use runner's own id, fallback to canonical "1" (HEAD) / "2" (TAIL)
        // so calculateExposure can correctly net HEAD vs TAIL positions
        const stableSelectionId = String(r.selectionId || (shortName === "HEAD" ? "1" : "2"));
        return {
          sid: stableSelectionId,
          selectionId: stableSelectionId,
          name: shortName,
          odds: oddsVal,
          index: idx,
        };
      })
      : (data?.odds || []).map((o, idx) => ({
        sid: String(o.selectionId || (idx === 0 ? "1" : "2")),
        selectionId: String(o.selectionId || (idx === 0 ? "1" : "2")),
        name: o.name,
        odds: Number(o.odds || 1.9),
        index: idx,
      }));

  const calculateBetValues = useCallback(
    (selectionId) => {
      if (!selectionId) return 0;

      const filteredBets = placedBets.filter(
        (pb) =>
          String(pb.roundId) === currentRoundId &&
          String(pb.matchId) === String(eventId)
      );

      let total = 0;

      filteredBets.forEach((bet) => {
        const isSame = String(bet.selectionId) === String(selectionId);
        const isBack =
          String(bet.type || bet.betType || "").toLowerCase() === "back";

        if (isSame) {
          total += isBack
            ? Number(bet.favourMargin)
            : -Number(bet.againstMargin);
        } else {
          total += isBack
            ? -Number(bet.againstMargin)
            : Number(bet.favourMargin);
        }
      });

      return total;
    },
    [placedBets, eventId, currentRoundId]
  );

  const handleSelection = async (type) => {
    if (locked) return;

    if (!selectedChip) {
      toast.error("Please select a chip first");
      return;
    }

    const runner =
      runners.find((o) => o.name === type) ||
      runners.find((o) => o.name?.startsWith(type));

    if (!runner) return;

    const oddsValue = Number(runner.odds || 1.9);
    const favourMargin = (oddsValue - 1) * selectedChip;

    const payload = {
      sportsName: "Casino",
      sportId: 1000,
      competitionId: eventId,
      marketId: currentMarketId,
      roundId: currentRoundId,
      legueId: eventId,
      selectionId: runner.selectionId,
      selection: runner.name,
      runners,
      oddsReq: oddsValue,
      stake: selectedChip,
      type: "Back",
      betType: "Back",

      favourMargin: Number(favourMargin.toFixed(2)),
      againstMargin: selectedChip,

      matchId: eventId,
      eventId,
      event: "Heads & Tails",

      placeTime: new Date().toISOString(),
      market: "WINNER",
      markettype: "Casino",
    };

    try {
      const res = await placeBet(payload);

      if (!res?.success) {
        toast.error(res?.message || "Failed to place bet");
        return;
      }

      toast.success(res.message || "Bet placed successfully");

      if (res?.userData?.availableBalance !== undefined) {
        dispatch(updateAvailableBalance(res.userData.availableBalance));
      }
      if (res?.exposure !== undefined) {
        dispatch(updateExposureBalance(res.exposure));
      }
    } catch (error) {
      toast.error(error?.message || "Failed to place bet");
    }
  };

  const headRunner =
    runners.find((o) => o.name === "HEAD") ||
    runners.find((o) => o.name?.startsWith("HEAD")) ||
    runners[0];
  const headPL = calculateBetValues(headRunner?.selectionId);

  const tailRunner =
    runners.find((o) => o.name === "TAIL") ||
    runners.find((o) => o.name?.startsWith("TAIL")) ||
    runners[1];
  const tailPL = calculateBetValues(tailRunner?.selectionId);

  return (
    <section id="betZone">
      {(Number(headPL) !== 0 || Number(tailPL) !== 0) && (
        <div className="w-full flex justify-around items-center px-[6px] mb-1 text-xs font-bold">
          <span
            className={
              headPL > 0
                ? "text-green-500"
                : headPL < 0
                  ? "text-red-500"
                  : "text-transparent"
            }
          >
            {headPL || 0}
          </span>
          <span
            className={
              tailPL > 0
                ? "text-green-500"
                : tailPL < 0
                  ? "text-red-500"
                  : "text-transparent"
            }
          >
            {tailPL || 0}
          </span>
        </div>
      )}

      <div className="flex w-full px-[6px] my-[10px] gap-[6px]">
        {/* HEAD */}
        <div
          onClick={() => handleSelection("HEAD")}
          className="relative flex-1 h-[80px] md:h-[82px] bg-black/80 border border-white rounded-[2px] cursor-pointer flex items-center justify-center overflow-hidden"
        >
          <img
            src={headImg}
            alt="HEADS"
            className="w-full h-full block object-fill"
          />
          {locked && (
            <div className="absolute inset-0 bg-black/60 flex items-center justify-center pointer-events-none z-10">
              <FaLock size={18} className="text-white" />
            </div>
          )}
        </div>

        {/* TAIL */}
        <div
          onClick={() => handleSelection("TAIL")}
          className="relative flex-1 h-[80px] md:h-[82px] bg-black/80 border border-white rounded-[2px] cursor-pointer flex items-center justify-center overflow-hidden"
        >
          <img
            src={tailImg}
            alt="TAILS"
            className="w-full h-full block object-fill"
          />
          {locked && (
            <div className="absolute inset-0 bg-black/60 flex items-center justify-center pointer-events-none z-10">
              <FaLock size={18} className="text-white" />
            </div>
          )}
        </div>
      </div>

      {/* CHIPS */}
      <section className="ht-function-zone mt-6">
        <ul className="ht-chips">
          {CHIP_IMAGES.map((chip, i) => {
            const active = selectedChip === chip.value;

            return (
              <li
                key={i}
                className={active ? "now" : ""}
                onClick={() => toggleChip(chip.value)}
              >
                <img src={chip.src} alt={chip.label} />
                <p>{chip.label}</p>
                <span className="ht-ring" />
              </li>
            );
          })}
        </ul>
      </section>
    </section>
  );
}
