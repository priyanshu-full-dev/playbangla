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
  if (typeof cardData === "string") {
    const trimmed = cardData.trim();
    if (trimmed && trimmed !== "0" && trimmed !== "1" && trimmed !== "null") {
      return trimmed;
    }
    return "";
  }
  if (Array.isArray(cardData)) {
    for (const c of cardData) {
      const v = extractCardValue(c);
      if (v) return v;
    }
    return "";
  }
  if (typeof cardData === "object") {
    return (
      extractCardValue(cardData.RESULT) ||
      extractCardValue(cardData.JOKER) ||
      extractCardValue(cardData.card_1) ||
      extractCardValue(cardData.OPEN) ||
      extractCardValue(cardData.joker) ||
      extractCardValue(cardData.card) ||
      extractCardValue(Object.values(cardData)[0]) ||
      ""
    );
  }
  return "";
}

function parseCardList(cardsData) {
  if (!cardsData) return [];
  if (Array.isArray(cardsData)) {
    return cardsData
      .map((c) => (typeof c === "object" ? extractCardValue(c) : String(c).trim()))
      .filter((c) => c && c !== "0" && c !== "1" && c !== "null" && c !== "undefined");
  }
  if (typeof cardsData === "string") {
    return cardsData
      .split(",")
      .map((c) => c.trim())
      .filter((c) => c && c !== "0" && c !== "1" && c !== "null" && c !== "undefined");
  }
  if (typeof cardsData === "object") {
    return Object.values(cardsData)
      .map((c) => (typeof c === "object" ? extractCardValue(c) : String(c).trim()))
      .filter((c) => c && c !== "0" && c !== "1" && c !== "null" && c !== "undefined");
  }
  return [];
}

function parseCard(cardStr) {
  if (!cardStr || cardStr === "0" || cardStr === "1") return null;
  const raw = String(cardStr).trim().replace(/_/g, "");
  const suitLetter = raw.charAt(0).toUpperCase();
  const rankStr = raw.slice(1).toUpperCase();

  const isRed = suitLetter === "H" || suitLetter === "D";
  const isBlack = suitLetter === "C" || suitLetter === "S";

  let suitName = "";
  if (suitLetter === "S") suitName = "SPADES";
  else if (suitLetter === "H") suitName = "HEARTS";
  else if (suitLetter === "D") suitName = "DIAMONDS";
  else if (suitLetter === "C") suitName = "CLUBS";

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
    suitName,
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
   MAIN RESULT MODAL COMPONENT (CT990025Result)
========================================================= */

const CT990025Result = ({
  isOpen,
  onClose,
  gameId = "99.0025",
  result,
  gameName = "ANDAR BAHAR - A",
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

    // Extract Joker card
    const cardScan =
      result?.cardScan ||
      result?.data?.cardScan ||
      result?.diamondCasinoOdds?.cardScan ||
      {};

    const cardsSource =
      result?.cardsArr ||
      result?.cards ||
      result?.data?.cardsArr ||
      result?.data?.cards ||
      result?.diamondCasinoOdds?.cardsArr ||
      result?.diamondCasinoOdds?.cards ||
      {};

    let jokerRaw =
      extractCardValue(cardScan?.RESULT) ||
      extractCardValue(cardScan?.JOKER) ||
      extractCardValue(cardScan?.OPEN) ||
      extractCardValue(cardsSource?.JOKER) ||
      extractCardValue(cardsSource?.RESULT) ||
      extractCardValue(cardsSource?.OPEN) ||
      extractCardValue(cardsSource?.card_1) ||
      extractCardValue(result?.joker) ||
      extractCardValue(result?.jokerCard) ||
      extractCardValue(result?.card) ||
      extractCardValue(result?.data?.joker) ||
      extractCardValue(result?.diamondCasinoOdds?.joker) ||
      "";

    // Extract Bahar & Andar cards lists
    const baharCardsRaw = parseCardList(
      cardsSource?.BAHAR_CARDS ||
      cardsSource?.BAHAR ||
      cardScan?.BAHAR ||
      result?.baharCards ||
      result?.data?.baharCards ||
      result?.data?.cards?.BAHAR_CARDS ||
      result?.diamondCasinoOdds?.cards?.BAHAR_CARDS ||
      result?.diamondCasinoOdds?.cardsArr?.BAHAR_CARDS ||
      result?.diamondCasinoOdds?.cardScan?.BAHAR
    );

    const andarCardsRaw = parseCardList(
      cardsSource?.ANDAR_CARDS ||
      cardsSource?.ANDAR ||
      cardScan?.ANDAR ||
      result?.andarCards ||
      result?.data?.andarCards ||
      result?.data?.cards?.ANDAR_CARDS ||
      result?.diamondCasinoOdds?.cards?.ANDAR_CARDS ||
      result?.diamondCasinoOdds?.cardsArr?.ANDAR_CARDS ||
      result?.diamondCasinoOdds?.cardScan?.ANDAR
    );

    // Fallback: in Andar Bahar, the winning terminal card matches the Joker card
    if (!jokerRaw || jokerRaw === "0") {
      const winnerRawCheck = normalize(
        result?.winner ||
        result?.gameResult ||
        result?.data?.winner ||
        result?.data?.badgeresult ||
        ""
      );
      if (
        winnerRawCheck === "B" ||
        winnerRawCheck.includes("BAHAR") ||
        winnerRawCheck.includes("B")
      ) {
        if (baharCardsRaw.length > 0) {
          jokerRaw = baharCardsRaw[baharCardsRaw.length - 1];
        }
      } else if (
        winnerRawCheck === "A" ||
        winnerRawCheck.includes("ANDAR") ||
        winnerRawCheck.includes("A")
      ) {
        if (andarCardsRaw.length > 0) {
          jokerRaw = andarCardsRaw[andarCardsRaw.length - 1];
        }
      } else if (baharCardsRaw.length > 0) {
        jokerRaw = baharCardsRaw[baharCardsRaw.length - 1];
      } else if (andarCardsRaw.length > 0) {
        jokerRaw = andarCardsRaw[andarCardsRaw.length - 1];
      }
    }

    const jokerCard = parseCard(jokerRaw);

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

    // Calculate match results
    const winnerRaw = normalize(
      result?.winner ||
      result?.gameResult ||
      result?.data?.winner ||
      result?.data?.badgeresult ||
      result?.diamondCasinoOdds?.winner ||
      ""
    );

    // Detect winning side and bet
    const isAndarWin =
      winnerRaw === "A" ||
      winnerRaw === "ANDAR" ||
      winnerRaw.includes("ANDAR") ||
      winnerRaw.includes("1ST BET A") ||
      winnerRaw.includes("2ND BET A") ||
      winnerRaw.includes("2ST BET A");

    const isBaharWin =
      winnerRaw === "B" ||
      winnerRaw === "BAHAR" ||
      winnerRaw.includes("BAHAR") ||
      winnerRaw.includes("1ST BET B") ||
      winnerRaw.includes("2ND BET B") ||
      winnerRaw.includes("2ST BET B");

    // Check count of cards dealt
    const totalCardsDealt = baharCardsRaw.length + andarCardsRaw.length;
    const isFirstBet = totalCardsDealt <= 2;

    const win1stBetA =
      getSocketWinStatus("WINNER", "1st BET A") ??
      getSocketWinStatus("WINNER", "1ST BET A") ??
      (isAndarWin && (isFirstBet || winnerRaw.includes("1")));

    const win2ndBetA =
      getSocketWinStatus("WINNER", "2nd BET A") ??
      getSocketWinStatus("WINNER", "2st BET A") ??
      getSocketWinStatus("WINNER", "2ND BET A") ??
      getSocketWinStatus("WINNER", "2ST BET A") ??
      (isAndarWin && (!isFirstBet || winnerRaw.includes("2")));

    const win1stBetB =
      getSocketWinStatus("WINNER", "1st BET B") ??
      getSocketWinStatus("WINNER", "1ST BET B") ??
      (isBaharWin && (isFirstBet || winnerRaw.includes("1")));

    const win2ndBetB =
      getSocketWinStatus("WINNER", "2nd BET B") ??
      getSocketWinStatus("WINNER", "2st BET B") ??
      getSocketWinStatus("WINNER", "2ND BET B") ??
      getSocketWinStatus("WINNER", "2ST BET B") ??
      (isBaharWin && (!isFirstBet || winnerRaw.includes("2")));

    // Side bet
    const winSideBetA =
      getSocketWinStatus("SIDE BET", "SIDE BET A") ??
      (isAndarWin && baharCardsRaw.length === 0);
    const winSideBetB =
      getSocketWinStatus("SIDE BET", "SIDE BET B") ??
      (isBaharWin && andarCardsRaw.length === 0);

    // ODD/EVEN
    const winEven =
      getSocketWinStatus("ODD/EVEN", "EVEN") ??
      (jokerCard ? jokerCard.parity === "EVEN" : false);
    const winOdd =
      getSocketWinStatus("ODD/EVEN", "ODD") ??
      (jokerCard ? jokerCard.parity === "ODD" : false);

    // CARD SUIT
    const winSpades =
      getSocketWinStatus("CARD SUIT", "SPADES") ??
      (jokerCard ? jokerCard.suitName === "SPADES" : false);
    const winHearts =
      getSocketWinStatus("CARD SUIT", "HEARTS") ??
      (jokerCard ? jokerCard.suitName === "HEARTS" : false);
    const winDiamonds =
      getSocketWinStatus("CARD SUIT", "DIAMONDS") ??
      (jokerCard ? jokerCard.suitName === "DIAMONDS" : false);
    const winClubs =
      getSocketWinStatus("CARD SUIT", "CLUBS") ??
      (jokerCard ? jokerCard.suitName === "CLUBS" : false);

    // LUCKY CARD A to K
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

    const luckyCardWins = cardRanks.map((rank) => {
      const sock = getSocketWinStatus("LUCKY CARD", rank);
      return sock ?? (jokerCard?.rankStr === rank);
    });

    const isBaharWinnerOverall = win1stBetB || win2ndBetB || isBaharWin;
    const isAndarWinnerOverall = win1stBetA || win2ndBetA || isAndarWin;

    return {
      roundId,
      jokerRaw,
      jokerCard,
      baharCardsRaw,
      andarCardsRaw,
      isBaharWinnerOverall,
      isAndarWinnerOverall,
      sections: [
        {
          title: "WINNER",
          isWinnerGrid: true,
          rows: [
            [
              { label: "1st BET A", isWin: win1stBetA },
              { label: "1st BET B", isWin: win1stBetB },
            ],
            [
              { label: "2nd BET A", isWin: win2ndBetA },
              { label: "2nd BET B", isWin: win2ndBetB },
            ],
          ],
        },
        {
          title: "SIDE BET",
          items: [
            { label: "SIDE BET A", isWin: winSideBetA },
            { label: "SIDE BET B", isWin: winSideBetB },
          ],
        },
        {
          title: "ODD/EVEN",
          items: [
            { label: "EVEN", isWin: winEven },
            { label: "ODD", isWin: winOdd },
          ],
        },
        {
          title: "CARD SUIT",
          isWinnerGrid: true,
          rows: [
            [
              { label: "SPADES", isWin: winSpades },
              { label: "HEARTS", isWin: winHearts },
            ],
            [
              { label: "DIAMONDS", isWin: winDiamonds },
              { label: "CLUBS", isWin: winClubs },
            ],
          ],
        },
        {
          title: "LUCKY CARD",
          isCardGrid: true,
          items: cardRanks.map((rank, idx) => ({
            label: rank,
            isWin: luckyCardWins[idx],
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
              <div className="flex flex-col items-start px-4 py-2 gap-2 border-b border-[#e5e7eb]">
                {/* Joker Card */}
                <div className="flex items-center gap-2">
                  <span className="font-bold text-[13px] text-[#222]">
                    Joker -
                  </span>
                  {resultView?.jokerRaw ? (
                    <img
                      src={getCardImagePath(resultView.jokerRaw)}
                      alt="Joker Card"
                      className="w-[26px] h-[36px] rounded-[2px] border border-gray-300 shadow-sm object-contain"
                    />
                  ) : (
                    <img
                      src="/card/0.png"
                      alt="Joker Card"
                      className="w-[26px] h-[36px] rounded-[2px] border border-gray-300 shadow-sm object-contain opacity-40"
                    />
                  )}
                </div>

                {/* BAHAR Row */}
                <div className="w-full py-1">
                  <div className="flex flex-wrap items-center gap-1">
                    <div className="flex items-center gap-1 shrink-0 mr-1">
                      {resultView?.isBaharWinnerOverall ? (
                        <FaTrophy className="text-[#2e7d32] text-[13px]" />
                      ) : (
                        <FaTrophy className="text-[#d32f2f] text-[13px] rotate-180" />
                      )}
                      <span className="font-bold text-[12px] text-[#222]">
                        BAHAR -
                      </span>
                    </div>

                    {resultView?.baharCardsRaw &&
                      resultView.baharCardsRaw.map((card, idx) => (
                        <img
                          key={idx}
                          src={getCardImagePath(card)}
                          alt="card"
                          className="w-[24px] h-[34px] object-contain rounded-[2px] shadow-sm shrink-0"
                        />
                      ))}
                  </div>
                </div>

                {/* ANDAR Row */}
                <div className="w-full py-1">
                  <div className="flex flex-wrap items-center gap-1">
                    <div className="flex items-center gap-1 shrink-0 mr-1">
                      {resultView?.isAndarWinnerOverall ? (
                        <FaTrophy className="text-[#2e7d32] text-[13px]" />
                      ) : (
                        <FaTrophy className="text-[#d32f2f] text-[13px] rotate-180" />
                      )}
                      <span className="font-bold text-[12px] text-[#222]">
                        ANDAR -
                      </span>
                    </div>

                    {resultView?.andarCardsRaw &&
                      resultView.andarCardsRaw.map((card, idx) => (
                        <img
                          key={idx}
                          src={getCardImagePath(card)}
                          alt="card"
                          className="w-[24px] h-[34px] object-contain rounded-[2px] shadow-sm shrink-0"
                        />
                      ))}
                  </div>
                </div>
              </div>

              {/* Result Markets */}
              {resultView?.sections.map((sec, secIdx) => {
                if (sec.isWinnerGrid) {
                  return (
                    <div key={secIdx} className="border-b border-[#e5e7eb]">
                      <div className="bg-white py-1 text-center font-bold text-[12px] text-[#222] tracking-wide border-t border-[#e5e7eb]">
                        {sec.title}
                      </div>

                      <div className="py-1 px-8">
                        {sec.rows.map((row, rIdx) => (
                          <div
                            key={rIdx}
                            className="grid grid-cols-2 gap-x-4 py-0.5"
                          >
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
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                }

                if (sec.isCardGrid) {
                  const rows = [];
                  for (let i = 0; i < sec.items.length; i += 2) {
                    rows.push([sec.items[i], sec.items[i + 1]]);
                  }

                  return (
                    <div key={secIdx} className="border-b border-[#e5e7eb]">
                      <div className="bg-white py-1 text-center font-bold text-[12px] text-[#222] tracking-wide border-t border-[#e5e7eb]">
                        {sec.title}
                      </div>

                      <div className="py-1 px-8">
                        {rows.map((row, rIdx) => (
                          <div
                            key={rIdx}
                            className="grid grid-cols-2 gap-x-4 py-0.5"
                          >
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

                return (
                  <div key={secIdx} className="border-b border-[#e5e7eb]">
                    <div className="bg-white py-1 text-center font-bold text-[12px] text-[#222] tracking-wide border-t border-[#e5e7eb]">
                      {sec.title}
                    </div>

                    <div className="grid grid-cols-2 gap-x-4 py-1 px-8">
                      {sec.items.map((item, iIdx) => (
                        <div
                          key={iIdx}
                          className="flex items-center justify-between pr-4 py-0.5"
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

export default CT990025Result;
