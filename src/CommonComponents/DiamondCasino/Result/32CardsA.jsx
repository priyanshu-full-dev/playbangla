import { IoCloseSharp } from "react-icons/io5";
import React, { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { AnimatePresence, motion } from "framer-motion";
import { FaTrophy } from "react-icons/fa";
import { getDresult } from "../../../api";
import { selectSiteHeaderColor } from "../../../utils/helper/commonSelectors";

const Cards32A = ({ isOpen, onClose, gameId: gmid, result }) => {
  const mid = result?.mid || result?.roundId;
  const [resData, setResData] = useState(result || null);

  const fetchData = async () => {
    try {
      const res = await getDresult(gmid, "card32", mid);
      const data = res?.data?.data?.[0] || res?.data?.data || res?.data;
      if (data) setResData(data);
    } catch (error) {
      console.error("Error fetching result:", error);
    }
  };

  useEffect(() => {
    if (result) {
      setResData(result);
    } else if (isOpen && mid) {
      fetchData();
    }
  }, [isOpen, mid, result]);

  const headerColor = useSelector(selectSiteHeaderColor());

  const playersMap = {
    "Player 8": [],
    "Player 9": [],
    "Player 10": [],
    "Player 11": [],
  };

  const rawCards = resData?.cards;
  if (rawCards && typeof rawCards === "object" && !Array.isArray(rawCards)) {
    playersMap["Player 8"] = Array.isArray(rawCards.PLAYER_8)
      ? rawCards.PLAYER_8
      : Object.values(rawCards.PLAYER_8 || {});
    playersMap["Player 9"] = Array.isArray(rawCards.PLAYER_9)
      ? rawCards.PLAYER_9
      : Object.values(rawCards.PLAYER_9 || {});
    playersMap["Player 10"] = Array.isArray(rawCards.PLAYER_10)
      ? rawCards.PLAYER_10
      : Object.values(rawCards.PLAYER_10 || {});
    playersMap["Player 11"] = Array.isArray(rawCards.PLAYER_11)
      ? rawCards.PLAYER_11
      : Object.values(rawCards.PLAYER_11 || {});
  } else {
    const allCards = typeof rawCards === "string" ? rawCards.split(",") : [];
    const playerKeys = Object.keys(playersMap);
    allCards.forEach((card, index) => {
      const playerKey = playerKeys[index % 4];
      if (card && card !== "1" && card.length > 2) {
        playersMap[playerKey].push(card);
      }
    });
  }

  // winner mapping
  const winMap = {
    "1": "Player 8",
    "2": "Player 9",
    "3": "Player 10",
    "4": "Player 11",
    "PLAYER_8": "Player 8",
    "PLAYER_9": "Player 9",
    "PLAYER_10": "Player 10",
    "PLAYER_11": "Player 11",
    "8": "Player 8",
    "9": "Player 9",
    "10": "Player 10",
    "11": "Player 11",
  };

  const rawWinner = resData?.winner || resData?.win || "";
  const winner = winMap[String(rawWinner).toUpperCase()] || String(rawWinner);

  const players = [
    { label: "Player 8", cards: playersMap["Player 8"] },
    { label: "Player 9", cards: playersMap["Player 9"] },
    { label: "Player 10", cards: playersMap["Player 10"] },
    { label: "Player 11", cards: playersMap["Player 11"] },
  ];

  const winnerIndex = players.findIndex((p) => p.label === winner);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[999999]  justify-center bg-black bg-opacity-50 px-2"
        >
          <motion.div
            initial={{ scale: 0.95, y: -30 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.9, y: -30 }}
            transition={{ duration: 0.25 }}
            className="bg-white rounded shadow-lg w-full sm:w-[340px] overflow-hidden"
          >
            {/* Header */}
            <div
              className="flex items-center justify-between px-4 py-2 text-white font-bold text-sm"
              style={{
                background: `linear-gradient(180deg, ${headerColor?.start || "#0d47a1"
                  }, ${headerColor?.end || "#1976d2"})`,
              }}
            >
              <span>32 CARDS - A</span>
              <button
                onClick={onClose}
                className="text-xl font-bold hover:opacity-70"
              >
                <IoCloseSharp />
              </button>
            </div>
            {/* Round Id */}
            <div className="px-4 py-2 text-[12px] text-black border-b border-gray-200">
              <span className="font-bold">Round Id: {result?.mid}</span>
            </div>
            {/* Players List */}
            <div className="p-4">
              {players.map((player, idx) => {
                const isWinner = winnerIndex === idx; // Determine if current player is winner
                return (
                  <div
                    key={player.label}
                    className="flex items-center gap-3 mb-3 last:mb-0"
                  >
                    <div className="font-bold text-[12px] text-black whitespace-nowrap">
                      {player.label} <span>-</span>
                    </div>

                    {/* Render cards as images from public/cards/ folder */}
                    <div className="flex gap-1 ">
                      {player.cards.length > 0 ? (
                        player.cards.map((card, i) => (
                          <img
                            key={i}
                            src={
                              String(card).endsWith(".png")
                                ? `/card/${card}`
                                : String(card).endsWith("_")
                                  ? `/card/${card}.png`
                                  : /^[SHDC][0-9AJQK]+$/i.test(String(card))
                                    ? `/card/${card}_.png`
                                    : `/cards/${card}.webp`
                            }
                            alt={card}
                            className="w-[30px] rounded-md border border-black shadow"
                            onError={(e) => {
                              if (!e.currentTarget.src.includes("/card/0.png")) {
                                e.currentTarget.src = "/card/0.png";
                              }
                            }}
                          />
                        ))
                      ) : (
                        <span className="text-gray-400">–</span>
                      )}
                    </div>

                    {/* Trophy icon color changes if winner */}
                    <FaTrophy
                      className={`ml-2 text-[15.75px] ${isWinner ? "text-green-600" : "text-red-500 rotate-180"
                        }`}
                    />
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

export default Cards32A;