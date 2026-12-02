/* eslint-disable react/prop-types */
import { useMemo } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FaTrophy } from "react-icons/fa";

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

const extract3Cards = (result = {}) => {
  const source =
    result?.cardsArr ||
    result?.cards ||
    result?.data?.cardsArr ||
    result?.data?.cards ||
    result?.diamondCasinoOdds?.cardsArr ||
    result?.diamondCasinoOdds?.cards ||
    null;

  if (!source) return [];

  if (Array.isArray(source)) {
    return source.slice(0, 3).map((v) => String(v || "0").trim());
  }

  if (typeof source === "string") {
    return source
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 3);
  }

  if (typeof source === "object") {
    const picked = [
      source.card_1 ?? source.C1 ?? source.c1 ?? source["1"],
      source.card_2 ?? source.C2 ?? source.c2 ?? source["2"],
      source.card_3 ?? source.C3 ?? source.c3 ?? source["3"],
    ].filter((v) => v !== undefined && v !== null && String(v).trim() !== "");

    if (picked.length > 0) {
      return picked.map((v) => String(v).trim());
    }

    return Object.values(source)
      .slice(0, 3)
      .map((v) => String(v || "0").trim());
  }

  return [];
};

const ResultCardImg = ({ value, alt }) => (
  <div className="w-[48px] h-[66px] sm:w-[54px] sm:h-[74px] rounded-[12px] border border-[#222] bg-[#f1f1f1] overflow-hidden flex items-center justify-center shadow-sm p-[1px]">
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

const CT990040Result = ({
  isOpen,
  onClose,
  result,
  gameName = "3 CARD JUDGEMENT - A",
}) => {
  const resultView = useMemo(() => {
    if (!result) return null;

    const roundId =
      result?.roundId ||
      result?.mid ||
      result?.diamondCasinoOdds?.roundId ||
      result?.data?.roundId ||
      "---";

    const cards = extract3Cards(result);

    const rawMarkets =
      (Array.isArray(result?.results) && result.results) ||
      (Array.isArray(result?.resultsArr) && result.resultsArr) ||
      (Array.isArray(result?.data?.results) && result.data.results) ||
      (Array.isArray(result?.data?.resultsArr) && result.data.resultsArr) ||
      [];

    const sections = rawMarkets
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

    const winnerText =
      result?.winner ||
      result?.win ||
      result?.result ||
      result?.desc ||
      result?.data?.winner ||
      "";

    return {
      roundId,
      cards,
      sections,
      winnerText,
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
            {/* Header */}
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

            {/* Body */}
            <div className="overflow-y-auto overflow-x-hidden flex-1 pb-3 bg-white">
              <div className="text-right px-3 pt-1.5 pb-1">
                <span className="text-[12px] font-bold text-[#111]">
                  Round Id: {resultView?.roundId}
                </span>
              </div>

              {/* Dealt 3 Cards */}
              {resultView?.cards?.length > 0 && (
                <div className="flex flex-col items-center justify-center pt-1 pb-3">
                  <span className="text-[14px] font-bold text-[#111] uppercase mb-2">
                    CARDS
                  </span>
                  <div className="flex items-center justify-center gap-3">
                    {resultView.cards.map((cardVal, idx) => (
                      <ResultCardImg
                        key={idx}
                        value={cardVal}
                        alt={`Card ${idx + 1}`}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Winner summary text if present */}
              {resultView?.winnerText && typeof resultView.winnerText === "string" && (
                <div className="text-center py-1.5 border-t border-[#e5e7eb]">
                  <span className="text-[12.5px] font-bold text-[#198754] uppercase">
                    Winner: {resultView.winnerText}
                  </span>
                </div>
              )}

              {/* Market Results if available */}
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

export default CT990040Result;
