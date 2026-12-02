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
    { label: "100", value: 100, img: "/chips1.svg", fontSize: "10px" },
    { label: "200", value: 200, img: "/chips1.svg", fontSize: "10px" },
    { label: "500", value: 500, img: "/chips1.svg", fontSize: "10px" },
    { label: "5k", value: 5000, img: "/chips5.svg", fontSize: "11px" },
    { label: "10k", value: 10000, img: "/chips10.svg", fontSize: "10px" },
    { label: "25k", value: 25000, img: "/chips20.svg", fontSize: "10px" },
    { label: "50k", value: 50000, img: "/chips1k.svg", fontSize: "9px" },
    { label: "100k", value: 100000, img: "/chips1k.svg", fontSize: "8px" },
];

const FullMarketCard09001 = ({
    options = [],
    eventId = "88.0019",
    eventNames = "LUCKY 0 TO 9",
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

    const [selectedChip, setSelectedChip] = useState(null); // No chip selected by default until clicked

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
                odds: opt.back?.odds || 1.95,
                value: opt.back?.value || 0,
                index,
            })),
        [options]
    );

    // Profit/Loss calculation for each runner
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

                // Group-based matching for ODD/EVEN, RED/BLACK, HIGH/LOW etc
                if (opt.isGroup) {
                    // If group bet matches this option
                    if (isThisRunner) {
                        total += isBack ? favour : -against;
                    }
                } else {
                    if (isThisRunner) {
                        total += isBack ? favour : -against;
                    } else {
                        total += isBack ? -against : favour;
                    }
                }
            }

            return total.toFixed(0);
        },
        [placedBets, roundId, eventId]
    );

    // Direct bet placement on box click like 99.0001 (CT3055)
    const handleBoxClick = async (opt) => {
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

        const oddsValue = Number(opt.back?.odds ?? 1.95);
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
            market: opt.marketName || "LUCKY 0 TO 9",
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

    // Box background styling
    const getBoxStyle = (label) => {
        const l = String(label).toUpperCase();
        if (l === "0") {
            return { background: "#256028" };
        }
        if (["1", "3", "5", "7", "9", "RED", "ODD"].includes(l)) {
            return { background: "#e1282a" };
        }
        return { background: "linear-gradient(-180deg, #211e1e 1%, #000 99%)" };
    };

    // Find option matching label
    const getOptionByLabel = (label) => {
        const found = options.find(
            (o) => String(o.label).toUpperCase() === String(label).toUpperCase()
        );
        if (found) return found;

        return {
            label,
            selectionId: label,
            marketId: "09001",
            mid: roundId,
            gameId: eventId,
            back: { odds: 1.95, value: 0 },
            lay: { odds: 0, value: 0 },
            status: "ONLINE",
        };
    };

    const row1Labels = ["0", "1", "2", "3", "4"];
    const row2Labels = ["5", "6", "7", "8", "9"];
    const row3Labels = ["EVEN", "RED", "BLACK", "ODD"];

    const renderBetBox = (label) => {
        const opt = getOptionByLabel(label);
        const pl = calculateBetValues(opt);
        const plNum = Number(pl);
        const isBoxSuspended = isSuspended || opt.status === "SUSPEND" || opt.status === "SUSPENDED";
        const isTextRow = ["EVEN", "RED", "BLACK", "ODD"].includes(label);

        return (
            <div
                key={label}
                role="button"
                tabIndex={0}
                onClick={() => handleBoxClick(opt)}
                style={{
                    ...getBoxStyle(label),
                    border: "2px solid #ff433f",
                }}
                className={`box_player flex-1 h-[76px] sm:h-[82px] rounded-[4px] relative flex flex-col items-center justify-center cursor-pointer transition-transform duration-100 select-none overflow-hidden active:scale-95 ${isBoxSuspended ? "locked opacity-60 cursor-not-allowed" : "no_win"
                    }`}
            >
                {isBoxSuspended ? (
                    isTextRow ? (
                        <div className="relative w-full h-full flex items-center justify-center">
                            <span className="locked-label absolute inset-0 flex items-center justify-center text-white/30 font-extrabold text-[18px] sm:text-[20px] uppercase tracking-wide leading-none select-none">
                                {label}
                            </span>
                            <div className="lock-only relative z-10 flex items-center justify-center">
                                <FaLock className="text-white/80 text-[18px] sm:text-[20px] drop-shadow-sm" />
                            </div>
                        </div>
                    ) : (
                        <div className="lock-only flex items-center justify-center w-full h-full">
                            <FaLock className="text-white/80 text-[20px] sm:text-[22px] drop-shadow-sm" />
                        </div>
                    )
                ) : (
                    <h2 className="text-white font-extrabold text-[18px] sm:text-[20px] uppercase tracking-wide leading-none m-0">
                        {label}
                    </h2>
                )}

                {/* Profit / Loss Badge */}
                {plNum !== 0 && !isBoxSuspended && (
                    <span
                        className={`runner-pl-badge absolute bottom-[4px] px-2 py-[1px] rounded-[3px] text-[10px] sm:text-[11px] font-bold text-center pointer-events-none ${plNum > 0
                                ? "profit bg-[#c7c7c7] text-[#22c55e]"
                                : "loss bg-[#c7c7c7] text-[#ef4444]"
                            }`}
                    >
                        {plNum > 0 ? `P: ${plNum}` : `L: ${Math.abs(plNum)}`}
                    </span>
                )}
            </div>
        );
    };

    const getResultBadgeStyle = (val) => {
        const v = String(val ?? "").trim();
        const numVal = parseInt(v, 10);
        if (v === "0" || numVal === 0) {
            return { background: "linear-gradient(-180deg, #105d24 1%, #196631 99%)" };
        }
        if ([1, 3, 5, 7, 9].includes(numVal) || v.toUpperCase() === "RED" || v.toUpperCase() === "ODD") {
            return { background: "linear-gradient(-180deg, #e1282a 1%, #e1272c 99%)" };
        }
        return { background: "linear-gradient(-180deg, #211e1e 1%, #000000 99%)" };
    };

    return (
        <div className="lucky09-page lucky09-fullmarket-wrapper w-full bg-[#000000] text-white">
            {/* ================= BETTING GRID ================= */}
            <div className="lucky09-content-wrap px-[8px] sm:px-[12px] pt-1">
                <section className="bet_zone lucky09-bet-grid flex flex-col gap-[6px] w-full">
                    {/* ROW 1 (0, 1, 2, 3, 4) */}
                    <div className="down_set flex w-full gap-[6px]">
                        {row1Labels.map(renderBetBox)}
                    </div>

                    {/* ROW 2 (5, 6, 7, 8, 9) */}
                    <div className="down_set flex w-full gap-[6px]">
                        {row2Labels.map(renderBetBox)}
                    </div>

                    {/* ROW 3 (EVEN, RED, BLACK, ODD) */}
                    <div className="down_set flex w-full gap-[6px]">
                        {row3Labels.map(renderBetBox)}
                    </div>
                </section>
            </div>

            {/* ================= FUNCTION ZONE (CHIPS) ================= */}
            <div
                className="flex items-center justify-start sm:justify-center gap-[5px] sm:gap-[7px] pt-6 pb-4 w-full px-3 overflow-x-auto select-none [&::-webkit-scrollbar]:hidden"
                style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
            >
                {CHIPS_DATA.map((chip) => {
                    const active = selectedChip === chip.value;

                    return (
                        <div
                            key={chip.label}
                            className={`relative w-[42px] h-[42px] sm:w-[48px] sm:h-[48px] flex items-center justify-center cursor-pointer transition-all duration-200 select-none shrink-0 ${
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
            <div className="bg-[#b3b0b0] h-[42px] px-2.5 flex items-center w-full mt-2 select-none overflow-hidden">
                <span className="font-extrabold text-[14px] sm:text-[15px] text-black whitespace-nowrap pr-2.5">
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
                                        className="flex w-[32px] h-[28px] rounded-full items-center justify-center font-extrabold text-[15px] text-white cursor-pointer transition-transform hover:scale-105"
                                        style={getResultBadgeStyle(val)}
                                    >
                                        {val || "0"}
                                    </a>
                                </li>
                            );
                        })
                    ) : (
                        // Default sample fallback
                        ["2", "1", "9", "3", "1", "7", "0"].map((val, idx) => (
                            <li key={idx} className="shrink-0">
                                <a
                                    className="flex w-[32px] h-[28px] rounded-full items-center justify-center font-extrabold text-[15px] text-white cursor-pointer transition-transform hover:scale-105"
                                    style={getResultBadgeStyle(val)}
                                >
                                    {val}
                                </a>
                            </li>
                        ))
                    )}
                </ul>
            </div>
        </div>
    );
};

export default FullMarketCard09001;
