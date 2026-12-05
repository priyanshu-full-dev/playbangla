import React, { useEffect, useRef, useState } from "react";

import FullMarketCards3044 from "../FullMarketCards/FullMarketCard3044";
import CT3044CasinoIframe from "../CasinoIframe/CT3044";
import PokerOneDay from "../Result/PokerOneDay";
import FixedCasinoVideo from "../FixedCasinoVideo";
import { selectSiteTopHeaderColor } from "../../../utils/helper/commonSelectors";
import { useSelector } from "react-redux";

function CT3044({ gameId, data, socketDis, result, iframeUrl }) {
  const [selectedResult, setSelectedResult] = useState(null);
  const [showTeen20, setShowTeen20] = useState(false);
  const [roundId, setRoundId] = useState(null);
  const [selfSuspend, setSelfSuspend] = useState(false);
  const TopHeaderColor = useSelector(selectSiteTopHeaderColor());
  const iframeWrapperRef = useRef(null);
  const [iframeHeight, setIframeHeight] = useState(
    typeof window !== "undefined"
      ? Math.min(320, Math.round((window.innerWidth * 9) / 16))
      : 220,
  );

  useEffect(() => {
    const updateHeight = () => {
      if (iframeWrapperRef.current) {
        setIframeHeight(iframeWrapperRef.current.offsetHeight);
      }
    };

    updateHeight();

    const resizeObserver = new ResizeObserver(updateHeight);

    if (iframeWrapperRef.current) {
      resizeObserver.observe(iframeWrapperRef.current);
    }

    window.addEventListener("resize", updateHeight);

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener("resize", updateHeight);
    };
  }, []);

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

  const gameData = Array.isArray(data) ? data : data?.data?.t2 || [];

  useEffect(() => {
    const newRoundId = data?.roundId || gameData?.[0]?.mid;
    if (newRoundId !== undefined) {
      setRoundId(newRoundId);
    }
  }, [data, gameData]);

  const groupedOptions = (data?.marketArr || []).map((market) => ({
    title: market.marketName,
    options: market.runners.map((r, i) => ({
      label: market.runnersName?.[String(r.selectionId)] || "",
      odds: r.price?.back?.[0]?.price ?? 0,
      value: String(r.price?.back?.[0]?.size ?? 0),
      selectionId: r.selectionId,
      marketId: market.marketId,
      market: market.marketName,
      mid: roundId,
      game_id: gameId,
    })),
    min: market.min,
    max: market.max,
    isSuspended: market?.runners?.every((r) => r?.status === "SUSPEND"),
  }));

  return (
    <div className="w-full">
      {/* Fixed Iframe */}
      <FixedCasinoVideo wrapperRef={iframeWrapperRef}>
        <CT3044CasinoIframe
          gameId={gameId}
          data={data}
          setSelfSuspend={setSelfSuspend}
          iframeUrl={iframeUrl}
        />

        <div className="uc-poker-markets-scroll bg-white">
          <div className="pokerMarkets" id="marketScroll">
            <div className="poker-con">
              <div className="row">
                <div className="col-6 playerA">
                  <span
                    style={{
                      background: `linear-gradient(180deg, ${
                        TopHeaderColor?.start || "#045662"
                      }, ${TopHeaderColor?.end || "#045662"})`,
                    }}
                    className="!text-[black]"
                  >
                    PLAYER A
                  </span>
                </div>
                <div className="col-6 playerB">
                  <span
                    style={{
                      background: `linear-gradient(180deg, ${
                        TopHeaderColor?.start || "#045662"
                      }, ${TopHeaderColor?.end || "#045662"})`,
                    }}
                    className="!text-[black]"
                  >
                    PLAYER B
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </FixedCasinoVideo>

      {/* Dynamic Space */}
      <div style={{ paddingTop: `${iframeHeight + 2}px` }}>
        {groupedOptions.map(
          (group, idx) =>
            group.options?.length > 0 && (
              <FullMarketCards3044
                key={idx}
                title={group.title}
                options={group.options}
                min={group.min}
                max={group.max}
                {...defaultCardProps}
                eventId={gameId}
                eventNames="20-20 POKER"
                isSuspended={group.isSuspended}
              />
            ),
        )}

        {/* Recent Results */}
        {Array.isArray(result) && result.length > 0 && (
          <div className="bg-black h-[42px] px-2.5 flex items-center w-full mt-1 select-none overflow-hidden">
            {/* TITLE */}
            <p className="text-white font-bold text-[14px] sm:text-[15px] whitespace-nowrap shrink-0 pr-2.5">
              Recent Result
            </p>

            {/* RESULT BUTTONS */}
            <div
              className="flex items-center gap-[8px] overflow-x-auto overflow-y-hidden grow min-w-0 [&::-webkit-scrollbar]:hidden"
              style={{
                scrollbarWidth: "none",
                msOverflowStyle: "none",
              }}
            >
              {result.map((item, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => {
                    setSelectedResult(item);
                    setShowTeen20(true);
                  }}
                  className={`${
                    item?.winner === "PLAYER A" || item?.winner === "A"
                      ? "bg-[#72bbef]"
                      : item?.winner === "PLAYER B" || item?.winner === "B"
                        ? "bg-[#f9a9ba]"
                        : "bg-yellow-300"
                  } w-[28px] h-[28px] min-w-[32px] rounded-full text-black font-bold text-[12px] flex items-center justify-center shrink-0 active:scale-95 transition-transform shadow-sm cursor-pointer`}
                >
                  {item?.winner === "PLAYER A" || item?.winner === "A"
                    ? "A"
                    : item?.winner === "PLAYER B" || item?.winner === "B"
                      ? "B"
                      : "T"}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <PokerOneDay
        isOpen={showTeen20}
        onClose={() => setShowTeen20(false)}
        result={selectedResult}
        gameId={gameId}
      />
    </div>
  );
}

export default CT3044;
