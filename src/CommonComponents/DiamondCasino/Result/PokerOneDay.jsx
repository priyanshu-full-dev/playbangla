import { IoCloseSharp } from "react-icons/io5";
import React, { useEffect, useState } from "react";
import { selectSiteHeaderColor } from "../../../utils/helper/commonSelectors";
import { useSelector } from "react-redux";
import { AnimatePresence, motion } from "framer-motion";
import { FaTrophy } from "react-icons/fa";

const PokerOneDay = ({ isOpen, onClose, gameId: gmid, result }) => {
  console.log({ result });

  const mid = result?.roundId;
  const [resData, setResData] = useState(null);
  const data = result;

  const headerColor = useSelector(selectSiteHeaderColor());

  const allCards = resData?.cards?.split(",") || [];
  const playerA = [
    data?.cards?.PLAYER_A?.card_1,
    data?.cards?.PLAYER_A?.card_2,
  ].filter(Boolean);

  const playerB = [
    data?.cards?.PLAYER_B?.card_1,
    data?.cards?.PLAYER_B?.card_2,
  ].filter(Boolean);

  const boardCards = [
    data?.cards?.BOARD?.card_1,
    data?.cards?.BOARD?.card_2,
    data?.cards?.BOARD?.card_3,
    data?.cards?.BOARD?.card_4,
    data?.cards?.BOARD?.card_5,
  ].filter(Boolean);

  const resultConfig =
    data?.results?.map((market) => {
      const cols = [];
      const wins = [];

      market.runners.forEach((runner) => {
        cols.push(market.runnersName[runner.selectionId]);
        wins.push(runner.result === "WINNER");
      });

      return {
        title: market.marketName,
        columns: cols,
        wins,
      };
    }) || [];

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
              <span className="text-start w-full">20-20 POKER - A</span>
              <button
                onClick={onClose}
                className="absolute text-[18px] font-bold right-3 top-1/2 -translate-y-1/2 hover:opacity-80"
              >
                <IoCloseSharp />
              </button>
            </div>

            {/* Content */}
            <div className="overflow-y-auto">
              {/* Round Id */}
              <div className="text-start text-[12px] text-black py-2 px-2">
                <span className="font-bold">Round Id: {mid}</span>
              </div>

              {/* Players + Board */}
              <div className="flex flex-col gap-4 items-start py-3 border-b border-[#ccc]">
                {/* Board */}
                {boardCards?.length > 0 && (
                  <PlayerCards title="Board" cards={boardCards} />
                )}

                {/* Player A */}
                <PlayerCards title="Player A" cards={playerA} />

                {/* Player B */}
                <PlayerCards title="Player B" cards={playerB} />

                {resData?.win === "11" && (
                  <div className="text-center">
                    <button className="bg-green-600 text-white font-bold px-4 py-2 rounded-md">
                      Winner
                    </button>
                  </div>
                )}

                {resData?.win === "21" && (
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

const PlayerCards = ({ title, cards }) => (
  <div className="flex  items-center gap-1 px-2">
    <b className="text-[12px] uppercase">{title} -</b>
    <div className="flex gap-2 mt-1">
      {cards.map((value, i) => (
        <img
          key={i}
          src={`/card/${value}.png`}
          alt="card"
          className="w-[30px] border border-black rounded-[6px] shadow"
        />
      ))}
    </div>
  </div>
);

const ResultRow = ({ title, columns, wins }) => {
  return (
    <div className="py-2 border-b border-[#ccc]">
      <style jsx>{`
        @keyframes pulseShadow {
          0% {
            -webkit-box-shadow: 0 0 0 0 rgba(29, 127, 30, 0.6);
            box-shadow: 0 0 0 0 rgba(29, 127, 30, 0.6);
          }
          70% {
            -webkit-box-shadow: 0 0 0 10px rgba(29, 127, 30, 0);
            box-shadow: 0 0 0 10px rgba(29, 127, 30, 0);
          }
          100% {
            -webkit-box-shadow: 0 0 0 0 rgba(29, 127, 30, 0);
            box-shadow: 0 0 0 0 rgba(29, 127, 30, 0);
          }
        }
        .pulse-shadow {
          animation: pulseShadow 1.5s infinite;
          border-radius: 50%;
        }
      `}</style>
      {title && (
        <div className="font-bold text-black text-[12px] text-center">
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

export default PokerOneDay;
