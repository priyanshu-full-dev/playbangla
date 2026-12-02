import React, { useMemo, useEffect } from "react";
import { useSelector } from "react-redux";
import { AnimatePresence, motion } from "framer-motion";
import { FaTrophy } from "react-icons/fa";
import { selectSiteHeaderColor } from "../../../utils/helper/commonSelectors";

/* =========================================================
   KING CONFIG
========================================================= */

const KING_CONFIG = {
  CK: { name: "CLUB KING", selectionId: "722325", image: "/card/CK_.png" },
  DK: { name: "DIAMOND KING", selectionId: "722335", image: "/card/DK_.png" },
  HK: { name: "HEART KING", selectionId: "722345", image: "/card/HK_.png" },
  SK: { name: "SPADE KING", selectionId: "722375", image: "/card/SK_.png" },
};

const KING_ORDER = ["CK", "DK", "HK", "SK"];

/* =========================================================
   NORMALIZE
========================================================= */

function normalize(value) {
  return String(value ?? "")
    .toUpperCase()
    .trim();
}

/* =========================================================
   GET RESULT MARKETS
========================================================= */

function getResultMarkets(result) {
  if (Array.isArray(result?.results)) {
    return result.results;
  }
  if (Array.isArray(result?.resultsArr)) {
    return result.resultsArr;
  }
  return [];
}

/* =========================================================
   FIND MARKET
========================================================= */

function findMarket(markets, marketName) {
  return markets.find(
    (market) => normalize(market?.marketName) === normalize(marketName),
  );
}

/* =========================================================
   WINNER VALUE CHECK
========================================================= */

function isWinningValue(value) {
  if (value === true) return true;

  if (
    value === false ||
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return false;
  }

  const normalizedValue = normalize(value);

  if (
    normalizedValue === "WINNER" ||
    normalizedValue === "WIN" ||
    normalizedValue === "WON" ||
    normalizedValue === "YES" ||
    normalizedValue === "TRUE"
  ) {
    return true;
  }

  const numericValue = Number(value);
  return Number.isFinite(numericValue) && numericValue > 0;
}

function getWinningSelectionIds(market) {
  if (!market?.runners) return [];

  if (Array.isArray(market.runners)) {
    return market.runners
      .filter((runner) => isWinningValue(runner?.result))
      .map((runner) => String(runner.selectionId));
  }

  if (typeof market.runners === "object") {
    return Object.entries(market.runners)
      .filter(([, value]) => isWinningValue(value))
      .map(([selectionId]) => String(selectionId));
  }

  return [];
}

/* =========================================================
   GET WINNING RUNNER NAMES
========================================================= */

function getWinningRunnerNames(market) {
  const winningSelectionIds = getWinningSelectionIds(market);

  return winningSelectionIds
    .map((selectionId) => market?.runnersName?.[selectionId] || selectionId)
    .map(normalize);
}

/* =========================================================
   CARD IMAGE PATH
========================================================= */

function getCardImage(cardCode = "") {
  const card = String(cardCode).trim();
  if (!card) return "";
  return `/card/${card}.png`;
}

/* =========================================================
   GET CARDS OBJECT
========================================================= */

/* =========================================================
   GET CARDS OBJECT
   ✅ FIX: dono formats support karta hai —
   1. Already king-grouped: { HK: [...], SK: [...], DK: [...], CK: [...] }
   2. Flat sequential: { "1": "D10_", "2": "0", "3": "HA_", ... }
      (numbered keys = dealt order; "0" = card abhi nahi aaya)
========================================================= */

function getCards(result) {
  const source =
    result?.cards || result?.cardsArr || result?.data?.cardsArr || {};

  // Case 1: already king-grouped format
  const isKingGrouped =
    Array.isArray(source?.CK) ||
    Array.isArray(source?.DK) ||
    Array.isArray(source?.HK) ||
    Array.isArray(source?.SK);

  if (isKingGrouped) {
    return {
      CK: Array.isArray(source?.CK) ? source.CK : [],
      DK: Array.isArray(source?.DK) ? source.DK : [],
      HK: Array.isArray(source?.HK) ? source.HK : [],
      SK: Array.isArray(source?.SK) ? source.SK : [],
    };
  }

  const grouped = { CK: [], DK: [], HK: [], SK: [] };
  const suitToKing = { C: "CK", D: "DK", H: "HK", S: "SK" };

  const orderedKeys = Object.keys(source).sort((a, b) => Number(a) - Number(b));

  for (const key of orderedKeys) {
    const card = source[key];

    if (!card || card === "0") continue;

    const suitLetter = String(card).trim().charAt(0).toUpperCase();
    const kingCode = suitToKing[suitLetter];

    if (kingCode) {
      grouped[kingCode].push(card);
    }
  }

  return grouped;
}

function getWinnerCode(result, markets) {
  const directWinnerCode = normalize(result?.winner);
  if (KING_CONFIG[directWinnerCode]) {
    return directWinnerCode;
  }

  const directWinnerName = normalize(result?.result);
  if (directWinnerName) {
    const matchByName = Object.entries(KING_CONFIG).find(
      ([, config]) => normalize(config.name) === directWinnerName,
    );
    if (matchByName) {
      return matchByName[0];
    }
  }

  const raceWinnerMarket = findMarket(markets, "RACE WINNER");
  const winnerSelectionIds = getWinningSelectionIds(raceWinnerMarket);
  const winnerSelectionId = winnerSelectionIds[0];

  if (!winnerSelectionId) return "";

  const kingEntry = Object.entries(KING_CONFIG).find(
    ([, config]) => config.selectionId === winnerSelectionId,
  );

  return kingEntry?.[0] || "";
}

/* =========================================================
   WINNER COLOR
========================================================= */

function getWinnerColor(winnerCode) {
  if (winnerCode === "HK" || winnerCode === "DK") return "RED";
  if (winnerCode === "CK" || winnerCode === "SK") return "BLACK";
  return "";
}

/* =========================================================
   CARD RANK
========================================================= */

function getCardRank(cardCode = "") {
  return normalize(cardCode)
    .replace(/^[HSDC]/, "")
    .replace(/_$/, "");
}

function getRankNumber(rank = "") {
  const value = normalize(rank);
  if (value === "A") return 1;
  if (value === "J") return 11;
  if (value === "Q") return 12;
  if (value === "K") return 13;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

/* =========================================================
   WINNER ODD / EVEN
========================================================= */

function getWinnerOddEven(winnerCode, cards) {
  const winnerCards = cards?.[winnerCode] || [];
  if (!winnerCards.length) return "";

  const latestCard = winnerCards[winnerCards.length - 1];
  const rank = getCardRank(latestCard);
  const number = getRankNumber(rank);

  if (number === null) return "";
  return number % 2 === 0 ? "EVEN" : "ODD";
}

/* =========================================================
   GET MARKET COLUMNS
========================================================= */

function getMarketColumns(market, fallbackColumns = []) {
  if (market?.runnersName && typeof market.runnersName === "object") {
    const names = Object.values(market.runnersName);
    if (names.length > 0) return names;
  }
  return fallbackColumns;
}

/* =========================================================
   GET MARKET WINS
========================================================= */

function getMarketWins(market, columns, fallbackWinner = "") {
  const backendWinners = getWinningRunnerNames(market);

  if (backendWinners.length > 0) {
    return columns.map((column) => backendWinners.includes(normalize(column)));
  }

  return columns.map(
    (column) => normalize(column) === normalize(fallbackWinner),
  );
}

/* =========================================================
   MAIN COMPONENT
========================================================= */

const CT990046Result = ({
  isOpen,
  onClose,
  gameId: gmid,
  result,
  gameName = "20-20 CARD RACE",
}) => {
  const headerColor = useSelector(selectSiteHeaderColor());

  console.log({ result });

  const resultView = useMemo(() => {
    const markets = getResultMarkets(result);
    const cards = getCards(result);

    const winnerCode = getWinnerCode(result, markets);
    const winnerName = KING_CONFIG?.[winnerCode]?.name || "";
    const winnerColor = getWinnerColor(winnerCode);
    const winnerOddEven = getWinnerOddEven(winnerCode, cards);

    /* ================= MARKETS ================= */

    const raceWinnerMarket = findMarket(markets, "RACE WINNER");
    const colorMarket = findMarket(markets, "RACE WINNER CARD COLOR");
    const oddEvenMarket = findMarket(markets, "RACE WINNER ODD/EVEN");
    const miniJackpotMarket = findMarket(
      markets,
      "RACE MINI JACKPOT 1st 4 CARD COLOR",
    );
    const bigJackpotMarket = findMarket(
      markets,
      "RACE BIG JACKPOT 1st 4 CARD SAME SUIT",
    );

    /* ================= COLUMNS ================= */

    const raceWinnerColumns = getMarketColumns(raceWinnerMarket, [
      "CLUB KING",
      "DIAMOND KING",
      "HEART KING",
      "SPADE KING",
    ]);

    const colorColumns = getMarketColumns(colorMarket, ["RED", "BLACK"]);
    const oddEvenColumns = getMarketColumns(oddEvenMarket, ["EVEN", "ODD"]);
    const miniJackpotColumns = getMarketColumns(miniJackpotMarket, [
      "RED",
      "BLACK",
    ]);
    const bigJackpotColumns = getMarketColumns(bigJackpotMarket, ["ANY SUIT"]);

    return {
      cards,
      winnerCode,
      rows: [
        {
          title: "RACE WINNER",
          columns: raceWinnerColumns,
          wins: getMarketWins(raceWinnerMarket, raceWinnerColumns, winnerName),
        },
        {
          title: "RACE WINNER CARD COLOR",
          columns: colorColumns,
          wins: getMarketWins(colorMarket, colorColumns, winnerColor),
        },
        {
          title: "RACE WINNER ODD/EVEN",
          columns: oddEvenColumns,
          wins: getMarketWins(oddEvenMarket, oddEvenColumns, winnerOddEven),
        },
        {
          title: "RACE MINI JACKPOT 1st 4 CARD COLOR",
          columns: miniJackpotColumns,
          wins: getMarketWins(miniJackpotMarket, miniJackpotColumns),
        },
        {
          title: "RACE BIG JACKPOT 1st 4 CARD SAME SUIT",
          columns: bigJackpotColumns,
          wins: getMarketWins(bigJackpotMarket, bigJackpotColumns),
        },
      ],
    };
  }, [result]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[999999] font-[Tahoma,Helvetica,sans-serif] flex items-start justify-center bg-black/50 px-1"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.94, y: -30 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.94, y: -30 }}
            transition={{ duration: 0.25 }}
            className="bg-white rounded-[5px] border border-white shadow-lg w-full max-w-[400px] overflow-hidden relative max-h-[96vh] top-[5px] flex flex-col"
            onClick={(event) => event.stopPropagation()}
          >
            <div
              className="relative flex items-center px-2 h-[32px] text-white font-bold text-[12px]"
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
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[23px] leading-none font-bold"
              >
                ×
              </button>
            </div>

            <div className="overflow-y-auto">
              <div className="px-2 pt-2 pb-1 text-[11px] text-black">
                <span className="font-bold">
                  Round Id: {result?.roundId || "-"}
                </span>
              </div>

              <div className="px-2 pt-2 pb-3 border-b border-[#ccc]">
                {KING_ORDER.map((kingCode) => (
                  <CardRaceRow
                    key={kingCode}
                    kingCode={kingCode}
                    cards={resultView.cards?.[kingCode] || []}
                  />
                ))}
              </div>

              <div>
                {resultView.rows.map((row) => (
                  <ResultRow
                    key={row.title}
                    title={row.title}
                    columns={row.columns}
                    wins={row.wins}
                  />
                ))}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

const CardRaceRow = ({ kingCode, cards }) => {
  const king = KING_CONFIG?.[kingCode];
  if (!king) return null;

  return (
    <div className="flex items-center min-h-[36px] mb-[1px] overflow-x-auto overflow-y-hidden">
      <img
        src={king.image}
        alt={king.name}
        className="w-[22px] h-[30px] object-contain shrink-0"
      />
      <span className="text-black font-bold text-[13px] mx-[5px] shrink-0">
        -
      </span>
      <div className="flex items-center gap-[3px] min-w-0">
        {Array.isArray(cards) &&
          cards.map((card, index) => {
            const cardImage = getCardImage(card);
            return (
              <img
                key={`${kingCode}-${card}-${index}`}
                src={cardImage}
                alt={card}
                className="w-[22px] h-[30px] object-contain shrink-0"
              />
            );
          })}
      </div>
    </div>
  );
};

const ResultRow = ({ title, columns, wins }) => {
  const columnCount = columns.length;
  let gridClass = "grid-cols-2";
  if (columnCount === 1) gridClass = "grid-cols-1";

  return (
    <div className="py-[6px] px-2 border-b border-[#ccc]">
      <div className="font-bold text-black text-[11px] text-center mb-[3px]">
        {title}
      </div>
      <div className={`grid ${gridClass} gap-x-2 gap-y-1`}>
        {columns.map((column, index) => {
          const win = Boolean(wins?.[index]);
          return (
            <motion.div
              key={`${title}-${column}-${index}`}
              initial={{ y: 5, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.2, delay: index * 0.03 }}
              className="flex items-center justify-center min-w-0"
            >
              <div className="flex items-center justify-center gap-[5px] whitespace-nowrap text-[10px] text-black">
                <span>{column}</span>
                <span>-</span>
                <FaTrophy
                  className={`text-[15px] ${win ? "text-green-600" : "text-red-600 rotate-180"}`}
                />
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};

export default CT990046Result;
