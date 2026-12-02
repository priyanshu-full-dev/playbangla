import React, { useMemo } from "react";
import { useSelector } from "react-redux";
import { AnimatePresence, motion } from "framer-motion";
import { FaTrophy } from "react-icons/fa";
import { selectSiteHeaderColor } from "../../../utils/helper/commonSelectors";

/* =========================================================
   CARD HELPERS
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
  const raw = String(cardStr).trim().replace(/_/g, "");
  const suitLetter = raw.charAt(0).toUpperCase();
  const rankStr = raw.slice(1).toUpperCase();

  const isRed = suitLetter === "H" || suitLetter === "D";
  const isBlack = suitLetter === "C" || suitLetter === "S";

  let rankNum = 0;
  if (rankStr === "A") rankNum = 1;
  else if (rankStr === "J") rankNum = 11;
  else if (rankStr === "Q") rankNum = 12;
  else if (rankStr === "K") rankNum = 13;
  else rankNum = parseInt(rankStr, 10) || 0;

  const isOdd = rankNum % 2 !== 0;
  const isEven = rankNum % 2 === 0;

  return {
    raw: cardStr,
    suitLetter,
    rankStr,
    rankNum,
    color: isRed ? "RED" : isBlack ? "BLACK" : "",
    parity: isOdd ? "ODD" : isEven ? "EVEN" : "",
  };
}

function getCardImagePath(cardStr) {
  if (!cardStr || cardStr === "0" || cardStr === "1") return "/card/0.png";
  const clean = String(cardStr).trim();
  if (clean.includes("_")) {
    return `/card/${clean}.png`;
  }
  return `/card/${clean}_.png`;
}

function normalize(value) {
  return String(value ?? "").toUpperCase().trim();
}

function isWinningValue(value) {
  if (value === true) return true;
  if (value === false || value === null || value === undefined || value === "") return false;
  const normalized = normalize(value);
  if (["WINNER", "WIN", "WON", "YES", "TRUE", "1"].includes(normalized)) return true;
  const num = Number(value);
  return Number.isFinite(num) && num > 0;
}

/* =========================================================
   MAIN RESULT MODAL COMPONENT (CT990021Result)
========================================================= */

const CT990021Result = ({
  isOpen,
  onClose,
  gameId = "99.0021",
  result,
  gameName = "1 DAY DRAGON TIGER",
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

    // Extract Cards for DRAGON and TIGER
    const cardsSource =
      result?.cardsArr ||
      result?.cards ||
      result?.data?.cardsArr ||
      result?.data?.cards ||
      result?.diamondCasinoOdds?.cardsArr ||
      result?.diamondCasinoOdds?.cards ||
      {};

    const dragonCardRaw = extractCardValue(cardsSource?.DRAGON);
    const tigerCardRaw = extractCardValue(cardsSource?.TIGER);

    const dragonCard = parseCard(dragonCardRaw);
    const tigerCard = parseCard(tigerCardRaw);

    // Winner detection
    const winnerRaw = normalize(
      result?.winner ||
      result?.gameResult ||
      result?.data?.winner ||
      result?.data?.badgeresult ||
      result?.diamondCasinoOdds?.winner ||
      ""
    );

    let dragonWin = false;
    let tigerWin = false;
    let isTie = false;

    if (winnerRaw.includes("TIE") || winnerRaw.includes("PAIR")) {
      isTie = true;
    } else if (winnerRaw.startsWith("D")) {
      dragonWin = true;
    } else if (winnerRaw.startsWith("T")) {
      tigerWin = true;
    } else if (dragonCard && tigerCard) {
      if (dragonCard.rankNum > tigerCard.rankNum) {
        dragonWin = true;
      } else if (tigerCard.rankNum > dragonCard.rankNum) {
        tigerWin = true;
      } else if (dragonCard.rankNum === tigerCard.rankNum) {
        isTie = true;
      }
    }

    // Socket results array fallback
    const rawResultsArr =
      result?.resultsArr ||
      result?.result ||
      result?.data?.resultsArr ||
      result?.data?.result ||
      result?.diamondCasinoOdds?.resultsArr ||
      result?.diamondCasinoOdds?.result ||
      [];

    const getMarketFromSocket = (mktName) => {
      if (!Array.isArray(rawResultsArr)) return null;
      return rawResultsArr.find(
        (m) => normalize(m?.marketName) === normalize(mktName)
      );
    };

    const getSocketWinStatus = (mktName, runnerLabel) => {
      const mkt = getMarketFromSocket(mktName);
      if (!mkt) return null;
      const runners = mkt.runners;
      const runnersName = mkt.runnersName;
      if (runners && runnersName && typeof runnersName === "object") {
        const selId = Object.keys(runnersName).find(
          (k) => normalize(runnersName[k]) === normalize(runnerLabel)
        );
        if (selId && runners[selId] !== undefined) {
          return isWinningValue(runners[selId]);
        }
      }
      return null;
    };

    // 1. WINNER
    const winnerMktWinDragon =
      getSocketWinStatus("WINNER", "DRAGON") ?? dragonWin;
    const winnerMktWinTiger =
      getSocketWinStatus("WINNER", "TIGER") ?? tigerWin;

    // 2. PAIR
    const pairWin =
      getSocketWinStatus("PAIR", "PAIR (TIE)") ??
      getSocketWinStatus("PAIR", "PAIR") ??
      isTie;

    // 3. DRAGON ODD/EVEN
    const dragonOddWin =
      getSocketWinStatus("DRAGON ODD/EVEN", "DRAGON ODD") ??
      getSocketWinStatus("DRAGON ODD/EVEN", "ODD") ??
      dragonCard?.parity === "ODD";
    const dragonEvenWin =
      getSocketWinStatus("DRAGON ODD/EVEN", "DRAGON EVEN") ??
      getSocketWinStatus("DRAGON ODD/EVEN", "EVEN") ??
      dragonCard?.parity === "EVEN";

    // 4. TIGER ODD/EVEN
    const tigerOddWin =
      getSocketWinStatus("TIGER ODD/EVEN", "TIGER ODD") ??
      getSocketWinStatus("TIGER ODD/EVEN", "ODD") ??
      tigerCard?.parity === "ODD";
    const tigerEvenWin =
      getSocketWinStatus("TIGER ODD/EVEN", "TIGER EVEN") ??
      getSocketWinStatus("TIGER ODD/EVEN", "EVEN") ??
      tigerCard?.parity === "EVEN";

    // 5. DRAGON CARD COLOR
    const dragonRedWin =
      getSocketWinStatus("DRAGON CARD COLOR", "RED") ??
      dragonCard?.color === "RED";
    const dragonBlackWin =
      getSocketWinStatus("DRAGON CARD COLOR", "BLACK") ??
      dragonCard?.color === "BLACK";

    // 6. TIGER CARD COLOR
    const tigerRedWin =
      getSocketWinStatus("TIGER CARD COLOR", "RED") ??
      tigerCard?.color === "RED";
    const tigerBlackWin =
      getSocketWinStatus("TIGER CARD COLOR", "BLACK") ??
      tigerCard?.color === "BLACK";

    // 7 & 8. CARDS A TO K
    const cardRanks = [
      "A",
      "2",
      "3",
      "4",
      "5",
      "6",
      "7",
      "8",
      "9",
      "10",
      "J",
      "Q",
      "K",
    ];

    const dragonCardWins = cardRanks.map((rank) => {
      const sock =
        getSocketWinStatus("DRAGON CARD", rank) ??
        getSocketWinStatus("DRAGON CARD", `DRAGON ${rank}`);
      return sock ?? (dragonCard?.rankStr === rank);
    });

    const tigerCardWins = cardRanks.map((rank) => {
      const sock =
        getSocketWinStatus("TIGER CARD", rank) ??
        getSocketWinStatus("TIGER CARD", `TIGER ${rank}`);
      return sock ?? (tigerCard?.rankStr === rank);
    });

    return {
      roundId,
      dragonCardRaw,
      tigerCardRaw,
      dragonCard,
      tigerCard,
      sections: [
        {
          title: "WINNER",
          items: [
            { label: "TIGER", isWin: winnerMktWinTiger },
            { label: "DRAGON", isWin: winnerMktWinDragon },
          ],
        },
        {
          title: "PAIR",
          items: [{ label: "PAIR", isWin: pairWin }],
        },
        {
          title: "DRAGON ODD/EVEN",
          items: [
            { label: "DRAGON ODD", isWin: dragonOddWin },
            { label: "DRAGON EVEN", isWin: dragonEvenWin },
          ],
        },
        {
          title: "TIGER ODD/EVEN",
          items: [
            { label: "TIGER ODD", isWin: tigerOddWin },
            { label: "TIGER EVEN", isWin: tigerEvenWin },
          ],
        },
        {
          title: "DRAGON CARD COLOR",
          items: [
            { label: "RED", isWin: dragonRedWin },
            { label: "BLACK", isWin: dragonBlackWin },
          ],
        },
        {
          title: "TIGER CARD COLOR",
          items: [
            { label: "RED", isWin: tigerRedWin },
            { label: "BLACK", isWin: tigerBlackWin },
          ],
        },
        {
          title: "DRAGON CARD",
          isCardGrid: true,
          items: cardRanks.map((rank, idx) => ({
            label: rank,
            isWin: dragonCardWins[idx],
          })),
        },
        {
          title: "TIGER CARD",
          isCardGrid: true,
          items: cardRanks.map((rank, idx) => ({
            label: rank,
            isWin: tigerCardWins[idx],
          })),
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
          className="fixed inset-0 z-[999999] flex items-start justify-center bg-black/60 px-2 pt-6 font-[Tahoma,Helvetica,sans-serif]"
        >
          <motion.div
            initial={{ scale: 0.92, y: -20 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.92, y: -20 }}
            transition={{ duration: 0.25 }}
            className="bg-white rounded-md shadow-2xl w-full max-w-[360px] overflow-hidden flex flex-col max-h-[90vh]"
          >
            {/* Header */}
            <div
              className="text-white px-4 py-2.5 flex items-center justify-between"
              style={{
                background: `linear-gradient(180deg, ${headerColor?.start || "#0d47a1"
                  }, ${headerColor?.end || "#1976d2"})`,
              }}
            >
              <span className="font-bold text-[14px] uppercase tracking-wide">
                {gameName}
              </span>
              <button
                onClick={onClose}
                className="text-white hover:text-gray-300 text-[18px] font-bold leading-none cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Scrollable Content */}
            <div className="overflow-y-auto overflow-x-hidden flex-1 pb-4">
              {/* Round Id */}
              <div className="text-right px-4 pt-2 pb-1">
                <span className="text-[12px] font-bold text-[#333]">
                  Round Id: {resultView?.roundId}
                </span>
              </div>

              {/* Cards Section */}
              <div className="flex flex-col items-start px-6 py-2 gap-2 border-b border-[#e5e7eb]">
                {/* Dragon Card */}
                <div className="flex items-center gap-2">
                  <span className="font-bold text-[13px] text-[#222]">
                    Dragon -
                  </span>
                  <img
                    src={getCardImagePath(resultView?.dragonCardRaw)}
                    alt="Dragon Card"
                    className="w-[32px] h-[44px] rounded-[3px] border border-gray-300 shadow-sm object-contain"
                  />
                </div>

                {/* Tiger Card */}
                <div className="flex items-center gap-2">
                  <span className="font-bold text-[13px] text-[#222]">
                    Tiger -
                  </span>
                  <img
                    src={getCardImagePath(resultView?.tigerCardRaw)}
                    alt="Tiger Card"
                    className="w-[32px] h-[44px] rounded-[3px] border border-gray-300 shadow-sm object-contain"
                  />
                </div>
              </div>

              {/* Result Markets */}
              {resultView?.sections.map((sec, secIdx) => {
                if (sec.isCardGrid) {
                  // Pair items into 2 columns
                  const rows = [];
                  for (let i = 0; i < sec.items.length; i += 2) {
                    rows.push([sec.items[i], sec.items[i + 1]]);
                  }

                  return (
                    <div key={secIdx} className="border-b border-[#e5e7eb]">
                      {/* Section Title */}
                      <div className="bg-white py-1 text-center font-bold text-[12px] text-[#222] tracking-wide border-t border-[#e5e7eb]">
                        {sec.title}
                      </div>

                      {/* 2-Column Rows */}
                      <div className="py-1 px-8">
                        {rows.map((row, rIdx) => (
                          <div
                            key={rIdx}
                            className="grid grid-cols-2 gap-x-4 py-0.5"
                          >
                            {/* Left Col */}
                            <div className="flex items-center justify-between pr-4">
                              <span className="text-[12px] font-bold text-[#333]">
                                {row[0]?.label} -
                              </span>
                              {row[0]?.isWin ? (
                                <FaTrophy className="text-[#2e7d32] text-[13px]" />
                              ) : (
                                <FaTrophy className="text-[#d32f2f] text-[13px] rotate-180" />
                              )}
                            </div>

                            {/* Right Col */}
                            {row[1] ? (
                              <div className="flex items-center justify-between pr-4">
                                <span className="text-[12px] font-bold text-[#333]">
                                  {row[1]?.label} -
                                </span>
                                {row[1]?.isWin ? (
                                  <FaTrophy className="text-[#2e7d32] text-[13px]" />
                                ) : (
                                  <FaTrophy className="text-[#d32f2f] text-[13px] rotate-180" />
                                )}
                              </div>
                            ) : (
                              <div></div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                }

                // Standard 1 or 2 items
                return (
                  <div key={secIdx} className="border-b border-[#e5e7eb]">
                    {/* Section Title */}
                    <div className="bg-white py-1 text-center font-bold text-[12px] text-[#222] tracking-wide border-t border-[#e5e7eb]">
                      {sec.title}
                    </div>

                    {/* Items */}
                    <div
                      className={`py-1 px-8 ${sec.items.length === 1
                        ? "flex justify-center"
                        : "grid grid-cols-2 gap-x-4"
                        }`}
                    >
                      {sec.items.map((item, iIdx) => (
                        <div
                          key={iIdx}
                          className={`flex items-center gap-2 py-0.5 ${sec.items.length === 1
                            ? "justify-center"
                            : "justify-between pr-4"
                            }`}
                        >
                          <span className="text-[12px] font-bold text-[#333]">
                            {item.label} -
                          </span>
                          {item.isWin ? (
                            <FaTrophy className="text-[#2e7d32] text-[13px]" />
                          ) : (
                            <FaTrophy className="text-[#d32f2f] text-[13px] rotate-180" />
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default CT990021Result;
