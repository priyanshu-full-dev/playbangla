import { useEffect, useMemo, useRef, useState } from "react";
import TimerOverlay from "./TimerOverlay";
import UniversalCasinoIframe from "../UniversalCasinoIframe";

const CARD_BASE_PATH = "/card";

const CountdownCircle = ({ timeLeft, initialTime }) => {
  const percentage = initialTime > 0 ? (timeLeft / initialTime) * 100 : 0;
  const angle = 360 * (percentage / 100);
  const color = timeLeft > 10 ? "#22c55e" : "#ef4444";

  return (
    <div className="relative w-12 h-12 m-2">
      <div className="absolute inset-0 rounded-full border-[6px] border-gray-700" />

      <div
        className="absolute inset-0 rounded-full"
        style={{
          background: `conic-gradient(${color} ${angle}deg, transparent 0deg)`,
          WebkitMask:
            "radial-gradient(circle 70% at center, transparent 71%, black 72%)",
          mask: "radial-gradient(circle 70% at center, transparent 71%, black 72%)",
        }}
      />

      <div className="absolute inset-[6px] rounded-full bg-black flex items-center justify-center">
        <span className="text-white font-bold text-sm">
          {Math.max(0, Math.floor(timeLeft))}
        </span>
      </div>
    </div>
  );
};

const CardImage = ({ value }) => {
  const safeValue = value && value !== "0" ? String(value) : "0";
  const [src, setSrc] = useState(`${CARD_BASE_PATH}/${safeValue}.png`);

  useEffect(() => {
    setSrc(`${CARD_BASE_PATH}/${safeValue}.png`);
  }, [safeValue]);

  return (
    <img
      src={src}
      alt={`card-${safeValue}`}
      className="w-[32px] sm:w-[24px] md:w-[26px] h-auto object-contain select-none pointer-events-none border border-[#aaa] rounded-[2px]"
      draggable="false"
      loading="eager"
      onError={() => {
        if (src !== `${CARD_BASE_PATH}/0.png`) {
          setSrc(`${CARD_BASE_PATH}/0.png`);
        }
      }}
    />
  );
};

const CardsGroup = ({ player }) => {
  const cards = [
    player?.card_1 ?? "0",
    player?.card_2 ?? "0",
    player?.card_3 ?? "0",
  ];

  return (
    <div className="flex items-center gap-[2px]">
      {cards.map((value, index) => (
        <CardImage key={index} value={value} />
      ))}
    </div>
  );
};

const CT3081CasinoIframe = ({ gameId, data, setSelfSuspend, iframeUrl }) => {
  const [round, setRound] = useState(null);
  const [timeLeft, setTimeLeft] = useState(0);

  const initialTimeRef = useRef(0);
  const startTimeRef = useRef(0);
  const rafRef = useRef(null);
  const currentRoundRef = useRef(null);

  const diamondData = useMemo(() => {
    return (
      data?.diamondCasinoOdds ||
      data?.data?.diamondCasinoOdds ||
      data?.data ||
      data ||
      {}
    );
  }, [data]);

  const playerA = useMemo(() => {
    return (
      diamondData?.cardsArr?.PLAYER_A ||
      diamondData?.cards?.PLAYER_A ||
      diamondData?.PLAYER_A || { card_1: "0", card_2: "0", card_3: "0" }
    );
  }, [diamondData]);

  const playerB = useMemo(() => {
    return (
      diamondData?.cardsArr?.PLAYER_B ||
      diamondData?.cards?.PLAYER_B ||
      diamondData?.PLAYER_B || { card_1: "0", card_2: "0", card_3: "0" }
    );
  }, [diamondData]);

  useEffect(() => {
    const newRoundId = String(
      diamondData?.roundId ||
        diamondData?.eventId ||
        data?.roundId ||
        data?.eventId ||
        "",
    );

    if (!newRoundId) return;

    const apiTime = Number(
      diamondData?.leftSec ??
        diamondData?.seconds ??
        data?.leftSec ??
        data?.seconds ??
        0,
    );

    const baseTime = Number(
      diamondData?.leftSecBase ?? data?.leftSecBase ?? apiTime,
    );

    setRound(diamondData);

    if (newRoundId !== currentRoundRef.current) {
      currentRoundRef.current = newRoundId;
      initialTimeRef.current = baseTime;
      startTimeRef.current = Date.now();
      setTimeLeft(apiTime);
    } else {
      const elapsed = (Date.now() - startTimeRef.current) / 1000;
      const localRemaining = initialTimeRef.current - elapsed;

      if (Math.abs(localRemaining - apiTime) > 1.5) {
        startTimeRef.current =
          Date.now() - (initialTimeRef.current - apiTime) * 1000;
        setTimeLeft(apiTime);
      }
    }
  }, [diamondData, data]);

  useEffect(() => {
    const tick = () => {
      if (!initialTimeRef.current || !startTimeRef.current) {
        rafRef.current = requestAnimationFrame(tick);
        return;
      }

      const elapsed = (Date.now() - startTimeRef.current) / 1000;
      let remaining = initialTimeRef.current - elapsed;

      if (remaining < 0) remaining = 0;

      setTimeLeft(remaining);
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  useEffect(() => {
    if (typeof setSelfSuspend === "function") {
      setSelfSuspend(timeLeft <= 3);
    }
  }, [timeLeft, setSelfSuspend]);

  return (
    <>
      <div className="bg-black aspect-video relative w-full h-full overflow-hidden">
        <UniversalCasinoIframe
          gameId={gameId || "99.0014"}
          iframeUrl={iframeUrl}
        />

        <div className="absolute inset-0 z-10 pointer-events-none">
          <div className="flex justify-between items-start px-2 sm:px-3 pt-1 sm:pt-2">
            <p className="text-white bg-[#00000066] text-[10px] font-bold">
              RID:{" "}
              {round?.roundId ||
                round?.eventId ||
                data?.roundId ||
                data?.eventId ||
                "----"}
            </p>

            <TimerOverlay
              mid={data?.roundId}
              gameTime={data?.status === "SUSPEND" ? 0 : Number(data?.leftSec)}
              totalTime={30}
            />
          </div>

          <div className="absolute top-[28px] sm:top-[30px] left-0 right-0 px-3 sm:px-4 flex justify-between items-start"></div>
        </div>
      </div>

      <div className="w-[70%] m-auto flex justify-between mt-3">
        <div>
          <CardsGroup player={playerA} />
        </div>
        <div>
          <CardsGroup player={playerB} />
        </div>
      </div>
    </>
  );
};

export default CT3081CasinoIframe;
