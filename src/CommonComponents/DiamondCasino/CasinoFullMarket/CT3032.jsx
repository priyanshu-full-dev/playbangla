import React, { useEffect, useState } from "react";
import CT3032CasinoIframe from "../CasinoIframe/CT3032";
import FixedCasinoVideo, { useIframeHeight } from "../FixedCasinoVideo";

import FullMarketCards3 from "../FullMarketCards/FullMarketCard3";

import DragonTiger from "../Result/DragonTiger";

function CT3032({ gameId, data, socketDis, result, iframeUrl }) {
  const [selectedResult, setSelectedResult] = useState(null);
  const [showDt20, setShowDt20] = useState(false);
  const [roundId, setRoundId] = useState(null);
  const [selfSuspend, setSelfSuspend] = useState(false);
  const { iframeWrapperRef, iframeHeight } = useIframeHeight();

  const defaultCardProps = {
    layout: "col",
    bgColor: "#72bbef",
    cardWidth: "110px",
    cardPadding: "4px 0",
    shadow: "0 2px 7px 1px #67828be6",
    labelColor: "black",
    oddsColor: "black",
    valueColor: "black",
  };

  const gameData = Array.isArray(data) ? data : data || [];

  const isSuspended = gameData?.status === "SUSPEND" || socketDis;

  useEffect(() => {
    const newRoundId = gameData?.roundId;

    if (newRoundId !== undefined) {
      setRoundId(newRoundId);
    }
  }, [gameData]);

  const groupedOptions = [
    {
      title: "WINNER",
      options: [
        {
          label: "Dragon",
          odds: 2,
          value: "50000",
          selectionId: "dragon",
          marketId: `${gameId}-1`,
          market: "WINNER",
          mid: roundId,
          game_id: gameId,
        },
        {
          label: "Tiger",
          odds: 2,
          value: "50000",
          selectionId: "tiger",
          marketId: `${gameId}-1`,
          market: "WINNER",
          mid: roundId,
          game_id: gameId,
        },
        {
          label: "Tie",
          odds: 11,
          value: "50000",
          selectionId: "tie",
          marketId: `${gameId}-1`,
          market: "WINNER",
          mid: roundId,
          game_id: gameId,
        },
      ],
      min: 50,
      max: 25000,
    },
  ];

  return (
    <div className="w-full">
      {/* Iframe */}
      <FixedCasinoVideo wrapperRef={iframeWrapperRef}>
        <CT3032CasinoIframe
          gameId={gameId}
          data={data}
          setSelfSuspend={(bool) => setSelfSuspend(bool)}
          iframeUrl={iframeUrl}
        />
      </FixedCasinoVideo>

      {/* Market Groups */}
      <div style={{ paddingTop: `${iframeHeight + 2}px` }}>
        {groupedOptions.map(
          (group, idx) =>
            group.options?.length > 0 && (
              <FullMarketCards3
                key={idx}
                title={group.title}
                options={group.options}
                min={group.min}
                max={group.max}
                {...defaultCardProps}
                eventId={gameId}
                eventNames={"20-20 Dragon Tiger"}
                isSuspended={isSuspended}
              />
            ),
        )}
      </div>

      {/* Recent Results */}
      {/* {Array.isArray(data?.result) && data?.result?.length > 0 && (
        <div className="bg-black px-2 flex justify-start items-center overflow-x-scroll max-w-[100vw] mt-2 py-1.5 overflow-y-hidden">
          <p
            className="text-white font-bold text-[0.9rem]"
            style={{ textWrap: "nowrap" }}
          >
            Recent Result
          </p>
          <div className="flex gap-2 pl-2 grow">
            {data?.result?.map((item, index) => (
              <button
                key={index}
                onClick={() => {
                  setSelectedResult(item);
                  setShowDt20(true);
                }}
                className={`${
                  item?.result == "1"
                    ? "bg-[#72bbef]"
                    : item?.result == "2"
                      ? "bg-[#f9a9ba]"
                      : "bg-yellow-300"
                } w-8 h-6 rounded-full text-[12.5px] text-black font-bold grid place-items-center`}
              >
                {item?.result == "1" ? "D" : "T"}
              </button>
            ))}
          </div>
        </div>
      )} */}

      {Array.isArray(result) && result.length > 0 && (
        <div className="bg-black h-[42px] px-2.5 flex items-center w-full mt-1 select-none overflow-hidden">
          <p className="text-white font-bold text-[14px] sm:text-[15px] whitespace-nowrap shrink-0 pr-2.5">
            Recent Result
          </p>

          <div
            className="flex items-center gap-[9px] overflow-x-auto overflow-y-hidden grow min-w-0 [&::-webkit-scrollbar]:hidden"
            style={{
              scrollbarWidth: "none",
              msOverflowStyle: "none",
            }}
          >
            {result.map((item, index) => {
              const winner = String(item?.winner || "").toUpperCase();

              const isDragon = winner === "DRAGON" || winner === "D";
              const isTiger = winner === "TIGER" || winner === "T";

              return (
                <button
                  key={item?.roundId || index}
                  type="button"
                  onClick={() => {
                    setSelectedResult(item);
                    setShowDt20(true);
                  }}
                  className={`w-[32px] h-[28px] rounded-full text-black font-bold text-[12px] flex items-center justify-center shrink-0 active:scale-95 transition-transform shadow-sm cursor-pointer ${
                    isDragon
                      ? "bg-[#72bbef]"
                      : isTiger
                        ? "bg-[#f9a9ba]"
                        : "bg-yellow-300"
                  }`}
                >
                  {isDragon ? "D" : isTiger ? "T" : "Tie"}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <DragonTiger
        isOpen={showDt20}
        onClose={() => setShowDt20(false)}
        result={selectedResult}
        gameId={gameId}
      />
    </div>
  );
}

export default CT3032;
