import { IoCloseSharp } from "react-icons/io5";
import React, { useMemo } from "react";
import { selectSiteHeaderColor } from "../../../utils/helper/commonSelectors";
import { useSelector } from "react-redux";
import { AnimatePresence, motion } from "framer-motion";
import { FaTrophy } from "react-icons/fa";

const CT3081Result = ({ isOpen, onClose, gameId: gmid, mid, result }) => {
  const headerColor = useSelector(selectSiteHeaderColor());

  const resultView = useMemo(() => {
    const cardsObj = result?.cards || {};

    const playerA = Object.values(cardsObj?.PLAYER_A || {}).filter(Boolean);
    const playerB = Object.values(cardsObj?.PLAYER_B || {}).filter(Boolean);

    const rawWinner = String(result?.winner || "")
      .toUpperCase()
      .trim();
    const mainWinner = rawWinner === "A" ? "A" : rawWinner === "B" ? "B" : "T";

    const winnerMarket = Array.isArray(result?.results)
      ? result.results.find(
        (m) => m?.marketName?.toUpperCase().trim() === "WINNER",
      )
      : null;

    const columns = winnerMarket?.runnersName
      ? Object.values(winnerMarket.runnersName)
      : ["PLAYER A", "PLAYER B"];

    const winnerSelectionId = winnerMarket?.runners?.find(
      (r) => r.result === "WINNER",
    )?.selectionId;

    const winnerMappedName = winnerSelectionId
      ? winnerMarket?.runnersName?.[winnerSelectionId]
      : null;

    const wins = columns.map((col) =>
      winnerMappedName
        ? col.toUpperCase().trim() === winnerMappedName.toUpperCase().trim()
        :
        (col.toUpperCase().includes("A") && mainWinner === "A") ||
        (col.toUpperCase().includes("B") && mainWinner === "B"),
    );

    return {
      playerA,
      playerB,
      mainWinner,
      resultConfig: [
        {
          title: "WINNER",
          columns,
          wins,
        },
      ],
    };
  }, [result]);

  const { playerA, playerB, mainWinner, resultConfig } = resultView;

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
                background: `linear-gradient(180deg, ${headerColor?.start || "#0d47a1"
                  }, ${headerColor?.end || "#1976d2"})`,
              }}
            >
              <span className="text-start w-full">MUFLIS TEEN PATTI</span>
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
                <span className="font-bold">
                  Round Id: {mid || result?.roundId || "-"}
                </span>
              </div>

              <div className="flex flex-col gap-4 items-center py-3 border-b border-[#ccc]">
                {/* Player A */}
                <PlayerCards title="Player A" cards={playerA} />

                {mainWinner === "A" && (
                  <div className="text-center">
                    <button className="bg-green-600 text-white font-bold px-4 py-2 rounded-md">
                      Winner
                    </button>
                  </div>
                )}

                {/* Player B */}
                <PlayerCards title="Player B" cards={playerB} />

                {mainWinner === "B" && (
                  <div className="text-center">
                    <button className="bg-green-600 text-white font-bold px-4 py-2 rounded-md">
                      Winner
                    </button>
                  </div>
                )}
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

const PlayerCards = ({ title, cards }) => {
  const validCards = (cards || []).filter((c) => c && c !== "1");

  return (
    <div className="flex flex-col items-center">
      <b>{title}</b>
      <div className="flex gap-2 mt-1">
        {validCards.map((value, i) => (
          <img
            key={i}
            src={`/card/${value}.png`}
            alt="card"
            className="w-[50px] border border-black rounded-[18px] shadow"
          />
        ))}
      </div>
    </div>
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

export default CT3081Result;
