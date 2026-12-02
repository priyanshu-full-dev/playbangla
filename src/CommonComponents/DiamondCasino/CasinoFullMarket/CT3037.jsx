import React, { useState, useMemo } from "react";
import CT3040CasinoIframe from "../CasinoIframe/CT3040";
import FullMarketCards5 from "../FullMarketCards/FullMarketCards5";
import AAAMatchResult from "../Result/AAA";
import CT3037CasinoIframe from "../CasinoIframe/CT3037";
import FullMarketCard3037 from "../FullMarketCards/FullMarketCard3037";

function CT3037({ gameId, data, socketDis, iframeUrl }) {
  const [selectedResult, setSelectedResult] = useState(null);
  const [showLucky7, setShowLucky7] = useState(false);
  const [selfSuspend, setSelfSuspend] = useState(false);

  // Normalize feed
  const gameData = Array.isArray(data) ? data : data?.data?.t2 || [];
  const isSuspended = gameData?.[0]?.gstatus !== "ACTIVE" || socketDis || selfSuspend;

  // Keep a stable memo for results array
  const recentResults = useMemo(() => data?.data?.results || [], [data]);
  console.log("CT3037 gameData:", data);

  return (
    <div className="relative w-full">
      {/* Game video/iframe surface */}
      <div className="relative w-full h-full overflow-hidden">
        <CT3037CasinoIframe
          gameId={gameId}
          data={data}
          setSelfSuspend={(bool) => setSelfSuspend(bool)}
          iframeUrl={iframeUrl}
        />
      </div>

      {/* Single market layout instance (Winner + 3 mini markets + Cards) */}
      <div className="mt-2">
        <FullMarketCard3037
          eventId={gameId}
          eventNames="aaa"
          isSuspended={isSuspended}
          data={gameData}
        />
      </div>

      {/* Recent results ribbon */}
      {Array.isArray(recentResults) && recentResults.length > 0 && (
        <div className="bg-black px-2 flex justify-start items-center overflow-x-scroll max-w-[100vw] mt-2 py-4 max-[575px]:py-0 overflow-y-hidden">
          <p className="text-white font-bold text-[0.9rem] max-[500px]:text-[0.8rem] max-[575px]:min-w-24">
            Recent Result
          </p>
          <div className="flex gap-2 pl-2 grow">
            {recentResults.map((item, index) => {
              const raw = String(item?.result ?? item?.winner ?? "").toUpperCase().trim();
              const isAndar = raw === "1" || raw === "A" || raw.includes("ANDAR") || raw.endsWith("A");
              const label = isAndar ? "A" : "B";

              return (
                <button
                  key={index}
                  onClick={() => {
                    setSelectedResult(item?.mid);
                    setShowLucky7(true);
                  }}
                  className={`${
                    isAndar ? "bg-[#72bbef]" : "bg-[#f9a9ba]"
                  } w-[28px] h-[28px] min-w-[28px] rounded-full text-[13px] text-black font-extrabold flex items-center justify-center shrink-0 active:scale-95 transition-transform shadow-sm cursor-pointer`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* aaa modal */}
      <AAAMatchResult
        isOpen={showLucky7}
        onClose={() => setShowLucky7(false)}
        mid={selectedResult}
        gameId={gameId}
      />
    </div>
  );
}

export default CT3037;
