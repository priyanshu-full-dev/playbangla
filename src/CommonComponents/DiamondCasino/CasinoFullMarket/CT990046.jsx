import { useEffect, useRef, useState } from "react";
import CT990046Tv from "../CasinoIframe/CT990046Tv";
import FullMarketCard990046 from "../FullMarketCards/FullMarketCard990046";
import CT990046Result from "../Result/CT990046Result";
import FixedCasinoVideo from "../FixedCasinoVideo";

function getCardImage(runnerName = "") {
  const name = String(runnerName).toUpperCase().trim();

  if (name === "HEART KING") return "/cards/HEARTKING.png";
  if (name === "SPADE KING") return "/cards/SPADEKING.png";
  if (name === "DIAMOND KING") return "/cards/DIAMONDKING.png";
  if (name === "CLUB KING") return "/cards/CLUBKING.png";

  return "";
}


function getWinnerImage(winner = "") {
  const code = String(winner).toUpperCase().trim();

  if (code === "CK" || code === "CLUB KING") {
    return "/card/CK_.png";
  }

  if (code === "DK" || code === "DIAMOND KING") {
    return "/card/DK_.png";
  }

  if (code === "HK" || code === "HEART KING") {
    return "/card/HK_.png";
  }

  if (code === "SK" || code === "SPADE KING") {
    return "/card/SK_.png";
  }

  return "";
}

function CT990046({ gameId, data, socketDis, result, iframeUrl }) {
  const [selectedResult, setSelectedResult] = useState(null);
  const [showTeen, setShowTeen] = useState(false);
  const [selfSuspend, setSelfSuspend] = useState(false);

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

  const roundId = data?.roundId;

  const markets = Array.isArray(data?.marketArr)
    ? data.marketArr
    : [];

  const mapRunner = (runner, market) => {
    const selectionId = runner?.selectionId;

    const runnerName =
      market?.runnersName?.[selectionId] ||
      runner?.name ||
      String(selectionId || "");

    const backPrice = runner?.price?.back?.[0];
    const layPrice = runner?.price?.lay?.[0];

    return {
      label: runnerName,

      cardSrc: getCardImage(runnerName),

      back: {
        odds: backPrice?.price ?? 0,
        value: backPrice?.size ?? 0,
      },

      lay: {
        odds: layPrice?.price ?? 0,
        value: layPrice?.size ?? 0,
      },

      selectionId,

      marketId: market?.marketId,

      mid: roundId,

      gstatus: runner?.status,

      status: runner?.status,

      gameId,

      marketName: market?.marketName,

      marketIndex: market?.index,
    };
  };

  const isSuspended =
    data?.status === "SUSPEND" ||
    data?.status === "SUSPENDED"

  return (
    <div className="w-full">
      {/* ================= CASINO TV ================= */}

      <FixedCasinoVideo wrapperRef={iframeWrapperRef}>
        <CT990046Tv
          gameId={gameId}
          data={data}
          setSelfSuspend={setSelfSuspend}
          iframeUrl={iframeUrl}
        />
      </FixedCasinoVideo>

      {/* ================= MARKETS ================= */}

      <div style={{ paddingTop: `${iframeHeight + 2}px` }}>
        {markets.map((market, index) => {
          const marketRunners = Array.isArray(market?.runners)
            ? market.runners
            : [];

          const options = marketRunners.map((runner) =>
            mapRunner(runner, market),
          );

          const allRunnersSuspended =
            marketRunners.length > 0 &&
            marketRunners.every(
              (runner) =>
                runner?.status === "SUSPEND" ||
                runner?.status === "SUSPENDED",
            );

          const marketSuspended =
            isSuspended || allRunnersSuspended;

          return (
            <div
              key={market?.marketId || index}
              className={index !== 0 ? "mt-1.5" : ""}
            >
              <FullMarketCard990046
                title={market?.marketName || ""}
                options={options}
                min={market?.min ?? 100}
                max={market?.max ?? 500000}
                eventId={gameId}
                eventNames="CARD RACE"
                isSuspended={marketSuspended}
                suspendRunner={true}
                roundId={roundId}
                marketId={market?.marketId}
                marketIndex={market?.index}
                marketName={market?.marketName}
              />
            </div>
          );
        })}
      </div>

      {/* ================= RECENT RESULTS ================= */}
      {Array.isArray(result) && result.length > 0 && (
        <div className="bg-black h-[42px] px-2.5 flex items-center w-full mt-1 select-none overflow-hidden">
          {/* TITLE */}
          <p className="text-white font-bold text-[14px] sm:text-[15px] whitespace-nowrap shrink-0 pr-2.5">
            Recent Result
          </p>

          {/* RESULT BUTTONS */}
          <div
            className="flex items-center gap-[13px] overflow-x-auto overflow-y-hidden grow min-w-0 [&::-webkit-scrollbar]:hidden"
            style={{
              scrollbarWidth: "none",
              msOverflowStyle: "none",
            }}
          >
            {result.map((item, index) => {
              const winnerImage = getWinnerImage(item?.winner);

              return (
                <button
                  key={item?.roundId || index}
                  type="button"
                  onClick={() => {
                    setSelectedResult(item);
                    setShowTeen(true);
                  }}
                  className="w-[28px] h-[34px] min-w-[28px] bg-white rounded-[8px] overflow-hidden flex items-center justify-center border border-[#777] cursor-pointer transition-transform hover:scale-105 shrink-0 select-none"
                >
                  {winnerImage ? (
                    <img
                      src={winnerImage}
                      alt={item?.winner || "Winner"}
                      className="w-full h-full  pointer-events-none"
                    />
                  ) : (
                    <span className="text-[10px] text-black font-bold">
                      {item?.winner || "-"}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ================= RESULT MODAL ================= */}

      <CT990046Result
        isOpen={showTeen}
        onClose={() => setShowTeen(false)}
        result={selectedResult}
        gameId={gameId}
        gameName="20-20 CARD RACE"
      />
    </div>
  );
}

export default CT990046;