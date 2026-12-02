import React, { useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { AnimatePresence, motion } from "framer-motion";
import { FaTrophy } from "react-icons/fa";
import { selectSiteHeaderColor } from "../../../utils/helper/commonSelectors";
import { getDresult } from "../../../api";

// ---------- helpers ----------
const HAND_LABEL = { D: "DRAGON", T: "TIGER", L: "LION" };

const colorToken = (suitOrColor) => {
  const s = String(suitOrColor || "").toLowerCase();
  if (s === "heart" || s === "diamond" || s === "red") return "RED";
  if (s === "spade" || s === "club" || s === "black") return "BLACK";
  return null;
};

const toRankValue = (v) => {
  if (v == null) return null;
  if (typeof v === "number") return v;
  const t = String(v).toUpperCase();
  if (t === "A") return 1;
  if (t === "J") return 11;
  if (t === "Q") return 12;
  if (t === "K") return 13;
  const n = parseInt(t, 10);
  return Number.isFinite(n) ? n : null;
};

const parityOfRank = (rank) => (rank % 2 === 0 ? "EVEN" : "ODD");

// Build exact card row (A..K) for a hand
const buildExactRow = (handName, actualRank) => {
  const seq = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13];
  const labels = [
    `${handName} A`, `${handName} 2`, `${handName} 3`, `${handName} 4`,
    `${handName} 5`, `${handName} 6`, `${handName} 7`, `${handName} 8`,
    `${handName} 9`, `${handName} 10`, `${handName} J`, `${handName} Q`,
    `${handName} K`,
  ];
  return {
    title: `${handName} CARD`,
    columns: labels,
    isWin: (i) => actualRank != null && actualRank === seq[i],
  };
};

const WinnerPill = ({ label }) => {
  if (!label) return null;
  return (
    <motion.div
      initial={{ scale: 0.85, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: 0.25 }}
      className="mt-3 inline-flex items-center justify-center px-5 py-2 rounded-md bg-green-500 text-white font-bold shadow"
    >
      {label}
    </motion.div>
  );
};

const ResultRow = ({ title, columns, isWin }) => {
  return (
    <div className="py-2 border-b border-[#ccc]">
      <style jsx>{`
        @keyframes pulseShadow {
          0% { box-shadow: 0 0 0 0 rgba(29,127,30,0.6); }
          70% { box-shadow: 0 0 0 10px rgba(29,127,30,0); }
          100% { box-shadow: 0 0 0 0 rgba(29,127,30,0); }
        }
        .pulse-shadow { animation: pulseShadow 1.5s infinite; border-radius: 50%; }
      `}</style>
      {title && (
        <div className="font-bold text-black text-[12px] text-center">
          {title}
        </div>
      )}
      <div className="grid grid-cols-2 gap-2">
        {columns.map((label, idx) => {
          const win = isWin(idx);
          return (
            <motion.div
              key={idx}
              className="flex flex-col items-center justify-center p-1 rounded"
              initial={{ y: 10, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.3, delay: idx * 0.05 }}
            >
              <div className="flex items-center gap-2">
                <span className="text-[12px]">{label}</span> -
                <FaTrophy
                  className={`text-[16px] ${win ? "text-[green] pulse-shadow" : "text-[red] rotate-180"}`}
                />
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};

// ---------- main component ----------
const DTL2020 = ({ isOpen, onClose, gameId: gmid, result }) => {
  const headerColor = useSelector(selectSiteHeaderColor());
  const mid = result?.mid || result?.roundId;
  const [resData, setResData] = useState(result || null);

  const fetchData = async () => {
    try {
      const res = await getDresult(gmid, "dtl20", mid);
      const data = res?.data?.winner || res?.data?.data?.[0] || res?.data?.data || res?.data;
      if (data) setResData(data);
    } catch (error) {
      console.error("Error fetching sportsbook data:", error);
    }
  };

  useEffect(() => {
    if (result) {
      setResData(result);
    } else if (isOpen && gmid && mid) {
      fetchData();
    }
  }, [isOpen, gmid, mid, result]);

  // View-model derived from API
  const vm = useMemo(() => {
    if (!resData) return null;

    const cards = resData.cards || {};
    const parseHand = (key, altKey) => {
      const obj = cards[key] || cards[altKey] || {};
      const cardStr = typeof obj === "string" ? obj : (obj.card_1 || obj.raw || obj.card || "");
      let rank = "";
      let color = "";
      if (/^[SHDC][0-9AJQK]+_?$/i.test(cardStr)) {
        const suit = cardStr[0].toUpperCase();
        color = (suit === "H" || suit === "D") ? "RED" : "BLACK";
        rank = cardStr.slice(1).replace("_", "").toUpperCase();
      } else if (cardStr.length >= 3) {
        const suit = cardStr.slice(-2).toUpperCase();
        color = (suit === "HH" || suit === "DD") ? "RED" : "BLACK";
        rank = cardStr.slice(0, -2).toUpperCase();
      } else {
        rank = toRankValue(obj.rankValue ?? obj.rank);
        color = colorToken(obj.color ?? obj.suit);
      }
      const rankNum = toRankValue(rank);
      return {
        raw: cardStr,
        rank: rankNum,
        color,
        parity: parityOfRank(rankNum),
      };
    };

    const dragon = parseHand("DRAGON", "D");
    const tiger = parseHand("TIGER", "T");
    const lion = parseHand("LION", "L");

    const rawWin = resData?.winner || resData?.result?.mainWinner || "";
    let mainWinner = "D";
    if (rawWin === "T" || rawWin === "TIGER" || String(rawWin).includes("TIGER")) mainWinner = "T";
    else if (rawWin === "L" || rawWin === "LION" || String(rawWin).includes("LION")) mainWinner = "L";
    else if (rawWin === "D" || rawWin === "DRAGON" || String(rawWin).includes("DRAGON")) mainWinner = "D";

    // Winner row, screenshot order: TIGER | LION | DRAGON
    const rows = [
      {
        title: "WINNER",
        columns: ["TIGER", "LION", "DRAGON"],
        isWin: (i) => {
          if (i === 0) return mainWinner === "T";
          if (i === 1) return mainWinner === "L";
          if (i === 2) return mainWinner === "D";
          return false;
        },
      },
      // Card colors
      {
        title: "DRAGON CARD COLOR",
        columns: ["DRAGON RED", "DRAGON BLACK"],
        isWin: (i) => (i === 0 ? dragon.color === "RED" : dragon.color === "BLACK"),
      },
      {
        title: "TIGER CARD COLOR",
        columns: ["TIGER RED", "TIGER BLACK"],
        isWin: (i) => (i === 0 ? tiger.color === "RED" : tiger.color === "BLACK"),
      },
      {
        title: "LION CARD COLOR",
        columns: ["LION RED", "LION BLACK"],
        isWin: (i) => (i === 0 ? lion.color === "RED" : lion.color === "BLACK"),
      },
      // Odd/Even
      {
        title: "DRAGON ODD/EVEN",
        columns: ["DRAGON ODD", "DRAGON EVEN"],
        isWin: (i) => (i === 0 ? dragon.parity === "ODD" : dragon.parity === "EVEN"),
      },
      {
        title: "TIGER ODD/EVEN",
        columns: ["TIGER ODD", "TIGER EVEN"],
        isWin: (i) => (i === 0 ? tiger.parity === "ODD" : tiger.parity === "EVEN"),
      },
      {
        title: "LION ODD/EVEN",
        columns: ["LION ODD", "LION EVEN"],
        isWin: (i) => (i === 0 ? lion.parity === "ODD" : lion.parity === "EVEN"),
      },
      // Exact card rows
      buildExactRow("DRAGON", dragon.rank),
      buildExactRow("TIGER", tiger.rank),
      buildExactRow("LION", lion.rank),
    ];

    const getCardSrc = (raw) => {
      if (!raw || raw === "0") return null;
      const str = String(raw).trim();
      if (str.endsWith(".png") || str.endsWith(".webp")) {
        return str.startsWith("/") ? str : `/card/${str}`;
      }
      if (str.endsWith("_")) {
        return `/card/${str}.png`;
      }
      if (/^[SHDC][0-9AJQK]+$/i.test(str)) {
        return `/card/${str}_.png`;
      }
      return `/cards/${str}.webp`;
    };

    return {
      roundId: resData.mid || resData.roundId || mid,
      dragonImg: getCardSrc(dragon.raw),
      tigerImg: getCardSrc(tiger.raw),
      lionImg: getCardSrc(lion.raw),
      mainWinner,
      winnerPill:
        mainWinner === "D" ? "Winner"
          : mainWinner === "T" ? "Winner"
            : mainWinner === "L" ? "Winner"
              : null,
      rows,
    };
  }, [resData, mid]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[999999] font-[Tahoma,Helvetica,sans-serif] flex items-start justify-center bg-black bg-opacity-50 px-2"
        >
          <motion.div
            initial={{ scale: 0.9, y: -50 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.9, y: -50 }}
            transition={{ duration: 0.3 }}
            className="bg-white rounded-md shadow-lg w-full sm:w-[400px] overflow-hidden relative max-h-[87vh] top-[8px] flex flex-col"
          >
            {/* Header */}
            <div
              className="relative flex items-center justify-center px-4 py-2 text-white font-bold text-sm sm:text-base"
              style={{
                background: `linear-gradient(180deg, ${headerColor?.start || "#0d47a1"}, ${headerColor?.end || "#1976d2"})`,
              }}
            >
              <span className="text-start w-full">20-20 DRAGON TIGER LION</span>
              <button
                onClick={onClose}
                className="absolute text-[18px] font-bold right-3 top-1/2 -translate-y-1/2 hover:opacity-80"
              >
                ×
              </button>
            </div>

            {/* Content */}
            <div className="overflow-y-auto">
              {/* Round Id */}
              <div className="text-end text-[12px] text-black py-2 px-3">
                <span className="font-bold">Round Id: {vm?.roundId || mid}</span>
              </div>

              {/* Dragon / Lion / Tiger stacked like screenshot */}
              <div className="px-4 py-4 flex flex-col items-center gap-6">
                {/* Dragon */}
                <div className="flex flex-col items-center">
                  <div className="text-black font-bold text-base mb-2">Dragon</div>
                  {vm?.dragonImg && (
                    <img
                      src={vm.dragonImg}
                      alt="Dragon card"
                      className="w-[50px] border border-black rounded-[20px] shadow"
                    />
                  )}
                  {resData?.result?.mainWinner === "D" && (
                    <WinnerPill label="Winner" />
                  )}
                </div>

                {/* Lion */}
                <div className="flex flex-col items-center">
                  <div className="text-black font-bold text-base mb-2">Lion</div>
                  {vm?.lionImg && (
                    <img
                      src={vm.lionImg}
                      alt="Lion card"
                      className="w-[50px] border border-black rounded-[20px] shadow"
                    />
                  )}
                  {resData?.result?.mainWinner === "L" && (
                    <WinnerPill label="Winner" />
                  )}
                </div>

                {/* Tiger */}
                <div className="flex flex-col items-center">
                  <div className="text-black font-bold text-base mb-2">Tiger</div>
                  {vm?.tigerImg && (
                    <img
                      src={vm.tigerImg}
                      alt="Tiger card"
                      className="w-[50px] border border-black rounded-[20px] shadow"
                    />
                  )}
                  {resData?.result?.mainWinner === "T" && (
                    <WinnerPill label="Winner" />
                  )}
                </div>
              </div>

              {/* Results grid */}
              <div className="text-[12px] sm:text-sm">
                {vm?.rows.map((row, idx) => (
                  <ResultRow key={idx} title={row.title} columns={row.columns} isWin={row.isWin} />
                ))}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default DTL2020;
