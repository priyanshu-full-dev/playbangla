/* eslint-disable react/prop-types */
import { useMemo } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FaTrophy } from "react-icons/fa";
import { extractCasinoWarCards } from "../CasinoIframe/casinoWarCardUtils";

const norm = (val) => String(val ?? "").toUpperCase().trim();

const isWinningValue = (value) => {
  if (value === true) return true;
  if (value === false || value === null || value === undefined || value === "") {
    return false;
  }
  const u = norm(value);
  if (["WINNER", "WIN", "WON", "YES", "TRUE", "1"].includes(u)) return true;
  const num = Number(value);
  return Number.isFinite(num) && num > 0;
};

const parseCardDetails = (raw) => {
  if (!raw || raw === "0" || raw === "1") return null;
  const clean = String(raw).trim().replace(/_/g, "").toUpperCase();

  let suit = "";
  let rank = "";

  const rankSuitDouble = clean.match(/^(10|[2-9AJQK])([CDHS])\2$/);
  const rankSuitSingle = clean.match(/^(10|[2-9AJQK])([CDHS])$/);
  if (rankSuitDouble) {
    rank = rankSuitDouble[1];
    suit = rankSuitDouble[2];
  } else if (rankSuitSingle) {
    rank = rankSuitSingle[1];
    suit = rankSuitSingle[2];
  } else {
    suit = clean.charAt(0);
    rank = clean.slice(1);
  }

  if (!["S", "C", "H", "D"].includes(suit)) return null;

  let rankVal = 0;
  if (rank === "A") rankVal = 1;
  else if (rank === "J") rankVal = 11;
  else if (rank === "Q") rankVal = 12;
  else if (rank === "K") rankVal = 13;
  else rankVal = parseInt(rank, 10) || 0;

  return {
    raw,
    suit,
    rank,
    rankVal,
    color: suit === "H" || suit === "D" ? "RED" : "BLACK",
    parity: rankVal > 0 ? (rankVal % 2 !== 0 ? "ODD" : "EVEN") : "",
    suitName:
      suit === "S"
        ? "SPADE"
        : suit === "C"
          ? "CLUB"
          : suit === "H"
            ? "HEART"
            : "DIAMOND",
  };
};

const getCardSrc = (raw) => {
  if (!raw || raw === "0" || raw === "1") return "/card/0.png";
  const str = String(raw).trim().replace(/_$/, "").toUpperCase();
  const rankSuitDouble = str.match(/^(10|[2-9AJQK])([CDHS])\2$/);
  const rankSuitSingle = str.match(/^(10|[2-9AJQK])([CDHS])$/);
  if (rankSuitDouble) {
    return `/card/${rankSuitDouble[2]}${rankSuitDouble[1]}_.png`;
  }
  if (rankSuitSingle) {
    return `/card/${rankSuitSingle[2]}${rankSuitSingle[1]}_.png`;
  }
  return `/card/${str}_.png`;
};

const ResultCardImg = ({
  value,
  alt,
  className = "w-full aspect-[5/7] max-w-[54px]",
}) => (
  <div
    className={`${className} rounded-[14px] border border-[#222] bg-[#f1f1f1] overflow-hidden flex items-center justify-center shadow-sm p-[1px]`}
  >
    <img
      src={getCardSrc(value)}
      alt={alt}
      className="w-full h-full object-contain"
      onError={(e) => {
        if (!e.currentTarget.src.includes("/card/0.png")) {
          e.currentTarget.src = "/card/0.png";
        }
      }}
    />
  </div>
);

const CT990027Result = ({
  isOpen,
  onClose,
  result,
  gameName = "CASINO WAR",
}) => {
  const resultView = useMemo(() => {
    if (!result) return null;

    const roundId =
      result?.roundId ||
      result?.mid ||
      result?.diamondCasinoOdds?.roundId ||
      result?.data?.roundId ||
      "---";

    const { dealer: dealerRaw, players: playersRaw } = extractCasinoWarCards(
      result?.data || result,
      result
    );

    const dealerCard = parseCardDetails(dealerRaw);
    const playerCards = playersRaw.map(parseCardDetails);

    // Inspect settled market array if API returned structured market results
    const rawMarkets =
      (Array.isArray(result?.results) && result.results) ||
      (Array.isArray(result?.resultsArr) && result.resultsArr) ||
      (Array.isArray(result?.data?.results) && result.data.results) ||
      (Array.isArray(result?.data?.resultsArr) && result.data.resultsArr) ||
      [];

    const marketSections = rawMarkets
      .map((mkt) => {
        const title = mkt?.marketName || mkt?.name || "";
        const runnersName = mkt?.runnersName || {};
        let items = [];

        if (Array.isArray(mkt?.runners)) {
          items = mkt.runners.map((r) => {
            const sid = r?.selectionId ?? r?.sid;
            const label =
              (sid !== undefined && runnersName?.[sid]) ||
              r?.runnerName ||
              r?.name ||
              String(sid ?? "");
            const isWin = isWinningValue(
              r?.result ?? r?.win ?? r?.status ?? r?.winner
            );
            return { label, isWin };
          });
        } else if (mkt?.runners && typeof mkt.runners === "object") {
          items = Object.entries(mkt.runners).map(([sid, val]) => ({
            label: runnersName?.[sid] || sid,
            isWin: isWinningValue(val),
          }));
        }

        return items.length > 0 ? { title, items } : null;
      })
      .filter(Boolean);

    const rawWinStr = norm(
      result?.winner ||
        result?.win ||
        result?.result ||
        result?.data?.winner ||
        ""
    );
    const explicitWinPlayers = new Set(
      rawWinStr.split(/[\s,|/]+/).filter((token) => /^[1-6]$/.test(token))
    );

    // Build exact PLAYER 1..6 fallback sections matching Diamond Casino War structure
    const fallbackSections = playersRaw.map((_, idx) => {
      const n = idx + 1;
      const pCard = playerCards[idx];
      let isWinner = explicitWinPlayers.has(String(n));
      if (!isWinner && pCard && dealerCard) {
        isWinner = pCard.rankVal > dealerCard.rankVal;
      }

      return {
        title: `PLAYER ${n}`,
        items: [
          { label: `WINNER ${n}`, isWin: isWinner },
          { label: `BLACK ${n}`, isWin: pCard?.color === "BLACK" },
          { label: `RED ${n}`, isWin: pCard?.color === "RED" },
          { label: `ODD ${n}`, isWin: pCard?.parity === "ODD" },
          { label: `EVEN ${n}`, isWin: pCard?.parity === "EVEN" },
          { label: `SPADE ${n}`, isWin: pCard?.suitName === "SPADE" },
          { label: `CLUB ${n}`, isWin: pCard?.suitName === "CLUB" },
          { label: `HEART ${n}`, isWin: pCard?.suitName === "HEART" },
          { label: `DIAMOND ${n}`, isWin: pCard?.suitName === "DIAMOND" },
        ],
      };
    });

    return {
      roundId,
      dealerRaw,
      playersRaw,
      sections: marketSections.length > 0 ? marketSections : fallbackSections,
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
          className="fixed inset-0 z-[9000] flex items-start justify-center bg-black/50 px-2 pt-1 font-[Tahoma,Helvetica,sans-serif]"
        >
          <motion.div
            initial={{ scale: 0.94, y: -20 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.94, y: -20 }}
            transition={{ duration: 0.22 }}
            className="bg-white rounded-[6px] shadow-2xl w-full max-w-[440px] overflow-hidden flex flex-col max-h-[89vh]"
          >
            {/* Dark Header */}
            <div className="bg-[#111111] text-white px-3.5 py-2 flex items-center justify-between shrink-0">
              <span className="font-bold text-[14px] uppercase tracking-wide">
                {gameName}
              </span>
              <button
                type="button"
                onClick={onClose}
                className="text-white hover:text-gray-300 text-[18px] font-bold leading-none cursor-pointer"
                aria-label="Close Result"
              >
                ✖
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="overflow-y-auto overflow-x-hidden flex-1 pb-2 bg-white">
              {/* Round Id */}
              <div className="text-right px-3 pt-1.5 pb-0.5">
                <span className="text-[12px] font-bold text-[#111]">
                  Round Id: {resultView?.roundId}
                </span>
              </div>

              {/* DEALER Section */}
              <div className="flex flex-col items-center justify-center pt-0.5 pb-2">
                <span className="text-[14px] font-bold text-[#111] uppercase mb-1">
                  DEALER
                </span>
                <ResultCardImg
                  value={resultView?.dealerRaw}
                  alt="Dealer Card"
                  className="w-[49px] h-[68px] sm:w-[54px] sm:h-[75px]"
                />
              </div>

              {/* PLAYER Section: Full-Width 6-Card Row */}
              <div className="flex flex-col items-center justify-center pt-0.5 pb-3 px-2.5 w-full">
                <span className="text-[14px] font-bold text-[#111] uppercase mb-1">
                  PLAYER
                </span>
                <div className="grid grid-cols-6 gap-[9px] sm:gap-[12px] w-full items-center justify-items-center">
                  {(resultView?.playersRaw || []).map((cardVal, idx) => (
                    <ResultCardImg
                      key={idx}
                      value={cardVal}
                      alt={`Player ${idx + 1} Card`}
                    />
                  ))}
                </div>
              </div>

              {/* PLAYER 1 .. PLAYER 6 Market Sections */}
              {resultView?.sections.map((sec, secIdx) => (
                <div key={secIdx} className="border-t border-[#e5e7eb] py-2 px-3">
                  <div className="text-center font-bold text-[12.5px] text-[#111] uppercase mb-1.5 tracking-wide">
                    {sec.title}
                  </div>
                  <div className="grid grid-cols-2 gap-y-1.5 gap-x-2">
                    {sec.items.map((item, iIdx) => (
                      <div
                        key={iIdx}
                        className="flex items-center justify-center gap-1.5 py-0.5"
                      >
                        <span className="text-[12px] font-normal text-[#111] uppercase whitespace-nowrap">
                          {item.label} -
                        </span>
                        <span className="w-[21px] h-[21px] rounded-full bg-[#e6efe6] flex items-center justify-center shrink-0">
                          {item.isWin ? (
                            <FaTrophy className="text-[#198754] text-[13px]" />
                          ) : (
                            <FaTrophy className="text-[#e11d1d] text-[13px] rotate-180" />
                          )}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default CT990027Result;
