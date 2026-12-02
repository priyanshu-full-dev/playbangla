import React, { useEffect, useMemo, useRef, useState } from "react";
import TimerOverlay from "./TimerOverlay";
import { getDresult } from "../../../api";

// 54-Sector Dream Catcher Wheel Distribution (Exact indexing matching user screenshot)
const DREAM_SECTORS = [
  { num: "2", color: "#6397fa", textColor: "#000000" }, // 0 (12 o'clock under pointer)
  { num: "1", color: "#f5c54c", textColor: "#000000" }, // 1
  { num: "20", color: "#f07a43", textColor: "#000000" }, // 2
  { num: "1", color: "#f5c54c", textColor: "#000000" }, // 3
  { num: "2", color: "#6397fa", textColor: "#000000" }, // 4
  { num: "1", color: "#f5c54c", textColor: "#000000" }, // 5
  { num: "2", color: "#6397fa", textColor: "#000000" }, // 6
  { num: "1", color: "#f5c54c", textColor: "#000000" }, // 7
  { num: "5", color: "#c584ff", textColor: "#000000" }, // 8
  { num: "1", color: "#f5c54c", textColor: "#000000" }, // 9
  { num: "2", color: "#6397fa", textColor: "#000000" }, // 10
  { num: "10", color: "#60e173", textColor: "#000000" }, // 11
  { num: "1", color: "#f5c54c", textColor: "#000000" }, // 12
  { num: "5", color: "#c584ff", textColor: "#000000" }, // 13
  { num: "1", color: "#f5c54c", textColor: "#000000" }, // 14
  { num: "2", color: "#6397fa", textColor: "#000000" }, // 15
  { num: "1", color: "#f5c54c", textColor: "#000000" }, // 16
  { num: "5", color: "#c584ff", textColor: "#000000" }, // 17
  { num: "1", color: "#f5c54c", textColor: "#000000" }, // 18
  { num: "40", color: "#ed3f54", textColor: "#000000" }, // 19
  { num: "2", color: "#6397fa", textColor: "#000000" }, // 20
  { num: "1", color: "#f5c54c", textColor: "#000000" }, // 21
  { num: "2", color: "#6397fa", textColor: "#000000" }, // 22
  { num: "1", color: "#f5c54c", textColor: "#000000" }, // 23
  { num: "10", color: "#60e173", textColor: "#000000" }, // 24
  { num: "2", color: "#6397fa", textColor: "#000000" }, // 25
  { num: "1", color: "#f5c54c", textColor: "#000000" }, // 26 (6 o'clock)
  { num: "5", color: "#c584ff", textColor: "#000000" }, // 27
  { num: "1", color: "#f5c54c", textColor: "#000000" }, // 28
  { num: "2", color: "#6397fa", textColor: "#000000" }, // 29
  { num: "1", color: "#f5c54c", textColor: "#000000" }, // 30
  { num: "5", color: "#c584ff", textColor: "#000000" }, // 31
  { num: "2", color: "#6397fa", textColor: "#000000" }, // 32
  { num: "1", color: "#f5c54c", textColor: "#000000" }, // 33
  { num: "20", color: "#f07a43", textColor: "#000000" }, // 34
  { num: "1", color: "#f5c54c", textColor: "#000000" }, // 35
  { num: "2", color: "#6397fa", textColor: "#000000" }, // 36
  { num: "1", color: "#f5c54c", textColor: "#000000" }, // 37
  { num: "10", color: "#60e173", textColor: "#000000" }, // 38
  { num: "1", color: "#f5c54c", textColor: "#000000" }, // 39 (9 o'clock)
  { num: "2", color: "#6397fa", textColor: "#000000" }, // 40
  { num: "1", color: "#f5c54c", textColor: "#000000" }, // 41
  { num: "2", color: "#6397fa", textColor: "#000000" }, // 42
  { num: "1", color: "#f5c54c", textColor: "#000000" }, // 43
  { num: "5", color: "#c584ff", textColor: "#000000" }, // 44
  { num: "1", color: "#f5c54c", textColor: "#000000" }, // 45
  { num: "2", color: "#6397fa", textColor: "#000000" }, // 46
  { num: "1", color: "#f5c54c", textColor: "#000000" }, // 47
  { num: "5", color: "#c584ff", textColor: "#000000" }, // 48
  { num: "1", color: "#f5c54c", textColor: "#000000" }, // 49
  { num: "2", color: "#6397fa", textColor: "#000000" }, // 50
  { num: "1", color: "#f5c54c", textColor: "#000000" }, // 51
  { num: "10", color: "#60e173", textColor: "#000000" }, // 52
  { num: "1", color: "#f5c54c", textColor: "#000000" }, // 53
];

const SECTOR_ARC = (2 * Math.PI) / DREAM_SECTORS.length;
const IDLE_ROTATION = -Math.PI / 2 - SECTOR_ARC / 2;

const getSectorSvg = (res) => {
  const v = String(res || "").trim();
  if (v === "1" || v === "01") return "/sector01.svg";
  if (v === "2" || v === "02") return "/sector02.svg";
  if (v === "5" || v === "05") return "/sector05.svg";
  if (v === "10") return "/sector10.svg";
  if (v === "20") return "/sector20.svg";
  if (v === "40") return "/sector40.svg";
  return "/sector01.svg";
};

const CT09002CasinoIframe = ({ data, setSelfSuspend, result = [] }) => {
  const canvasRef = useRef(null);
  const [isWheelSettled, setIsWheelSettled] = useState(false);
  const [localResult, setLocalResult] = useState(result);

  useEffect(() => {
    if (Array.isArray(result) && result.length > 0) {
      setLocalResult(result);
    }
  }, [result]);

  const rotationRef = useRef(IDLE_ROTATION); // 12 o'clock idle position
  const animFrameRef = useRef(null);

  // Spin animation state
  const spinStateRef = useRef({
    isSpinning: false,
    startTime: 0,
    duration: 5000,
    startAngle: IDLE_ROTATION,
    targetAngle: IDLE_ROTATION,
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

  const roundId = diamondData?.roundId || data?.roundId || "--";

  const leftSec = useMemo(() => {
    const sec = Number(
      diamondData?.leftSec ??
      diamondData?.seconds ??
      data?.leftSec ??
      data?.seconds ??
      -1,
    );
    return isNaN(sec) ? -1 : sec;
  }, [diamondData, data]);

  const displaySec = useMemo(() => {
    if (leftSec < 0) return 0;
    if (leftSec >= 25 && leftSec <= 45) {
      return leftSec - 25;
    }
    return 0;
  }, [leftSec]);

  const isSuspended = useMemo(() => {
    const rawStatus = (diamondData?.status || data?.status || "").toUpperCase();
    if (
      rawStatus === "SUSPEND" ||
      rawStatus === "SUSPENDED" ||
      rawStatus === "CLOSED"
    ) {
      return true;
    }
    if (displaySec === 0) {
      return true;
    }
    if (leftSec >= 0 && leftSec <= 25) {
      return true;
    }
    return false;
  }, [diamondData, data, leftSec, displaySec]);

  // Winning number extraction from socket or API (matching CT09001 logic)
  const gameResult = useMemo(() => {
    // 1. Direct winner field from socket payload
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

    // 2. Result or results array from socket payload
    const list =
      diamondData?.result ||
      diamondData?.resultsArr ||
      diamondData?.results ||
      diamondData?.data?.result ||
      diamondData?.data?.resultsArr ||
      diamondData?.data?.results ||
      data?.result ||
      data?.resultsArr ||
      data?.results ||
      data?.diamondCasinoOdds?.result ||
      data?.diamondCasinoOdds?.resultsArr ||
      data?.diamondCasinoOdds?.results ||
      data?.data?.result ||
      data?.data?.resultsArr ||
      data?.data?.results;

    if (Array.isArray(list)) {
      const winnerMarket = list.find(
        (m) => String(m?.marketName || m?.market).toUpperCase() === "WINNER",
      );

      if (winnerMarket?.runners) {
        // Object format
        if (
          typeof winnerMarket.runners === "object" &&
          !Array.isArray(winnerMarket.runners)
        ) {
          const found = Object.entries(winnerMarket.runners).find(
            ([, v]) => String(v).toUpperCase() === "WINNER",
          );
          if (found && found[0] !== undefined) {
            return String(found[0]).trim();
          }
        }

        // Array format
        if (Array.isArray(winnerMarket.runners)) {
          const found = winnerMarket.runners.find(
            (r) => String(r?.result || r?.status).toUpperCase() === "WINNER",
          );
          if (found) {
            return String(found.selectionId ?? found.name ?? found.id).trim();
          }
        }
      }
    }

    // 3. Fallback: API result list matching this roundId
    const activeResults =
      Array.isArray(localResult) && localResult.length > 0
        ? localResult
        : Array.isArray(result)
          ? result
          : [];
    if (
      activeResults.length > 0 &&
      roundId &&
      roundId !== "--" &&
      roundId !== "----"
    ) {
      const matching = activeResults.find(
        (r) => String(r?.roundId || r?.mid).trim() === String(roundId).trim(),
      );
      if (matching) {
        const w =
          matching.winner ??
          matching.gameResult ??
          matching.result ??
          matching.win;
        if (
          w !== null &&
          w !== undefined &&
          typeof w !== "object" &&
          String(w).trim() !== "" &&
          !String(w).includes("[object")
        ) {
          return String(w).trim();
        }

        if (Array.isArray(matching.results)) {
          const wm = matching.results.find(
            (m) =>
              String(m?.marketName || m?.market).toUpperCase() === "WINNER",
          );
          if (Array.isArray(wm?.runners)) {
            const winRunner = wm.runners.find(
              (r) => String(r?.result).toUpperCase() === "WINNER",
            );
            if (winRunner) {
              return String(winRunner.selectionId).trim();
            }
          }
        }
      }
    }

    // 4. When suspended and API has latest result, use first result
    if (isSuspended && activeResults.length > 0) {
      const first = activeResults[0];
      const w =
        first?.winner ?? first?.gameResult ?? first?.result ?? first?.win;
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

    return null;
  }, [diamondData, data, result, localResult, roundId, isSuspended]);

  // Handle new round reset
  useEffect(() => {
    if (spinStateRef.current.lastRoundId !== roundId) {
      spinStateRef.current.isSpinning = false;
      spinStateRef.current.settled = false;
      spinStateRef.current.lastRoundId = roundId;
      rotationRef.current = IDLE_ROTATION;
      setIsWheelSettled(false);
    }

    if (typeof setSelfSuspend === "function") {
      setSelfSuspend(displaySec <= 2 || isSuspended);
    }
  }, [roundId, displaySec, isSuspended, setSelfSuspend]);

  // Auto-fetch latest API result during suspension if result not yet available
  useEffect(() => {
    if (
      !isSuspended ||
      gameResult !== null ||
      spinStateRef.current.isSpinning ||
      spinStateRef.current.settled
    ) {
      return;
    }

    let isMounted = true;
    const fetchLatest = async () => {
      try {
        const res = await getDresult("88.0020", "teen20", "88.0020");
        if (isMounted && res?.data?.data && Array.isArray(res.data.data)) {
          setLocalResult(res.data.data);
        }
      } catch (e) {
        // Ignore error
      }
    };

    fetchLatest();
    const interval = setInterval(fetchLatest, 1500);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [isSuspended, gameResult]);

  // Trigger spin when suspended (leftSec <= 25 or displaySec === 0)
  useEffect(() => {
    const shouldSpin = isSuspended && gameResult !== null;

    if (
      shouldSpin &&
      !spinStateRef.current.isSpinning &&
      !spinStateRef.current.settled
    ) {
      const arc = (2 * Math.PI) / DREAM_SECTORS.length;
      const targetIndices = [];
      const cleanWinner = String(Number(gameResult) || gameResult).trim();

      DREAM_SECTORS.forEach((s, idx) => {
        if (String(s.num) === cleanWinner) {
          targetIndices.push(idx);
        }
      });

      if (targetIndices.length > 0) {
        // Select an index deterministically based on roundId
        const roundCode = String(roundId);
        const charCode = roundCode.charCodeAt(roundCode.length - 1) || 0;
        const chosenIndex = targetIndices[charCode % targetIndices.length];
        const startAngle = rotationRef.current;
        const targetSectorBase = -Math.PI / 2 - (chosenIndex * arc + arc / 2);

        const extraRotations = 5 * 2 * Math.PI;
        let delta =
          (targetSectorBase - (startAngle + extraRotations)) % (2 * Math.PI);
        if (delta < 0) delta += 2 * Math.PI;

        const finalTarget = startAngle + extraRotations + delta;

        spinStateRef.current = {
          isSpinning: true,
          startTime: performance.now(),
          duration: 5000,
          startAngle,
          targetAngle: finalTarget,
          settled: false,
          lastRoundId: roundId,
        };
        setIsWheelSettled(false);
      }
    }
  }, [isSuspended, gameResult, roundId]);

  // Draw 54-Sector Dream Catcher Wheel
  const drawWheel = (ctx, angle) => {
    const size = 520;
    const center = size / 2;
    const radius = 254;
    const numSectors = DREAM_SECTORS.length;
    const arc = (2 * Math.PI) / numSectors;

    ctx.clearRect(0, 0, size, size);

    // Draw 54 Sectors
    ctx.save();
    ctx.translate(center, center);
    ctx.rotate(angle);

    for (let i = 0; i < numSectors; i++) {
      const sectorAngle = i * arc;
      const sector = DREAM_SECTORS[i];

      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, radius, sectorAngle, sectorAngle + arc);
      ctx.closePath();

      ctx.fillStyle = sector.color;
      ctx.fill();

      // Divider pins
      ctx.strokeStyle = "rgba(0, 0, 0, 0.4)";
      ctx.lineWidth = 1;
      ctx.stroke();

      // Outer sector numbers (tangential)
      ctx.save();
      const textAngle = sectorAngle + arc / 2;
      ctx.rotate(textAngle);
      ctx.translate(radius * 0.88, 0);
      ctx.rotate(Math.PI / 2);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = sector.textColor;
      ctx.font = "bold 13px Tahoma, Arial, sans-serif";
      ctx.fillText(sector.num, 0, 0);
      ctx.restore();
    }

    // Outer rim border (thin and sleek)
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.strokeStyle = "#1a1a1a";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.restore();
  };

  // Animation Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    const animate = (currentTime) => {
      const spin = spinStateRef.current;

      if (spin.isSpinning) {
        const elapsed = currentTime - spin.startTime;
        const progress = Math.min(1, elapsed / spin.duration);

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

  // ONLY show winner result when wheel is 100% finished spinning and settled
  const showWinnerResult =
    isWheelSettled && !spinStateRef.current.isSpinning && Boolean(gameResult);

  // Play winner audio once per settled round
  const playedSoundRoundRef = useRef(null);
  useEffect(() => {
    if (
      showWinnerResult &&
      roundId &&
      roundId !== "--" &&
      playedSoundRoundRef.current !== roundId
    ) {
      playedSoundRoundRef.current = roundId;
      try {
        const audio = new Audio("/dreamwinner.mp3");
        audio.play().catch(() => { });
      } catch (e) {
        // Ignore autoplay restrictions
      }
    }
  }, [showWinnerResult, roundId]);

  return (
    <div className="dreamcatcher-page w-full bg-[#000000] select-none">
      <div className="vitual-content">
        <div className="casinoStream dreamcatcher-stream relative w-full overflow-hidden min-h-[380px] sm:min-h-[420px] flex flex-col justify-between bg-black">
          {/* Background Layer with Radiant Rays BG */}
          <div
            className="dreamcatcher-bg-layer "
            style={{
              position: "absolute",
              inset: 0,
              background:
                "url(/dreamcatcher/dreammobilebg.png) center center / cover no-repeat",
              zIndex: 0,
            }}
          />
          <div
            className="dreamcatcher-bg-dim py-5"
            style={{
              position: "absolute",
              inset: 0,
              background: "rgba(0, 0, 0, 0.08)",
              zIndex: 1,
              pointerEvents: "none",
            }}
          />

          {/* Header Bar */}
          <div className="dreamcatcher-header-bar relative z-10 flex items-center justify-between w-full min-h-[20px] px-2">
            <div
              className="round-id"
              style={{
                color: "#111",
                fontSize: "12px",
                fontWeight: 700,
              }}
            >
              RID: {roundId}
            </div>
            <div className="timer-overlay">
              <TimerOverlay
                mid={roundId}
                gameTime={isSuspended ? 0 : displaySec}
                totalTime={20}
              />
            </div>
          </div>

          {/* Wheel Center */}
          <div className="wheel-wrap-center relative z-10 flex flex-col items-center justify-center my-auto py-10">
            <div className="the_wheel relative w-full max-w-[375px] s412:max-w-[395px] sm:max-w-[420px] md:max-w-[460px] mx-auto aspect-square flex items-center justify-center">
              {/* Top Pointer */}
              <div
                className="wheel-pointer absolute -top-[16px] left-1/2 -translate-x-1/2 z-20"
                style={{
                  width: 0,
                  height: 0,
                  borderLeft: "14px solid transparent",
                  borderRight: "14px solid transparent",
                  borderTop: "28px solid #f5c20c",
                  filter: "drop-shadow(0 2px 3px rgba(0,0,0,.55))",
                }}
              />

              {/* Wheel Canvas */}
              <div className="wheel-spin-layer w-full h-full flex items-center justify-center relative">
                <canvas
                  ref={canvasRef}
                  width={520}
                  height={520}
                  id="dreamcatcher-canvas"
                  className="wheel-canvas w-full h-full object-contain block"
                />

                {/* Settled Result Pop - ONLY WHEN WHEEL STOPS (Exact positioning matching original) */}
                {showWinnerResult && (
                  <img
                    src={getSectorSvg(gameResult)}
                    alt={`Winning Sector ${gameResult}`}
                    className="wheel-sector-result"
                  />
                )}

                {/* Wheel Center Logo */}
                <img
                  alt="Wheel Center"
                  className="wheel-center-logo absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[32%] h-[32%] object-contain pointer-events-none z-10"
                  draggable="false"
                  src="/wheelbg.png"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <style>
        {`
                    .dreamcatcher-page .dreamcatcher-bg-layer {
                        position: absolute;
                        inset: 0;
                        background: url(/dreamcatcher/dreammobilebg.png) center center / cover no-repeat;
                        z-index: 0;
                    }
                    .dreamcatcher-page .wheel-center-logo {
                        position: absolute;
                        top: 50%;
                        left: 50%;
                        width: 32%!important;
                        height: 32%!important;
                        transform: translate(-50%,-50%);
                        pointer-events: none;
                        z-index: 4;
                        object-fit: contain;
                    }
                    .dreamcatcher-page .wheel-pointer {
                        position: absolute;
                        top: -16px;
                        left: 50%;
                        transform: translate(-50%);
                        width: 0;
                        height: 0;
                        border-left: 14px solid transparent;
                        border-right: 14px solid transparent;
                        border-top: 28px solid #f5c20c;
                        z-index: 6;
                        filter: drop-shadow(0 2px 3px rgba(0,0,0,.55));
                    }
                    .dreamcatcher-page .wheel-sector-result {
                        position: absolute;
                        top: 10%;
                        left: 50%;
                        transform: translate(-50%);
                        transform-origin: top center;
                        width: 43%;
                        max-width: 175px;
                        height: auto;
                        z-index: 5;
                        pointer-events: none;
                        animation: dream-sector-pop .35s ease-out;
                        filter: drop-shadow(0 4px 10px rgba(0,0,0,.45));
                    }
                    @keyframes dream-sector-pop {
                        0% {
                            transform: translate(-50%) scale(.55);
                            opacity: 0;
                        }
                        to {
                            transform: translate(-50%) scale(1);
                            opacity: 1;
                        }
                    }
                `}
      </style>
    </div>
  );
};

export default CT09002CasinoIframe;
