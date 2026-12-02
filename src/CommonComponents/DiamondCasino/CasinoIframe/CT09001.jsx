import React, { useEffect, useMemo, useRef, useState } from "react";
import TimerOverlay from "./TimerOverlay";

const WHEEL_SECTORS = [
    { num: "0", color: "#235d24", textColor: "#ffffff" }, // Green
    { num: "1", color: "#ec0403", textColor: "#ffffff" }, // Red
    { num: "2", color: "#000000", textColor: "#ffffff" }, // Black
    { num: "3", color: "#ec0403", textColor: "#ffffff" }, // Red
    { num: "4", color: "#000000", textColor: "#ffffff" }, // Black
    { num: "5", color: "#ec0403", textColor: "#ffffff" }, // Red
    { num: "6", color: "#000000", textColor: "#ffffff" }, // Black
    { num: "7", color: "#ec0403", textColor: "#ffffff" }, // Red
    { num: "8", color: "#000000", textColor: "#ffffff" }, // Black
    { num: "9", color: "#ec0403", textColor: "#ffffff" }, // Red
];

const CT09001CasinoIframe = ({ data, setSelfSuspend, result }) => {
    const canvasRef = useRef(null);
    const [isWheelSettled, setIsWheelSettled] = useState(false);

    const rotationRef = useRef(-Math.PI / 2); // 12 o'clock idle position
    const currentRoundRef = useRef(null);
    const animFrameRef = useRef(null);

    // Spin animation state
    const spinStateRef = useRef({
        isSpinning: false,
        startTime: 0,
        duration: 5500, // 5 to 6 seconds spin
        startAngle: -Math.PI / 2,
        targetAngle: -Math.PI / 2,
        settled: false,
        lastRoundId: null,
    });

    const diamondData = useMemo(() => {
        return (
            data?.diamondCasinoOdds?.data ||
            data?.diamondCasinoOdds ||
            data?.data?.diamondCasinoOdds ||
            data?.data ||
            data ||
            {}
        );
    }, [data]);

    const roundId = useMemo(() => {
        return String(
            diamondData?.roundId ||
            data?.roundId ||
            data?.diamondCasinoOdds?.roundId ||
            "----"
        );
    }, [diamondData, data]);

    const status = useMemo(() => {
        return String(
            diamondData?.status ||
            data?.status ||
            data?.diamondCasinoOdds?.status ||
            "ONLINE"
        ).toUpperCase();
    }, [diamondData, data]);

    const isSettlement = useMemo(() => {
        return Number(
            diamondData?.isSettlement ??
            data?.isSettlement ??
            0
        );
    }, [diamondData, data]);

    const leftSec = useMemo(() => {
        return Number(
            diamondData?.leftSec ??
            diamondData?.left_sec ??
            diamondData?.seconds ??
            data?.leftSec ??
            data?.left_sec ??
            data?.seconds ??
            0
        );
    }, [diamondData, data]);

    // Timer logic: Socket sends ~45 down to 26 during betting (20s duration), then 0 / SUSPEND
    // User requirement: "soket se second 40 aa rha h ok lekin hame ya dikhana chhai 20 hi 20 se 0 hoga"
    const displaySec = useMemo(() => {
        if (status === "SUSPEND" || status === "SUSPENDED" || isSettlement !== 0) {
            return 0;
        }
        if (leftSec > 25) {
            return Math.min(20, Math.max(0, leftSec - 25));
        }
        return 0;
    }, [status, isSettlement, leftSec]);

    const isSuspended =
        status === "SUSPEND" ||
        status === "SUSPENDED" ||
        isSettlement !== 0 ||
        displaySec === 0 ||
        (leftSec >= 0 && leftSec <= 25);

    // Winning number extraction from socket or API
    const gameResult = useMemo(() => {
        // 1. Direct winner string/number field
        const directWinner =
            diamondData?.winner ??
            diamondData?.win ??
            diamondData?.gameResult ??
            data?.winner ??
            data?.win ??
            data?.badgeresult;

        if (
            directWinner !== null &&
            directWinner !== undefined &&
            typeof directWinner !== "object" &&
            String(directWinner).trim() !== "" &&
            !String(directWinner).includes("[object")
        ) {
            return String(directWinner).trim();
        }

        // 2. Check marketArr from socket for WINNER market runner
        const markets = diamondData?.marketArr || data?.marketArr || [];
        if (Array.isArray(markets) && markets.length > 0) {
            const winnerMarket = markets.find(
                (m) => String(m?.marketName || m?.market).toUpperCase() === "WINNER"
            );
            if (Array.isArray(winnerMarket?.runners)) {
                const winRunner = winnerMarket.runners.find(
                    (r) => String(r?.result || r?.status).toUpperCase() === "WINNER"
                );
                if (winRunner && winRunner.selectionId !== undefined) {
                    return String(winRunner.selectionId).trim();
                }
            }
        }

        // 3. Result or resultsArr array from socket payload
        const list =
            diamondData?.result ||
            diamondData?.resultsArr ||
            diamondData?.data?.result ||
            diamondData?.data?.resultsArr ||
            data?.result ||
            data?.resultsArr ||
            data?.diamondCasinoOdds?.result ||
            data?.diamondCasinoOdds?.resultsArr ||
            data?.data?.result ||
            data?.data?.resultsArr;

        if (Array.isArray(list) && list.length > 0) {
            // Check if matching roundId exists in list
            const matchingRound = roundId && roundId !== "----"
                ? list.find((r) => String(r?.roundId || r?.mid).trim() === String(roundId).trim())
                : null;
            const targetObj = matchingRound || (isSuspended ? list[0] : null);
            if (targetObj) {
                const rw = targetObj?.winner ?? targetObj?.gameResult ?? targetObj?.win;
                if (
                    rw !== null &&
                    rw !== undefined &&
                    typeof rw !== "object" &&
                    String(rw).trim() !== "" &&
                    !String(rw).includes("[object")
                ) {
                    return String(rw).trim();
                }

                // Also check inside targetObj.results
                const subResults = targetObj?.results;
                if (Array.isArray(subResults)) {
                    const subWinnerMarket = subResults.find(
                        (m) => String(m?.marketName || m?.market).toUpperCase() === "WINNER"
                    );
                    if (Array.isArray(subWinnerMarket?.runners)) {
                        const winRunner = subWinnerMarket.runners.find(
                            (r) => String(r?.result || r?.status).toUpperCase() === "WINNER"
                        );
                        if (winRunner && winRunner.selectionId !== undefined) {
                            return String(winRunner.selectionId).trim();
                        }
                    }
                }
            }
        }

        // 4. Fallback: recent results list matching this roundId or first item
        const activeResults = Array.isArray(result) && result.length > 0 ? result : [];
        if (activeResults.length > 0) {
            const matching = roundId && roundId !== "----"
                ? activeResults.find((r) => String(r?.roundId || r?.mid).trim() === String(roundId).trim())
                : null;
            const target = matching || (isSuspended ? activeResults[0] : null);
            if (target) {
                const w = target?.winner ?? target?.gameResult ?? target?.result ?? target?.win;
                if (
                    w !== null &&
                    w !== undefined &&
                    typeof w !== "object" &&
                    String(w).trim() !== "" &&
                    !String(w).includes("[object")
                ) {
                    return String(w).trim();
                }
            }
        }

        return null;
    }, [diamondData, data, result, roundId, isSuspended]);

    // Sync state on round change
    useEffect(() => {
        if (roundId && roundId !== "----" && roundId !== currentRoundRef.current) {
            currentRoundRef.current = roundId;
            if (!isSuspended) {
                spinStateRef.current.isSpinning = false;
                spinStateRef.current.settled = false;
                spinStateRef.current.lastRoundId = roundId;
                setIsWheelSettled(false);
            }
        }

        if (typeof setSelfSuspend === "function") {
            setSelfSuspend(displaySec <= 2 || isSuspended);
        }
    }, [roundId, displaySec, isSuspended, setSelfSuspend]);

    // Trigger spin when suspended (displaySec === 0 or status === SUSPEND)
    useEffect(() => {
        const shouldSpin = isSuspended;

        if (shouldSpin && !spinStateRef.current.isSpinning && !spinStateRef.current.settled) {
            const arc = (2 * Math.PI) / WHEEL_SECTORS.length;
            const chosenWinner =
                gameResult !== null && gameResult !== undefined && String(gameResult).trim() !== ""
                    ? String(gameResult).trim()
                    : String(parseInt(String(roundId).replace(/\D/g, "").slice(-2) || "7", 10) % 10);

            const targetIndex = WHEEL_SECTORS.findIndex(
                (s) => String(s.num) === String(chosenWinner)
            );

            if (targetIndex !== -1) {
                const startAngle = rotationRef.current;
                const targetSectorBase = -Math.PI / 2 - (targetIndex * arc + arc / 2);

                // 6 full revolutions for realistic 5-6s spin
                const extraRotations = 6 * 2 * Math.PI;
                let delta = (targetSectorBase - (startAngle + extraRotations)) % (2 * Math.PI);
                if (delta < 0) delta += 2 * Math.PI;

                const finalTarget = startAngle + extraRotations + delta;

                spinStateRef.current = {
                    isSpinning: true,
                    startTime: performance.now(),
                    duration: 5500, // 5.5s spin duration
                    startAngle,
                    targetAngle: finalTarget,
                    settled: false,
                    lastRoundId: roundId,
                    chosenWinner,
                };
                setIsWheelSettled(false);
            }
        }
    }, [isSuspended, gameResult, roundId]);

    // Update target sector if confirmed gameResult arrives while spinning
    useEffect(() => {
        if (
            spinStateRef.current.isSpinning &&
            !spinStateRef.current.settled &&
            gameResult !== null &&
            gameResult !== undefined &&
            String(gameResult).trim() !== spinStateRef.current.chosenWinner
        ) {
            const arc = (2 * Math.PI) / WHEEL_SECTORS.length;
            const targetIndex = WHEEL_SECTORS.findIndex(
                (s) => String(s.num) === String(gameResult).trim()
            );
            if (targetIndex !== -1) {
                const startAngle = spinStateRef.current.startAngle;
                const targetSectorBase = -Math.PI / 2 - (targetIndex * arc + arc / 2);
                const extraRotations = 6 * 2 * Math.PI;
                let delta = (targetSectorBase - (startAngle + extraRotations)) % (2 * Math.PI);
                if (delta < 0) delta += 2 * Math.PI;
                spinStateRef.current.targetAngle = startAngle + extraRotations + delta;
                spinStateRef.current.chosenWinner = String(gameResult).trim();
            }
        }
    }, [gameResult]);

    // Draw 10-Sector Roulette Wheel on Canvas
    const drawWheel = (ctx, angle) => {
        const size = 400;
        const center = size / 2;
        const radius = 196;
        const numSectors = WHEEL_SECTORS.length;
        const arc = (2 * Math.PI) / numSectors;

        ctx.clearRect(0, 0, size, size);

        // Draw 10 Sectors
        ctx.save();
        ctx.translate(center, center);
        ctx.rotate(angle);

        for (let i = 0; i < numSectors; i++) {
            const sectorAngle = i * arc;
            const sector = WHEEL_SECTORS[i];

            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.arc(0, 0, radius, sectorAngle, sectorAngle + arc);
            ctx.closePath();

            ctx.fillStyle = sector.color;
            ctx.fill();

            // Draw Sector Number (Upright under pointer, top facing outer rim, feet facing center)
            ctx.save();
            const textAngle = sectorAngle + arc / 2;
            const textDist = radius * 0.70;
            const tx = Math.cos(textAngle) * textDist;
            const ty = Math.sin(textAngle) * textDist;

            ctx.translate(tx, ty);
            ctx.rotate(textAngle + Math.PI / 2);
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillStyle = sector.textColor;
            ctx.font = "900 46px Arial, Helvetica, sans-serif";
            ctx.fillText(sector.num, 0, 0);
            ctx.restore();
        }

        ctx.restore();
    };

    // Wheel Animation loop
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");

        const animate = (currentTime) => {
            const spin = spinStateRef.current;

            if (spin.isSpinning) {
                const elapsed = currentTime - spin.startTime;
                const progress = Math.min(1, elapsed / spin.duration);

                // Ease Out Cubic for smooth realistic deceleration
                const ease = 1 - Math.pow(1 - progress, 3);
                rotationRef.current =
                    spin.startAngle + (spin.targetAngle - spin.startAngle) * ease;

                if (progress >= 1) {
                    spin.isSpinning = false;
                    spin.settled = true;
                    rotationRef.current = spin.targetAngle;
                    setIsWheelSettled(true);
                }
            }

            drawWheel(ctx, rotationRef.current);
            animFrameRef.current = requestAnimationFrame(animate);
        };

        animFrameRef.current = requestAnimationFrame(animate);

        return () => {
            if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
        };
    }, []);

    // Trophy celebration GIF appears ONLY AFTER the wheel has fully stopped spinning
    const showWinnerGif = isWheelSettled && !spinStateRef.current.isSpinning && Boolean(gameResult);

    return (
        <div className="lucky09-page w-full bg-[#000000] select-none">
            {/* ================= STREAM & WHEEL SECTION ================= */}
            <div className="relative w-full overflow-hidden px-[10px] pt-[2px] pb-[8px] min-h-[380px] sm:min-h-[420px] flex flex-col justify-between bg-black">
                {/* Background GIF Layer */}
                <div
                    className="lucky09-bg-layer"
                    style={{
                        position: "absolute",
                        inset: 0,
                        background: "url(/wheelmainbg.gif) center center / cover no-repeat",
                        zIndex: 0,
                    }}
                />

                {/* Dark Overlay on Top of Background */}
                <div
                    className="lucky09-bg-dim"
                    style={{
                        position: "absolute",
                        inset: 0,
                        zIndex: 1,
                        background: "rgba(0, 0, 0, 0.68)",
                        pointerEvents: "none",
                    }}
                />

                {/* Top Header Bar (RID + Timer) */}
                <div className="lucky09-header-bar relative z-10 flex items-center justify-between w-full min-h-[54px] px-1">
                    {/* Round ID */}
                    <div className="round-id text-white text-[11px] font-bold tracking-[0.2px]">
                        RID: {roundId}
                    </div>

                    {/* TimerOverlay component mapped to exact 20s countdown */}
                    <div className="timer-overlay relative flex items-center justify-end">
                        <TimerOverlay
                            mid={roundId}
                            gameTime={isSuspended ? 0 : displaySec}
                            totalTime={20}
                        />
                    </div>
                </div>

                {/* Center Wheel Wrap */}
                <div className="wheel-wrap-center relative z-10 flex flex-col items-center justify-center my-auto py-2">
                    <div className="the_wheel relative w-full max-w-[340px] sm:max-w-[380px] md:max-w-[400px] mx-auto aspect-square flex items-center justify-center">
                        {/* Top Wheel Pointer */}
                        <div
                            className="wheel-pointer absolute -top-[14px] left-1/2 -translate-x-1/2 z-20"
                            style={{
                                width: 0,
                                height: 0,
                                borderLeft: "15px solid transparent",
                                borderRight: "15px solid transparent",
                                borderTop: "30px solid #f5c20c",
                            }}
                        />

                        {/* Winner Celebration Trophy GIF overlay directly over top pointer ONLY after wheel settles */}
                        {showWinnerGif && (
                            <img
                                src="/luckyresult.gif"
                                alt="Winner Result"
                                className="wheel-winner-gif absolute -top-[20px] left-[56%] -translate-x-1/2 w-[78px] sm:w-[88px] h-auto z-30 pointer-events-none object-contain animate-bounce"
                            />
                        )}

                        {/* Canvas Wheel */}
                        <div className="wheel-spin-layer w-full h-full flex items-center justify-center relative">
                            <canvas
                                ref={canvasRef}
                                width={400}
                                height={400}
                                className="wheel-canvas w-full h-full object-contain block"
                            />

                            {/* Exact Perfectly Centered Wheel Hub Image */}
                            <img
                                alt="Center Logo"
                                className="wheel-center-logo absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[30%] h-[30%] object-contain pointer-events-none z-10"
                                draggable="false"
                                src="/wheelbg.png"
                            />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CT09001CasinoIframe;
