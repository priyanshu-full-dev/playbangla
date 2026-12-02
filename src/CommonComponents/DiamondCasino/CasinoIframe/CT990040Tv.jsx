/* eslint-disable react/prop-types */
import { useEffect, useMemo, useRef, useState } from "react";
import TimerOverlay from "./TimerOverlay";
import UniversalCasinoIframe from "../UniversalCasinoIframe";

const CT990040Tv = ({ gameId = "99.0040", data, setSelfSuspend, iframeUrl }) => {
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

  const roundId =
    diamondData?.roundId || diamondData?.mid || data?.roundId || data?.mid || "";
  const status = String(diamondData?.status || data?.status || "").toUpperCase();
  const isSuspended =
    status === "SUSPEND" || status === "SUSPENDED" || status === "CLOSED";

  const rawSeconds = Number(
    diamondData?.leftSec ??
      diamondData?.seconds ??
      diamondData?.autotime ??
      data?.leftSec ??
      data?.seconds ??
      0
  );

  const totalTime = Number(
    diamondData?.initialLeftSec ||
      diamondData?.leftSecBase ||
      data?.initialLeftSec ||
      data?.leftSecBase ||
      15
  );

  const badgeResult =
    diamondData?.badgeresult ||
    diamondData?.badgeResult ||
    data?.badgeresult ||
    data?.badgeResult;

  const [displayTime, setDisplayTime] = useState(0);
  const targetTimeRef = useRef(0);
  const lastSyncRef = useRef(Date.now());
  const prevMidRef = useRef(null);

  useEffect(() => {
    if (isSuspended || !roundId) {
      setDisplayTime(0);
      targetTimeRef.current = 0;
      return;
    }

    const currentSec = Math.max(0, rawSeconds);

    if (prevMidRef.current !== roundId) {
      prevMidRef.current = roundId;
      targetTimeRef.current = currentSec;
      lastSyncRef.current = Date.now();
      setDisplayTime(currentSec);
      return;
    }

    targetTimeRef.current = currentSec;
    lastSyncRef.current = Date.now();
  }, [roundId, rawSeconds, isSuspended]);

  useEffect(() => {
    if (isSuspended || targetTimeRef.current <= 0) {
      setDisplayTime(0);
      return;
    }

    const interval = setInterval(() => {
      const elapsed = (Date.now() - lastSyncRef.current) / 1000;
      const remaining = Math.max(0, Math.ceil(targetTimeRef.current - elapsed));

      setDisplayTime(remaining);

      if (remaining <= 0) {
        clearInterval(interval);
      }
    }, 100);

    return () => clearInterval(interval);
  }, [isSuspended, rawSeconds, roundId]);

  useEffect(() => {
    if (typeof setSelfSuspend === "function") {
      setSelfSuspend(displayTime <= 2);
    }
  }, [displayTime, setSelfSuspend]);

  return (
    <div className="bg-black aspect-video relative w-full overflow-hidden">
      <div className="relative w-full aspect-video bg-black">
        <UniversalCasinoIframe
          gameId={gameId || "99.0040"}
          iframeUrl={iframeUrl}
        />
        {badgeResult && (
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute left-0 bottom-1/2 w-full p-[5px] box-content flex justify-center z-20">
              <div
                className="px-[8px] py-[6px] min-h-[20px] text-[14px] leading-[21px] font-semibold text-black uppercase rounded-[16px_2px]"
                style={{
                  background: "linear-gradient(-180deg, #fd8f3b 0%, #fd3523 100%)",
                }}
              >
                {badgeResult}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Top Right: Timer */}
      <div className="absolute inset-0 z-[10] flex flex-col justify-start p-1 pointer-events-none">
        <div className="flex justify-between items-start">
          <div />
          <TimerOverlay
            mid={roundId}
            gameTime={isSuspended ? 0 : displayTime}
            totalTime={totalTime}
          />
        </div>
      </div>

      {/* Top Left: RID */}
      <div className="absolute top-0 left-0 z-[10] !bg-[#00000066] px-1.5 py-0.5 rounded-br-[2px]">
        <p className="text-white text-[10px] sm:text-[11px] font-bold leading-tight whitespace-nowrap">
          RID: {roundId || ""}
        </p>
      </div>
    </div>
  );
};

export default CT990040Tv;
