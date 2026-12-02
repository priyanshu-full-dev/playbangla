import React, { useMemo } from "react";
import { useSelector } from "react-redux";
import { AnimatePresence, motion } from "framer-motion";
import { FaTrophy } from "react-icons/fa";
import { IoClose } from "react-icons/io5";
import { selectSiteHeaderColor } from "../../../utils/helper/commonSelectors";

const PLAYER_CONFIG = [
  { key: "PLAYER_8", label: "Player 8", num: "8" },
  { key: "PLAYER_9", label: "Player 9", num: "9" },
  { key: "PLAYER_10", label: "Player 10", num: "10" },
  { key: "PLAYER_11", label: "Player 11", num: "11" },
];

const normalize = (value) =>
  String(value ?? "")
    .toUpperCase()
    .trim();

const getResultMarkets = (result) => {
  if (Array.isArray(result?.results)) return result.results;
  if (Array.isArray(result?.resultsArr)) return result.resultsArr;
  if (Array.isArray(result?.data?.resultsArr)) return result.data.resultsArr;
  return [];
};

const getResultCards = (result) => {
  const source =
    result?.cards || result?.cardsArr || result?.data?.cardsArr || {};

  return {
    PLAYER_8: Array.isArray(source?.PLAYER_8)
      ? source.PLAYER_8.filter(Boolean)
      : [],
    PLAYER_9: Array.isArray(source?.PLAYER_9)
      ? source.PLAYER_9.filter(Boolean)
      : [],
    PLAYER_10: Array.isArray(source?.PLAYER_10)
      ? source.PLAYER_10.filter(Boolean)
      : [],
    PLAYER_11: Array.isArray(source?.PLAYER_11)
      ? source.PLAYER_11.filter(Boolean)
      : [],
  };
};

const isWinnerValue = (value) => {
  if (value === true) return true;
  if (value === false || value === null || value === undefined || value === "") {
    return false;
  }
  const normalized = normalize(value);
  if (
    normalized === "WINNER" ||
    normalized === "WIN" ||
    normalized === "WON" ||
    normalized === "YES" ||
    normalized === "TRUE" ||
    normalized === "1"
  ) {
    return true;
  }
  const number = Number(value);
  return Number.isFinite(number) && number > 0;
};

const getMarketRunners = (market) => {
  if (!market) return [];
  const runnersName =
    market?.runnersName && typeof market.runnersName === "object"
      ? market.runnersName
      : {};

  if (Array.isArray(market?.runners)) {
    return market.runners.map((runner, index) => {
      const selectionId = String(runner?.selectionId ?? index);
      return {
        selectionId,
        label:
          runnersName?.[selectionId] ||
          runner?.name ||
          runner?.runnerName ||
          selectionId,
        win: isWinnerValue(
          runner?.result ?? runner?.statusResult ?? runner?.winner
        ),
      };
    });
  }

  if (market?.runners && typeof market.runners === "object") {
    const selectionIds =
      Object.keys(runnersName).length > 0
        ? Object.keys(runnersName)
        : Object.keys(market.runners);

    return selectionIds.map((selectionId) => {
      const runnerValue = market.runners?.[selectionId];
      if (runnerValue && typeof runnerValue === "object") {
        return {
          selectionId,
          label:
            runnersName?.[selectionId] ||
            runnerValue?.name ||
            runnerValue?.runnerName ||
            selectionId,
          win: isWinnerValue(
            runnerValue?.result ??
              runnerValue?.statusResult ??
              runnerValue?.winner
          ),
        };
      }
      return {
        selectionId,
        label: runnersName?.[selectionId] || selectionId,
        win: isWinnerValue(runnerValue),
      };
    });
  }

  return [];
};

const getDirectWinnerNumber = (result) => {
  const winner = normalize(
    result?.winner || result?.win || result?.result || result?.res || ""
  );
  const matched = winner.match(/(8|9|10|11)/);
  if (matched) return matched[1];
  const winMap = {
    "1": "8",
    "2": "9",
    "3": "10",
    "4": "11",
  };
  return winMap[winner] || "";
};

const buildResultRows = (result) => {
  const markets = getResultMarkets(result);
  const directWinnerNumber = getDirectWinnerNumber(result);

  return markets.map((market) => {
    const runners = getMarketRunners(market);
    const marketName = String(market?.marketName || "");
    const isWinnerMarket = normalize(marketName) === "WINNER";
    const hasBackendWinner = runners.some((runner) => runner.win);

    const finalRunners =
      isWinnerMarket && !hasBackendWinner && directWinnerNumber
        ? runners.map((runner) => {
            const runnerNumber =
              normalize(runner.label).match(/(8|9|10|11)/)?.[1] || "";
            return {
              ...runner,
              win: runnerNumber === directWinnerNumber,
            };
          })
        : runners;

    return {
      marketId: market?.marketId || `${marketName}-${market?.index}`,
      title: marketName,
      runners: finalRunners,
    };
  });
};

const CT990022Result = ({
  isOpen,
  onClose,
  gameId,
  result,
  gameName = "32 CARDS - A",
}) => {
  const headerColor = useSelector(selectSiteHeaderColor());

  const resultView = useMemo(() => {
    return {
      cards: getResultCards(result),
      rows: buildResultRows(result),
    };
  }, [result]);

  const winnerNumber = useMemo(() => {
    const winnerRow = resultView.rows.find(
      (r) => normalize(r.title) === "WINNER"
    );
    if (winnerRow) {
      const winRunner = winnerRow.runners.find((run) => run.win);
      if (winRunner) {
        const match = normalize(winRunner.label).match(/(8|9|10|11)/);
        if (match) return match[1];
      }
    }
    return getDirectWinnerNumber(result);
  }, [resultView, result]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[999999] font-sans flex items-start justify-center bg-black/60 px-2 pt-2 sm:pt-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.94, y: -20 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.94, y: -20 }}
            transition={{ duration: 0.22 }}
            className="bg-white rounded-lg shadow-2xl w-full max-w-[365px] sm:max-w-[380px] overflow-hidden relative max-h-[96vh] flex flex-col border border-gray-300"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div
              className="relative flex items-center justify-between px-3 h-[38px] text-white font-bold text-[14px] shrink-0 select-none shadow-sm"
              style={{
                background: `linear-gradient(180deg, ${
                  headerColor?.start || "#0d47a1"
                }, ${headerColor?.end || "#1976d2"})`,
              }}
            >
              <span>{gameName}</span>
              <button
                type="button"
                onClick={onClose}
                className="text-white hover:text-gray-200 transition-colors p-1 flex items-center justify-center cursor-pointer"
              >
                <IoClose size={20} />
              </button>
            </div>

            {/* Scrollable Content */}
            <div className="overflow-y-auto overflow-x-hidden divide-y divide-[#e0e0e0] text-black">
              {/* Round ID & Player Cards Section */}
              <div className="px-3 pt-2.5 pb-2.5 bg-white">
                <div className="text-[12px] font-extrabold text-[#111] mb-2">
                  Round Id: {result?.roundId || result?.mid || "-"}
                </div>

                <div className="flex flex-col gap-1.5">
                  {PLAYER_CONFIG.map((player) => {
                    const isPlayerWin = String(winnerNumber) === String(player.num);
                    return (
                      <PlayerCardRow
                        key={player.key}
                        label={player.label}
                        cards={resultView.cards?.[player.key] || []}
                        isWinner={isPlayerWin}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Dynamic Result Markets */}
              {resultView.rows.map((row) => (
                <ResultMarketSection
                  key={row.marketId}
                  title={row.title}
                  runners={row.runners}
                />
              ))}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

/* ---------------- Player Card Row with Win/Loss Trophy ---------------- */
const PlayerCardRow = ({ label, cards, isWinner }) => {
  return (
    <div className="flex items-center min-h-[38px]">
      <span className="w-[66px] shrink-0 text-[#111] font-bold text-[12px]">
        {label} -
      </span>

      <div className="flex items-center gap-[4px] mr-2">
        {Array.isArray(cards) && cards.length > 0 ? (
          cards.map((card, index) => {
            if (!card || card === "0" || card === "1") return null;
            return (
              <img
                key={`${label}-${card}-${index}`}
                src={`/cards/${card}.webp`}
                onError={(e) => {
                  e.currentTarget.src = `/card/${card}.png`;
                }}
                alt={card}
                className="w-[26px] h-[36px] object-contain rounded-[3px] border border-[#ccc] bg-white shadow-xs shrink-0"
              />
            );
          })
        ) : (
          <div className="w-[26px] h-[36px] rounded-[3px] border border-dashed border-[#ccc] bg-[#f9f9f9]" />
        )}
      </div>

      <FaTrophy
        className={`text-[15px] shrink-0 ml-1 ${
          isWinner ? "text-[#2e7d32]" : "text-[#d32f2f] rotate-180"
        }`}
      />
    </div>
  );
};

/* ---------------- Section for Winner, Card Color, Card Total, Lucky Number ---------------- */
const ResultMarketSection = ({ title, runners }) => {
  if (!Array.isArray(runners) || runners.length === 0) return null;

  const normalizedTitle = normalize(title);

  // 1. CARD COLOR (Special 3-item layout: top 2, bottom 1 centered)
  if (normalizedTitle === "CARD COLOR" && runners.length === 3) {
    return (
      <div className="py-2.5 px-3 bg-white">
        <div className="font-extrabold text-[#111] text-[13.5px] text-center uppercase tracking-wide mb-2">
          {title}
        </div>
        <div className="grid grid-cols-2 gap-x-2 gap-y-1.5 text-[11.5px] mb-1.5">
          <RunnerItem runner={runners[0]} />
          <RunnerItem runner={runners[1]} />
        </div>
        <div className="flex justify-center text-[11.5px]">
          <RunnerItem runner={runners[2]} />
        </div>
      </div>
    );
  }

  // 2. LUCKY NUMBER (Special Even on left, Odd on right layout: 0,2,4,6,8 on left; 1,3,5,7,9 on right)
  if (normalizedTitle === "LUCKY NUMBER" && runners.length >= 10) {
    const evens = runners.filter((_, idx) => idx % 2 === 0);
    const odds = runners.filter((_, idx) => idx % 2 === 1);

    return (
      <div className="py-2.5 px-3 bg-white">
        <div className="font-extrabold text-[#111] text-[13.5px] text-center uppercase tracking-wide mb-2">
          {title}
        </div>
        <div className="grid grid-cols-2 gap-x-6 gap-y-1.5 text-[11.5px]">
          <div className="flex flex-col gap-1.5">
            {evens.map((run, idx) => (
              <RunnerItem key={run.selectionId || idx} runner={run} />
            ))}
          </div>
          <div className="flex flex-col gap-1.5">
            {odds.map((run, idx) => (
              <RunnerItem key={run.selectionId || idx} runner={run} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  // 3. WINNER & CARD TOTAL & General 2-column layout
  return (
    <div className="py-2.5 px-3 bg-white">
      <div className="font-extrabold text-[#111] text-[13.5px] text-center uppercase tracking-wide mb-2">
        {title}
      </div>
      <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11.5px]">
        {runners.map((runner, index) => (
          <RunnerItem
            key={runner?.selectionId || `${title}-${index}`}
            runner={runner}
          />
        ))}
      </div>
    </div>
  );
};

/* ---------------- Single Runner Item with Label and Trophy ---------------- */
const RunnerItem = ({ runner }) => {
  if (!runner) return null;
  return (
    <div className="flex items-center justify-center gap-1.5 whitespace-nowrap text-[11.5px] text-[#222]">
      <span className="font-medium">{runner.label}</span>
      <span>-</span>
      <FaTrophy
        className={`text-[14px] shrink-0 ${
          runner.win ? "text-[#2e7d32]" : "text-[#d32f2f] rotate-180"
        }`}
      />
    </div>
  );
};

export default CT990022Result;
