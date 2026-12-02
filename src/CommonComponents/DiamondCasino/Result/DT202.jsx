import React, { useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { AnimatePresence, motion } from "framer-motion";
import { FaTrophy } from "react-icons/fa";
import { selectSiteHeaderColor } from "../../../utils/helper/commonSelectors";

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
        <div className="font-bold text-black text-[12px] text-center mb-1">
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
                <span className="text-[12px]">{label}</span>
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

const DT202 = ({ isOpen, onClose, gameId: gmid, result }) => {
  const headerColor = useSelector(selectSiteHeaderColor());
  const [resData, setResData] = useState(null);

  useEffect(() => {
    if (result) setResData(result);
  }, [result]);

  const vm = useMemo(() => {
    if (!resData) return null;

    const winner = resData.winner?.toUpperCase();
    const dragonCard = resData.cards?.DRAGON?.card_1;
    const tigerCard = resData.cards?.TIGER?.card_1;

    // Find results for each market
    const getMarketResult = (marketName) => {
      return resData.results?.find(m => m.marketName === marketName);
    };

    const winnerMarket = getMarketResult("WINNER");
    const dragonOddEven = getMarketResult("DRAGON ODD/EVEN");
    const tigerOddEven = getMarketResult("TIGER ODD/EVEN");
    const dragonColor = getMarketResult("DRAGON CARD COLOR");
    const tigerColor = getMarketResult("TIGER CARD COLOR");
    const dragonCardMarket = getMarketResult("DRAGON CARD");
    const tigerCardMarket = getMarketResult("TIGER CARD");

    const rows = [
      {
        title: "WINNER",
        columns: ["TIGER", "TIE", "DRAGON"],
        isWin: (i) => {
          if (i === 0) return winner === "TIGER";
          if (i === 1) return winner === "TIE" || winner === "T";
          if (i === 2) return winner === "DRAGON" || winner === "D";
          return false;
        },
      },
      {
        title: "DRAGON ODD/EVEN",
        columns: ["DRAGON ODD", "DRAGON EVEN"],
        isWin: (i) => {
          const runners = dragonOddEven?.runners || [];
          return i === 0 ? runners[0]?.result === "WINNER" : runners[1]?.result === "WINNER";
        },
      },
      {
        title: "TIGER ODD/EVEN",
        columns: ["TIGER ODD", "TIGER EVEN"],
        isWin: (i) => {
          const runners = tigerOddEven?.runners || [];
          return i === 0 ? runners[0]?.result === "WINNER" : runners[1]?.result === "WINNER";
        },
      },
      {
        title: "DRAGON CARD COLOR",
        columns: ["DRAGON RED", "DRAGON BLACK"],
        isWin: (i) => {
          const runners = dragonColor?.runners || [];
          return i === 0 ? runners[0]?.result === "WINNER" : runners[1]?.result === "WINNER";
        },
      },
      {
        title: "TIGER CARD COLOR",
        columns: ["TIGER RED", "TIGER BLACK"],
        isWin: (i) => {
          const runners = tigerColor?.runners || [];
          return i === 0 ? runners[0]?.result === "WINNER" : runners[1]?.result === "WINNER";
        },
      },
      {
        title: "DRAGON CARD",
        columns: ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"],
        isWin: (i) => {
          const runners = dragonCardMarket?.runners || [];
          return runners[i]?.result === "WINNER";
        },
      },
      {
        title: "TIGER CARD",
        columns: ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"],
        isWin: (i) => {
          const runners = tigerCardMarket?.runners || [];
          return runners[i]?.result === "WINNER";
        },
      },
    ];

    return {
      roundId: resData.roundId,
      dragonImg: dragonCard ? `/card/${dragonCard}.png` : null,
      tigerImg: tigerCard ? `/card/${tigerCard}.png` : null,
      rows,
      mainWinner: winner,
    };
  }, [resData]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[999999] font-[Tahoma,Helvetica,sans-serif] flex items-start justify-center bg-black bg-opacity-50 px-2"
        >
          <motion.div
            initial={{ scale: 0.9, y: -50 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.9, y: -50 }}
            className="bg-white rounded-md shadow-lg w-full sm:w-[400px] overflow-hidden relative max-h-[87vh] top-[8px] flex flex-col"
          >
            {/* Header */}
            <div
              className="relative flex items-center justify-center px-4 py-2 text-white font-bold text-sm sm:text-base"
              style={{
                background: `linear-gradient(180deg, ${headerColor?.start || "#0d47a1"}, ${headerColor?.end || "#1976d2"})`,
              }}
            >
              <span className="text-start w-full">20-20 DRAGON TIGER</span>
              <button
                onClick={() => {
                  onClose();
                }}
                className="absolute text-[18px] font-bold right-3 top-1/2 -translate-y-1/2 hover:opacity-80"
              >
                ×
              </button>
            </div>

            {/* Content */}
            <div className="overflow-y-auto">
              <div className="text-end text-[12px] text-black py-2 px-3">
                <span className="font-bold">Round Id: {vm?.roundId}</span>
              </div>

              {/* Dragon & Tiger Cards */}
              <div className="flex justify-center items-start gap-10 py-4">
                <div className="flex flex-col items-center space-y-2">
                  <div className="font-bold text-[14px] text-black">Dragon</div>
                  {vm?.dragonImg && (
                    <div className=" overflow-hidden flex items-center justify-center border border-gray-600 rounded-2xl shadow-sm">
                      <img src={vm.dragonImg} alt="Dragon" className="object-contain" />
                    </div>
                  )}
                  {vm?.mainWinner === "DRAGON" && (
                    <div className="bg-green-600 text-white text-[12px] font-bold px-3 py-1 rounded-md shadow">Winner</div>
                  )}
                </div>

                <div className="h-[160px] w-[1px] bg-gray-300"></div>

                <div className="flex flex-col items-center space-y-2">
                  <div className="font-bold text-[14px] text-black">Tiger</div>
                  {vm?.tigerImg && (
                    <div className=" overflow-hidden flex items-center justify-center border border-gray-600 rounded-2xl shadow-sm">
                      <img src={vm.tigerImg} alt="Tiger" className="object-contain" />
                    </div>
                  )}
                  {vm?.mainWinner === "TIGER" && (
                    <div className="bg-green-600 text-white text-[12px] font-bold px-3 py-1 rounded-md shadow">Winner</div>
                  )}
                </div>
              </div>

              {/* Results Rows */}
              <div className="text-[12px] sm:text-sm">
                {vm?.rows.map((row, idx) => (
                  <ResultRow
                    key={idx}
                    title={row.title}
                    columns={row.columns}
                    isWin={row.isWin}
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

export default DT202;