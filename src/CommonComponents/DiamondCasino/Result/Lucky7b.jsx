import { IoCloseSharp } from "react-icons/io5";
import React, { useEffect, useState } from "react";
import { selectSiteHeaderColor } from "../../../utils/helper/commonSelectors";
import { useSelector } from "react-redux";
import { AnimatePresence, motion } from "framer-motion";
import { FaTrophy } from "react-icons/fa";
import { getDresult } from "../../../api";

const Lucky7b = ({ isOpen, onClose, gameId: gmid, result }) => {
  const mid = result?.mid;
  const [resData, setResData] = useState(null);

  const fetchData = async () => {
    try {
      const res = await getDresult(gmid, "lucky7u", mid);
      const raw = res?.data?.data?.[0];

      if (!raw) {
        setResData(null);
        return;
      }

      // 🎴 CARD PARSE
      let cardRaw =
        raw?.cards?.card ||
        raw?.cards?.CARD?.card_1 ||
        raw?.cards ||
        raw?.card ||
        "";
      if (typeof cardRaw !== "string") {
        cardRaw = String(cardRaw?.card || cardRaw?.card_1 || "");
      }

      let rank = "";
      let suitCode = "";

      // Format 1: "CQ_", "H2_", "S10_"
      if (/^[SHDC][0-9AJQK]+_?$/i.test(cardRaw)) {
        const suitLetter = cardRaw[0].toUpperCase();
        rank = cardRaw.slice(1).replace("_", "").toUpperCase();
        const suitLetterMap = { S: "SS", H: "HH", D: "DD", C: "CC" };
        suitCode = suitLetterMap[suitLetter] || "";
      }
      // Format 2: "QSS", "2HH", "10DD"
      else if (cardRaw.length >= 3) {
        suitCode = cardRaw.slice(-2).toUpperCase();
        rank = cardRaw.slice(0, -2).toUpperCase();
      } else {
        rank = cardRaw.toUpperCase();
      }

      // 🎯 SUIT MAP
      const suitMap = {
        SS: "spade",
        HH: "heart",
        DD: "diamond",
        CC: "club",
      };

      // 🎯 RANK NUMBER MAP (fix for J,Q,K,A)
      const rankValueMap = {
        A: 1,
        J: 11,
        Q: 12,
        K: 13,
      };

      // 🎯 COLOR FROM DESC OR SUIT
      const descParts = raw?.newdesc?.split("#") || [];
      let color = descParts[2]?.toLowerCase();
      if (!color && suitCode) {
        color = (suitCode === "HH" || suitCode === "DD") ? "red" : "black";
      }

      const mapped = {
        card: cardRaw,
        rank,
        suit: suitMap[suitCode] || "",
        color: color || "",
        rankNum: rankValueMap[rank] || parseInt(rank) || 0,
      };

      setResData(mapped);
    } catch (error) {
      console.error("Error fetching sportsbook data:", error);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchData();
    }
  }, [isOpen]);

  const headerColor = useSelector(selectSiteHeaderColor());

  const resultConfig = [
    {
      title: "WINNER",
      columns: ["LOW CARD (A to 6)", "HIGH CARD (8 to K)"],
      wins: [
        resData?.rank &&
        ["A", "2", "3", "4", "5", "6"].includes(resData.rank),
        resData?.rank &&
        ["8", "9", "10", "J", "Q", "K"].includes(resData.rank),
      ],
    },
    {
      title: "LUCKY ODD/EVEN",
      columns: ["EVEN", "ODD"],
      wins: [
        resData?.rankNum % 2 === 0,
        resData?.rankNum % 2 === 1,
      ],
    },
    {
      title: "LUCKY COLOR",
      columns: ["RED", "BLACK"],
      wins: [
        resData?.color === "red",
        resData?.color === "black",
      ],
    },
    {
      title: "LUCKY CARD SUIT",
      columns: ["SPADES", "HEARTS", "DIAMONDS", "CLUBS"],
      wins: [
        resData?.suit === "spade",
        resData?.suit === "heart",
        resData?.suit === "diamond",
        resData?.suit === "club",
      ],
    },
    {
      title: "LUCKY CARD",
      columns: [
        "A", "2", "3", "4", "5", "6", "7",
        "8", "9", "10", "J", "Q", "K"
      ],
      wins: [
        "A", "2", "3", "4", "5", "6", "7",
        "8", "9", "10", "J", "Q", "K"
      ].map((c) => resData?.rank === c),
    },
  ];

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
            className="bg-white rounded-md border border-white shadow-lg w-full sm:w-[400px] overflow-hidden relative max-h-[87vh] top-[8px] flex flex-col"
          >
            {/* Header */}
            <div
              className="relative flex items-center justify-center px-4 py-2 text-white font-bold text-sm sm:text-base"
              style={{
                background: `linear-gradient(180deg, ${headerColor?.start || "#0d47a1"
                  }, ${headerColor?.end || "#1976d2"})`,
              }}
            >
              <span className="text-start w-full">LUCKY 7 - B</span>
              <button
                onClick={onClose}
                className="absolute text-[18px] font-bold right-3 top-1/2 -translate-y-1/2 hover:opacity-80"
              >
                ×
              </button>
            </div>

            {/* Scrollable Content */}
            <div className="overflow-y-auto">
              {/* Round Id */}
              <div className="text-end text-[12px] text-[black] py-2 px-3">
                <span className="font-bold">Round Id: {result?.mid}</span>
              </div>

              {/* Card Display */}
              <div className="flex justify-center py-3 border-b border-[#ccc]">
                <img
                  src={
                    !resData?.card || resData.card === "0"
                      ? "/card/0.png"
                      : String(resData.card).endsWith(".png")
                        ? `/card/${resData.card}`
                        : String(resData.card).endsWith("_")
                          ? `/card/${resData.card}.png`
                          : /^[SHDC][0-9AJQK]+$/i.test(String(resData.card))
                            ? `/card/${resData.card}_.png`
                            : `/cards/${resData.card}.webp`
                  }
                  alt="card"
                  className="w-[50px] border border-black rounded-[20px] shadow"
                  onError={(e) => {
                    if (!e.currentTarget.src.includes("/card/0.png")) {
                      e.currentTarget.src = "/card/0.png";
                    }
                  }}
                />
              </div>

              {/* Results */}
              <div className="text-[12px] sm:text-sm">
                {resultConfig.map((row, idx) => (
                  <ResultRow
                    key={idx}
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

const ResultRow = ({ title, columns, wins }) => {
  return (
    <div className="py-2 border-b border-[#ccc]">
      <style jsx>{`
        @keyframes pulseShadow {
          0% {
            box-shadow: 0 0 0 0 rgba(29, 127, 30, 0.6);
          }
          70% {
            box-shadow: 0 0 0 10px rgba(29, 127, 30, 0);
          }
          100% {
            box-shadow: 0 0 0 0 rgba(29, 127, 30, 0);
          }
        }
        .pulse-shadow {
          animation: pulseShadow 1.5s infinite;
          border-radius: 50%;
        }
      `}</style>

      {title && (
        <div className="font-bold text-[black] text-[12px] text-center">
          {title}
        </div>
      )}

      <div className="grid grid-cols-2 gap-2">
        {columns.map((col, idx) => {
          const win = wins && wins[idx];
          return (
            <motion.div
              key={idx}
              className="flex flex-col items-center justify-center p-1 rounded"
              initial={{ y: 10, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.3, delay: idx * 0.05 }}
            >
              <div className="flex items-center gap-2">
                <span className="text-[12px]">{col}</span> -
                <FaTrophy
                  className={`text-[16px] pulse-shadow ${win ? "text-[green]" : "text-[red] rotate-180"
                    }`}
                />
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};

export default Lucky7b;