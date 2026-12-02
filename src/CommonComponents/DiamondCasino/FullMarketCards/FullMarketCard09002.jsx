import React, { useState, useCallback, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import { FaLock } from "react-icons/fa";
import { toast } from "react-toastify";
import { handleOpenPlaceBet } from "../../../redux/slices/placeBetSlice";
import { placeBet } from "../../../socketClient";
import {
    updateAvailableBalance,
    updateExposureBalance,
} from "../../../redux/slices/userSlice";

const CHIPS_DATA = [
    { label: "1k", value: 1000, img: "/chips1k.svg", fontSize: "11px" },
    { label: "5k", value: 5000, img: "/chips5.svg", fontSize: "11px" },
    { label: "10k", value: 10000, img: "/chips10.svg", fontSize: "10px" },
    { label: "25k", value: 25000, img: "/chips20.svg", fontSize: "10px" },
    { label: "50k", value: 50000, img: "/chips1k.svg", fontSize: "9px" },
    { label: "100k", value: 100000, img: "/chips1k.svg", fontSize: "8px" },
    { label: "200k", value: 200000, img: "/chips1k.svg", fontSize: "8px" },
    { label: "500k", value: 500000, img: "/chips1k.svg", fontSize: "8px" },
];

const BET_CARDS = [
    { label: "1", pays: "1x", odds: 2.0, img: "/p1.png", classSuffix: "dream-1" },
    { label: "2", pays: "2x", odds: 3.0, img: "/p2.png", classSuffix: "dream-2" },
    { label: "5", pays: "5x", odds: 6.0, img: "/p5.png", classSuffix: "dream-5" },
    { label: "10", pays: "10x", odds: 11.0, img: "/p10.png", classSuffix: "dream-10" },
    { label: "20", pays: "20x", odds: 21.0, img: "/p20.png", classSuffix: "dream-20" },
    { label: "40", pays: "40x", odds: 41.0, img: "/p40.png", classSuffix: "dream-40" },
];

const FullMarketCard09002 = ({
    options = [],
    eventId = "88.0020",
    eventNames = "DREAM CATCHER",
    isSuspended = false,
    min = 100,
    max = 100000,
    roundId,
    result = [],
    onSelectResult,
}) => {
    const dispatch = useDispatch();
    const placedBets = useSelector((state) => state.account.bets) || [];
    const userData = useSelector((state) => state?.user?.userData);
    const isLoggedIn = useSelector((state) => state?.user?.isLoggedIn);

    const [selectedChip, setSelectedChip] = useState(null);

    const toggleChip = (value) => {
        setSelectedChip((prev) => (prev === value ? null : value));
    };

    const runners = useMemo(
        () =>
            options.map((opt, index) => ({
                sid: opt.selectionId,
                selectionId: opt.selectionId,
                sectionId: opt.selectionId,
                name: opt.label,
                odds: opt.back?.odds || 2.0,
                value: opt.back?.value || 0,
                index,
            })),
        [options]
    );

    // Profit/Loss calculation for each option
    const calculateBetValues = useCallback(
        (opt) => {
            if (!opt) return "0";

            const filteredBets = placedBets.filter(
                (pb) =>
                    String(pb.roundId) === String(roundId) &&
                    String(pb.matchId) === String(eventId)
            );

            if (filteredBets.length === 0) return "0";

            let total = 0;
            for (const bet of filteredBets) {
                const isThisRunner = String(bet.selectionId) === String(opt.selectionId);
                const isBack = bet.type === "Back" || bet.betType === "Back";
                const favour = Number(bet.favourMargin) || 0;
                const against = Number(bet.againstMargin) || 0;

                if (isThisRunner) {
                    total += isBack ? favour : -against;
                } else {
                    total += isBack ? -against : favour;
                }
            }

            return total.toFixed(0);
        },
        [placedBets, roundId, eventId]
    );

    // Map label to full option
    const getOptionByLabel = (label) => {
        const found = options.find((o) => String(o.label) === String(label));
        if (found) return found;
        const defaultCard = BET_CARDS.find((c) => c.label === label);
        return {
            selectionId: label,
            label,
            back: { odds: defaultCard?.odds || 2.0, value: 0 },
            lay: { odds: 0, value: 0 },
            status: "ONLINE",
        };
    };

    // Direct bet placement on banknote click
    const handleBoxClick = async (card) => {
        const opt = getOptionByLabel(card.label);
        if (!opt) return;
        if (isSuspended || opt.status === "SUSPEND" || opt.status === "SUSPENDED") return;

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

        const oddsValue = Number(opt.back?.odds ?? card.odds);
        if (!oddsValue || oddsValue <= 0) {
            toast.error("Odds not available, please try again");
            return;
        }
        const favourMargin = (oddsValue - 1) * selectedChip;

        const payload = {
            sportsName: "Casino",
            sportId: 1000,
            competitionId: eventId,
            marketId: opt.marketId || "WINNER",
            roundId: roundId,
            market: opt.marketName || "DREAM CATCHER",
            markettype: "Casino",
            selectionId: opt.selectionId,
            selection: opt.label,
            oddsReq: oddsValue,
            stake: selectedChip,
            betType: "Back",
            favourMargin: Number(favourMargin.toFixed(2)),
            againstMargin: selectedChip,
            matchId: eventId,
            legueId: eventId,
            eventId,
            event: eventNames,
            runners,
            min: opt.min || min,
            max: opt.max || max,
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
                dispatch(updateAvailableBalance(placeBetResponse.userData.availableBalance));
            }
            if (placeBetResponse?.exposure !== undefined) {
                dispatch(updateExposureBalance(placeBetResponse.exposure));
            }
        } catch (err) {
            toast.error(err?.message || "Failed to place bet");
        }
    };

    const row1 = BET_CARDS.slice(0, 3); // 1, 2, 5
    const row2 = BET_CARDS.slice(3, 6); // 10, 20, 40

    const renderBetBtn = (card) => {
        const opt = getOptionByLabel(card.label);
        const pl = calculateBetValues(opt);
        const plNum = Number(pl);
        const isBoxSuspended = isSuspended || opt.status === "SUSPEND" || opt.status === "SUSPENDED";

        return (
            <div
                key={card.label}
                role="button"
                tabIndex={0}
                onClick={() => handleBoxClick(card)}
                className={`flex-1 relative cursor-pointer rounded overflow-hidden aspect-[2/1] transition-transform duration-100 bg-transparent select-none ${
                    isBoxSuspended ? "cursor-not-allowed opacity-60" : "active:scale-95"
                }`}
            >
                <img
                    alt={`Bet ${card.label}`}
                    draggable="false"
                    src={card.img}
                    className="w-full h-full object-fill block pointer-events-none"
                />

                {/* Lock Overlay */}
                {isBoxSuspended && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/60 z-20">
                        <FaLock className="text-white/80 text-[20px]" />
                    </div>
                )}

                {/* Profit/Loss Badge */}
                {plNum !== 0 && !isBoxSuspended && (
                    <span
                        className={`absolute bottom-1.5 left-1/2 -translate-x-1/2 min-w-[54px] px-2 py-0.5 rounded bg-[#c7c7c7] text-[11px] font-bold leading-tight text-center z-30 whitespace-nowrap pointer-events-none ${
                            plNum > 0 ? "text-[#22c55e]" : "text-[#ef4444]"
                        }`}
                    >
                        {plNum > 0 ? `P: ${plNum}` : `L: ${Math.abs(plNum)}`}
                    </span>
                )}
            </div>
        );
    };

    const getResultStyle = (val) => {
        const v = String(val).trim();
        if (v === "1") {
            return { backgroundColor: "#483e1c", borderColor: "#f7d36d", color: "#ffffff" };
        }
        if (v === "2") {
            return { backgroundColor: "#1b264a", borderColor: "#6e97f8", color: "#ffffff" };
        }
        if (v === "5") {
            return { backgroundColor: "#391c52", borderColor: "#c288f8", color: "#ffffff" };
        }
        if (v === "10") {
            return { backgroundColor: "#193822", borderColor: "#529346", color: "#ffffff" };
        }
        if (v === "20") {
            return { backgroundColor: "#4a2114", borderColor: "#ac5331", color: "#ffffff" };
        }
        if (v === "0" || v === "40") {
            return { backgroundColor: "#4a1818", borderColor: "#943c3b", color: "#ffffff" };
        }
        return { backgroundColor: "#483e1c", borderColor: "#f7d36d", color: "#ffffff" };
    };

    return (
        <div className="w-full bg-black text-white select-none">
            <div className="bg-black">
                {/* ================= BETTING FOOTER ZONE ================= */}
                <div className="p-2 pb-0 bg-black">
                    <section className="flex flex-col gap-2">
                        {/* ROW 1 (1, 2, 5) */}
                        <div className="flex gap-2">
                            {row1.map(renderBetBtn)}
                        </div>

                        {/* ROW 2 (10, 20, 40) */}
                        <div className="flex gap-2">
                            {row2.map(renderBetBtn)}
                        </div>
                    </section>
                </div>

                {/* ================= FUNCTION ZONE (CHIPS) ================= */}
                <div
                    className="flex justify-start sm:justify-center items-center gap-[6px] sm:gap-[8px] pt-7 pb-5 w-full px-3.5 sm:px-2 overflow-x-auto select-none [&::-webkit-scrollbar]:hidden"
                    style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
                >
                    {CHIPS_DATA.map((chip) => {
                        const active = selectedChip === chip.value;

                        return (
                            <div
                                key={chip.label}
                                className={`relative w-[47px] h-[47px] sm:w-[52px] sm:h-[52px] flex items-center justify-center cursor-pointer transition-all duration-200 select-none shrink-0 ${
                                    active ? "-translate-y-1.5 scale-105" : "hover:scale-105"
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

                {/* ================= RECENT RESULT BAR ================= */}
                <div className="bg-black h-[42px] px-2.5 flex items-center w-full mt-2 select-none overflow-hidden">
                    <span className="font-bold text-[14px] sm:text-[15px] text-white whitespace-nowrap pr-2.5">
                        Recent Result
                    </span>
                    <ul
                        className="flex items-center gap-[8px] overflow-x-auto overflow-y-hidden grow min-w-0 [&::-webkit-scrollbar]:hidden m-0 p-0 list-none"
                        style={{
                            scrollbarWidth: "none",
                            msOverflowStyle: "none",
                        }}
                    >
                        {Array.isArray(result) && result.length > 0 ? (
                            result.map((item, index) => {
                                const val = String(
                                    item?.gameResult ?? item?.winner ?? item?.result ?? item?.num ?? item ?? ""
                                ).trim();

                                return (
                                    <li
                                        key={index}
                                        onClick={() => onSelectResult && onSelectResult(item)}
                                        className="shrink-0"
                                    >
                                        <a
                                            className="flex w-[40px] h-[40px] rounded-full items-center justify-center font-extrabold text-[13px] border-2 box-border cursor-pointer transition-transform hover:scale-105"
                                            style={getResultStyle(val)}
                                        >
                                            {val || "1"}
                                        </a>
                                    </li>
                                );
                            })
                        ) : (
                            ["1", "1", "1", "2", "2", "10"].map((val, idx) => (
                                <li key={idx} className="shrink-0">
                                    <a
                                        className="flex w-[32px] h-[32px] rounded-full items-center justify-center font-extrabold text-[13px] border-2 box-border cursor-pointer transition-transform hover:scale-105"
                                        style={getResultStyle(val)}
                                    >
                                        {val}
                                    </a>
                                </li>
                            ))
                        )}
                    </ul>
                </div>
            </div>
        </div>
    );
};

export default FullMarketCard09002;