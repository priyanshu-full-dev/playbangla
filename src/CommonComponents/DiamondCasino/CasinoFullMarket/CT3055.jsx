import React, { useEffect, useRef, useState } from "react";

import CT3055CasinoIframe from "../CasinoIframe/CT3055";
import FullMarketCard3055 from "../FullMarketCards/FullMarketCard3055";
import CT3055Result from "../Result/CT3055Result";
import FixedCasinoVideo from "../FixedCasinoVideo";

function CT3055({
  gameId,
  data,
  socketDis,
  result,
  iframeUrl,
}) {
  const [selectedResult, setSelectedResult] =
    useState(null);

  const [showResult, setShowResult] =
    useState(false);

  const [selfSuspend, setSelfSuspend] =
    useState(false);

  const iframeWrapperRef = useRef(null);

  const [iframeHeight, setIframeHeight] = useState(
    typeof window !== "undefined"
      ? Math.min(320, Math.round((window.innerWidth * 9) / 16))
      : 220,
  );

  /* =========================================================
     SOCKET ROUND
  ========================================================= */

  const round = data?.data ?? data ?? {};

  const marketArr = Array.isArray(round?.marketArr)
    ? round.marketArr
    : [];

  const roundId = round?.roundId;

  /* =========================================================
     IFRAME HEIGHT
  ========================================================= */

  useEffect(() => {
    const element = iframeWrapperRef.current;

    if (!element) return;

    const updateHeight = () => {
      const nextHeight = element.offsetHeight;

      setIframeHeight((prevHeight) =>
        prevHeight === nextHeight
          ? prevHeight
          : nextHeight,
      );
    };

    updateHeight();

    const resizeObserver =
      new ResizeObserver(updateHeight);

    resizeObserver.observe(element);

    return () => {
      resizeObserver.disconnect();
    };
  }, []);



  const isSuspended =
    round?.status === "SUSPEND" ||
    round?.status === "SUSPENDED" ||
    selfSuspend;


  const recentResults = Array.isArray(result)
    ? result.slice(0, 10)
    : [];

  /* =========================================================
     RESULT WINNER NORMALIZE
  ========================================================= */

  const getResultWinner = (item) => {
    const winner = String(item?.winner ?? "")
      .toUpperCase()
      .trim();

    /*
     * Direct socket/history winner values
     */

    if (winner === "PLAYER") return "PLAYER";

    if (winner === "BANKER") return "BANKER";

    if (winner === "TIE") return "TIE";

    /*
     * Short values
     */

    if (winner === "P") return "PLAYER";

    if (winner === "B") return "BANKER";

    if (winner === "T") return "TIE";

    /*
     * Numeric winner values
     */

    if (winner === "1") return "PLAYER";

    if (winner === "2") return "BANKER";

    if (winner === "3") return "TIE";

    /*
     * Old result field fallback
     */

    const resultValue = String(
      item?.result ?? "",
    )
      .toUpperCase()
      .trim();

    if (resultValue === "PLAYER") {
      return "PLAYER";
    }

    if (resultValue === "BANKER") {
      return "BANKER";
    }

    if (resultValue === "TIE") {
      return "TIE";
    }

    if (
      resultValue === "1" ||
      resultValue === "P"
    ) {
      return "PLAYER";
    }

    if (
      resultValue === "2" ||
      resultValue === "B"
    ) {
      return "BANKER";
    }

    if (
      resultValue === "3" ||
      resultValue === "T"
    ) {
      return "TIE";
    }

    return "";
  };

  /* =========================================================
     RESULT BUTTON CONFIG
  ========================================================= */

  const getResultButtonConfig = (item) => {
    const winner = getResultWinner(item);

    if (winner === "PLAYER") {
      return {
        label: "P",
        background:
          "linear-gradient(180deg, #168eea 0%, #0871c9 100%)",
      };
    }

    if (winner === "BANKER") {
      return {
        label: "B",
        background:
          "linear-gradient(180deg, #c73b4d 0%, #9f1f31 100%)",
      };
    }

    if (winner === "TIE") {
      return {
        label: "T",
        background:
          "linear-gradient(180deg, #18a956 0%, #08773a 100%)",
      };
    }

    return {
      label: "-",
      background:
        "linear-gradient(180deg, #888 0%, #555 100%)",
    };
  };

  /* =========================================================
     GET RESULT MID
  ========================================================= */

  const getResultMid = (item) => {
    return (
      item?.mid ||
      item?.roundId ||
      item?.round_id ||
      ""
    );
  };

  return (
    <div className="relative w-full">
      {/* =====================================================
          CASINO TV
      ===================================================== */}

      <FixedCasinoVideo wrapperRef={iframeWrapperRef}>
        <CT3055CasinoIframe
          gameId={gameId}
          data={data}
          setSelfSuspend={setSelfSuspend}
          iframeUrl={iframeUrl}
        />
      </FixedCasinoVideo>

      {/* =====================================================
          MARKETS
      ===================================================== */}

      <div
        style={{
          paddingTop: `${iframeHeight + 2}px`,
        }}
      >
        <FullMarketCard3055
          eventId={round?.eventId || gameId}
          roundId={roundId}
          eventNames="baccarat"
          isSuspended={isSuspended}
          marketArr={marketArr}
        />
      </div>

      {/* =====================================================
          RECENT RESULT
      ===================================================== */}

      {recentResults.length > 0 && (
        <div className="bg-black h-[42px] px-2.5 flex items-center w-full mt-1 select-none overflow-hidden">
          {/* TITLE */}
          <p className="text-white font-bold text-[14px] sm:text-[15px] whitespace-nowrap shrink-0 pr-2.5">
            Recent Result
          </p>

          {/* RESULT BUTTONS */}
          <div
            className="flex items-center gap-[6px] overflow-x-auto overflow-y-hidden grow min-w-0 [&::-webkit-scrollbar]:hidden"
            style={{
              scrollbarWidth: "none",
              msOverflowStyle: "none",
            }}
          >
            {recentResults.map((item, index) => {
              const config = getResultButtonConfig(item);
              const resultMid = getResultMid(item);

              return (
                <button
                  key={resultMid || index}
                  type="button"
                  onClick={() => {
                    if (!resultMid) return;
                    setSelectedResult(item);
                    setShowResult(true);
                  }}
                  className="w-[28px] h-[28px] min-w-[28px] rounded-full text-white font-bold text-[12px] flex items-center justify-center shrink-0 active:scale-95 transition-transform shadow-sm cursor-pointer"
                  style={{
                    background: config.background,
                    boxShadow: "inset 0 1px 1px rgba(255,255,255,0.25)",
                  }}
                >
                  {config.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* =====================================================
          RESULT POPUP
      ===================================================== */}

      <CT3055Result
        isOpen={showResult}
        onClose={() => {
          setShowResult(false);

          setSelectedResult(null);
        }}
        mid={selectedResult}
        result={selectedResult}
        gameId={gameId}
      />
    </div>
  );
}

export default CT3055;