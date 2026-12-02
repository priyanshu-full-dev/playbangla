import React, { useMemo } from "react";
import { useSelector } from "react-redux";
import { AnimatePresence, motion } from "framer-motion";
import { FaTrophy } from "react-icons/fa";
import { IoClose } from "react-icons/io5";
import { selectSiteHeaderColor } from "../../../utils/helper/commonSelectors";

/* =========================================================
   CARD HELPERS & PARSING
========================================================= */

function extractCardValue(cardData) {
  if (!cardData) return "";
  if (typeof cardData === "string") return cardData.trim();
  if (Array.isArray(cardData)) return String(cardData[0] || "").trim();
  if (typeof cardData === "object") {
    const firstVal = cardData.card_1 ?? Object.values(cardData)[0];
    return String(firstVal ?? "").trim();
  }
  return "";
}

function parseCard(cardStr) {
  if (!cardStr || cardStr === "0" || cardStr === "1") return null;
  let raw = String(cardStr).trim().replace(/_/g, "").toUpperCase();

  let suitLetter = "";
  let rankStr = "";

  const suits = ["H", "D", "C", "S"];
  if (suits.includes(raw.charAt(0))) {
    suitLetter = raw.charAt(0);
    rankStr = raw.slice(1);
  } else if (suits.includes(raw.charAt(raw.length - 1))) {
    suitLetter = raw.charAt(raw.length - 1);
    rankStr = raw.slice(0, raw.length - 1);
  } else {
    if (raw.includes("H")) suitLetter = "H";
    else if (raw.includes("D")) suitLetter = "D";
    else if (raw.includes("C")) suitLetter = "C";
    else if (raw.includes("S")) suitLetter = "S";
    rankStr = raw.replace(/[HDCS]/g, "");
  }

  const isRed = suitLetter === "H" || suitLetter === "D";
  const isBlack = suitLetter === "C" || suitLetter === "S";

  let rankNum = 0;
  if (rankStr === "A" || rankStr === "1") {
    rankNum = 1;
    rankStr = "A";
  } else if (rankStr === "J" || rankStr === "11") {
    rankNum = 11;
    rankStr = "J";
  } else if (rankStr === "Q" || rankStr === "12") {
    rankNum = 12;
    rankStr = "Q";
  } else if (rankStr === "K" || rankStr === "13") {
    rankNum = 13;
    rankStr = "K";
  } else {
    rankNum = parseInt(rankStr, 10) || 0;
  }

  const isOdd = rankNum % 2 !== 0;
  const isEven = rankNum % 2 === 0;

  return {
    raw: cardStr,
    suitLetter,
    rankStr: rankStr || String(rankNum),
    rankNum,
    color: isRed ? "RED" : isBlack ? "BLACK" : "",
    parity: isOdd ? "ODD" : isEven ? "EVEN" : "",
  };
}

const SUIT_SYMBOLS = {
  S: { symbol: "♠", color: "#000000" },
  C: { symbol: "♣", color: "#000000" },
  H: { symbol: "♥", color: "#d32f2f" },
  D: { symbol: "♦", color: "#d32f2f" },
};

const ResultCardBox = ({ cardData }) => {
  const parsed = parseCard(cardData);
  if (!parsed) {
    return (
      <div className="w-[48px] h-[66px] border-[1.5px] border-black rounded-[14px] bg-white flex items-center justify-center text-gray-400 text-[12px]">
        -
      </div>
    );
  }
  const suitInfo = SUIT_SYMBOLS[parsed.suitLetter] || {
    symbol: parsed.suitLetter,
    color: "#000000",
  };

  return (
    <div className="w-[48px] h-[66px] border-[1.5px] border-black rounded-[14px] bg-white flex flex-col items-center justify-between py-1 shadow-sm select-none">
      <span className="font-bold text-[22px] leading-none text-black">
        {parsed.rankStr}
      </span>
      <div className="w-[75%] border-t-[1.5px] border-black" />
      <span
        className="text-[22px] leading-none"
        style={{ color: suitInfo.color }}
      >
        {suitInfo.symbol}
      </span>
    </div>
  );
};

function normalize(value) {
  return String(value ?? "").toUpperCase().trim();
}

/* =========================================================
   MAIN RESULT MODAL COMPONENT
========================================================= */

const CT990041Result = ({
  isOpen,
  onClose,
  gameId,
  result,
  gameName = "DTL TEENPATTI - A",
}) => {
  const headerColor = useSelector(selectSiteHeaderColor());

  const resultView = useMemo(() => {
    if (!result) return null;

    const roundId =
      result?.roundId ||
      result?.mid ||
      result?.diamondCasinoOdds?.roundId ||
      result?.data?.roundId ||
      "---";

    // Extract Cards for DRAGON, LION, TIGER
    const cardsSource =
      result?.cardsArr ||
      result?.cards ||
      result?.data?.cardsArr ||
      result?.data?.cards ||
      result?.diamondCasinoOdds?.cardsArr ||
      result?.diamondCasinoOdds?.cards ||
      {};

    const dragonRaw = extractCardValue(cardsSource?.DRAGON);
    const lionRaw = extractCardValue(cardsSource?.LION);
    const tigerRaw = extractCardValue(cardsSource?.TIGER);

    const dragonCard = parseCard(dragonRaw);
    const lionCard = parseCard(lionRaw);
    const tigerCard = parseCard(tigerRaw);

    // Determine Main Winner (D, T, L)
    let winnerCode = "";
    const directWinner = normalize(
      result?.winner ||
      result?.result ||
      result?.gameResult ||
      result?.data?.badgeresult
    );

    if (directWinner.startsWith("D")) {
      winnerCode = "DRAGON";
    } else if (directWinner.startsWith("T")) {
      winnerCode = "TIGER";
    } else if (directWinner.startsWith("L")) {
      winnerCode = "LION";
    } else {
      const dRank = dragonCard?.rankNum ?? 0;
      const tRank = tigerCard?.rankNum ?? 0;
      const lRank = lionCard?.rankNum ?? 0;
      const maxRank = Math.max(dRank, tRank, lRank);
      if (maxRank > 0) {
        if (tRank === maxRank) winnerCode = "TIGER";
        else if (dRank === maxRank) winnerCode = "DRAGON";
        else if (lRank === maxRank) winnerCode = "LION";
      }
    }

    const cardLabels = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];

    const exactCardRows = (handName, cardObj) => {
      const items = [];
      for (let i = 0; i < cardLabels.length; i += 2) {
        const leftLabel = `${handName} ${cardLabels[i]}`;
        const leftWin = cardObj?.rankStr === cardLabels[i];

        const rightLabel = i + 1 < cardLabels.length ? `${handName} ${cardLabels[i + 1]}` : null;
        const rightWin = rightLabel ? cardObj?.rankStr === cardLabels[i + 1] : false;

        items.push({ leftLabel, leftWin, rightLabel, rightWin });
      }
      return items;
    };

    const sections = [
      {
        title: "WINNER",
        rows: [
          {
            leftLabel: "TIGER",
            leftWin: winnerCode === "TIGER",
            rightLabel: "LION",
            rightWin: winnerCode === "LION",
          },
          {
            leftLabel: "DRAGON",
            leftWin: winnerCode === "DRAGON",
            rightLabel: null,
            rightWin: false,
          },
        ],
      },
      {
        title: "DRAGON CARD COLOR",
        rows: [
          {
            leftLabel: "DRAGON RED",
            leftWin: dragonCard?.color === "RED",
            rightLabel: "DRAGON BLACK",
            rightWin: dragonCard?.color === "BLACK",
          },
        ],
      },
      {
        title: "TIGER CARD COLOR",
        rows: [
          {
            leftLabel: "TIGER RED",
            leftWin: tigerCard?.color === "RED",
            rightLabel: "TIGER BLACK",
            rightWin: tigerCard?.color === "BLACK",
          },
        ],
      },
      {
        title: "LION CARD COLOR",
        rows: [
          {
            leftLabel: "LION RED",
            leftWin: lionCard?.color === "RED",
            rightLabel: "LION BLACK",
            rightWin: lionCard?.color === "BLACK",
          },
        ],
      },
      {
        title: "DRAGON ODD/EVEN",
        rows: [
          {
            leftLabel: "DRAGON ODD",
            leftWin: dragonCard?.parity === "ODD",
            rightLabel: "DRAGON EVEN",
            rightWin: dragonCard?.parity === "EVEN",
          },
        ],
      },
      {
        title: "TIGER ODD/EVEN",
        rows: [
          {
            leftLabel: "TIGER ODD",
            leftWin: tigerCard?.parity === "ODD",
            rightLabel: "TIGER EVEN",
            rightWin: tigerCard?.parity === "EVEN",
          },
        ],
      },
      {
        title: "LION ODD/EVEN",
        rows: [
          {
            leftLabel: "LION ODD",
            leftWin: lionCard?.parity === "ODD",
            rightLabel: "LION EVEN",
            rightWin: lionCard?.parity === "EVEN",
          },
        ],
      },
      {
        title: "DRAGON CARD",
        rows: exactCardRows("DRAGON", dragonCard),
      },
      {
        title: "TIGER CARD",
        rows: exactCardRows("TIGER", tigerCard),
      },
      {
        title: "LION CARD",
        rows: exactCardRows("LION", lionCard),
      },
    ];

    return {
      roundId,
      winnerCode,
      dragonRaw,
      lionRaw,
      tigerRaw,
      sections,
    };
  }, [result]);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        className="fixed inset-0 z-[999999] font-[Tahoma,Helvetica,sans-serif] flex items-start justify-center bg-black/60 px-2"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.92, y: -30 }}
          animate={{ scale: 1, y: 0 }}
          exit={{ scale: 0.92, y: -30 }}
          transition={{ duration: 0.25 }}
          className="bg-white rounded-md shadow-2xl w-full max-w-[380px] overflow-hidden relative max-h-[88vh] top-[15px] flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          {/* ── Modal Header ── */}
          <div
            className="text-white px-4 py-2.5 flex items-center justify-between select-none"
            style={{
              background: `linear-gradient(180deg, ${headerColor?.start || "#0d47a1"
                }, ${headerColor?.end || "#1976d2"})`,
            }}
          >
            <span className="font-bold text-[13.5px] uppercase tracking-wide">
              {gameName}
            </span>
            <button
              onClick={onClose}
              className="text-white text-[18px] font-bold leading-none hover:opacity-75 transition-opacity cursor-pointer p-0.5"
            >
              <IoClose size={20} />
            </button>
          </div>

          {/* ── Modal Body (Scrollable) ── */}
          <div className="overflow-y-auto px-4 py-2 text-black select-none">
            {/* Round Id */}
            <div className="text-end text-[12px] font-bold py-1">
              Round Id: {resultView?.roundId}
            </div>

            {/* Dragon, Lion, Tiger Cards Stack */}
            <div className="flex flex-col items-center gap-3.5 my-2">
              {/* Dragon */}
              <div className="flex flex-col items-center">
                <span className="text-black font-bold text-[15px] mb-1.5">
                  Dragon
                </span>
                <ResultCardBox cardData={resultView?.dragonRaw} />
                {resultView?.winnerCode === "DRAGON" && (
                  <div className="mt-2.5 bg-[#388e3c] text-white text-[14px] font-bold px-6 py-1 rounded-[4px] shadow-sm">
                    Winner
                  </div>
                )}
              </div>

              {/* Lion */}
              <div className="flex flex-col items-center">
                <span className="text-black font-bold text-[15px] mb-1.5">
                  Lion
                </span>
                <ResultCardBox cardData={resultView?.lionRaw} />
                {resultView?.winnerCode === "LION" && (
                  <div className="mt-2.5 bg-[#388e3c] text-white text-[14px] font-bold px-6 py-1 rounded-[4px] shadow-sm">
                    Winner
                  </div>
                )}
              </div>

              {/* Tiger */}
              <div className="flex flex-col items-center">
                <span className="text-black font-bold text-[15px] mb-1.5">
                  Tiger
                </span>
                <ResultCardBox cardData={resultView?.tigerRaw} />
                {resultView?.winnerCode === "TIGER" && (
                  <div className="mt-2.5 bg-[#388e3c] text-white text-[14px] font-bold px-6 py-1 rounded-[4px] shadow-sm">
                    Winner
                  </div>
                )}
              </div>
            </div>

            <div className="border-t border-[#e5e7eb] w-full my-3" />

            {/* ── Result Tables (Sections) ── */}
            <div className="divide-y divide-[#e5e7eb]">
              {resultView?.sections.map((sec, secIdx) => (
                <div key={secIdx} className="py-2.5">
                  <div className="font-bold text-black text-[13px] text-center uppercase tracking-wide mb-2">
                    {sec.title}
                  </div>

                  <div className="flex flex-col gap-2">
                    {sec.rows.map((rowItem, rIdx) => (
                      <div
                        key={rIdx}
                        className="grid grid-cols-2 gap-x-2 px-2 text-[12px]"
                      >
                        {/* Left Column */}
                        <div className="flex items-center justify-center gap-1.5 font-medium text-black">
                          <span>{rowItem.leftLabel} -</span>
                          <FaTrophy
                            className={`text-[14px] ${rowItem.leftWin
                                ? "text-[#2e7d32]"
                                : "text-[#d32f2f] rotate-180"
                              }`}
                          />
                        </div>

                        {/* Right Column */}
                        {rowItem.rightLabel ? (
                          <div className="flex items-center justify-center gap-1.5 font-medium text-black">
                            <span>{rowItem.rightLabel} -</span>
                            <FaTrophy
                              className={`text-[14px] ${rowItem.rightWin
                                  ? "text-[#2e7d32]"
                                  : "text-[#d32f2f] rotate-180"
                                }`}
                            />
                          </div>
                        ) : (
                          <div />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default CT990041Result;
