import React, { useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { AnimatePresence, motion } from "framer-motion";
import { IoCloseSharp } from "react-icons/io5";
import { FaTrophy } from "react-icons/fa";
import { selectSiteHeaderColor } from "../../../utils/helper/commonSelectors";




const cardSrc = (value) => {
  if (!value) return "/cards/A.webp";
  return `/card/${value}.png`;
};

const Row = ({ title, items }) => {
  return (
    <div className="py-2 border-b border-[#ddd]">
      <style jsx>{`
        @keyframes pulseShadow {
          0%   { box-shadow: 0 0 0 0 rgba(29,127,30,0.55); }
          70%  { box-shadow: 0 0 0 10px rgba(29,127,30,0); }
          100% { box-shadow: 0 0 0 0 rgba(29,127,30,0); }
        }
        .pulse-shadow { animation: pulseShadow 1.4s infinite; border-radius: 50%; }
      `}</style>
      {title && (
        <div className="text-center text-[11px] font-bold text-[#2b2b2b] tracking-wide">{title}</div>
      )}
      <div className="grid grid-cols-2 gap-1">
        {items.map((it, idx) => (
          <motion.div
            key={`${title}-${idx}`}
            initial={{ y: 8, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.25, delay: idx * 0.03 }}
            className="flex items-center justify-center py-1"
          >
            <div className="flex items-center gap-2">
              <span className="text-[12px]">{it.label}</span>
              <FaTrophy
                className={`text-[16px] pulse-shadow ${it.win ? "text-[green]" : "text-[red] rotate-180"
                  }`}
              />
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

const AAAMatchResult = ({ isOpen, onClose, mid, result }) => {
  const headerColor = useSelector(selectSiteHeaderColor());
  const [payload, setPayload] = useState(null);

  useEffect(() => {
    if (result) {
      setPayload(result);
    }
  }, [result]);

  const w = payload || {};
  const cardCode = w.cards?.card;

  // New Data Format ke hisaab se mapping
  const rows = useMemo(() => {
    if (!Array.isArray(w.results)) return [];

    return w.results.map((market) => {
      const items = market.runners.map((runner) => {
        const label = market.runnersName?.[runner.selectionId] || runner.selectionId;
        const win = runner.result === "WINNER";

        return { label, win };
      });

      return {
        title: market.marketName,
        items,
      };
    });
  }, [w.results]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-[999999] font-[Tahoma,Helvetica,sans-serif] flex items-start justify-center bg-black/50 px-2"
        >
          <motion.div
            initial={{ scale: 0.94, y: -40 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.94, y: -40 }}
            transition={{ duration: 0.25 }}
            className="bg-white rounded-md border border-white shadow-lg w-full sm:w-[380px] overflow-hidden relative max-h-[88vh] top-[10px] flex flex-col"
          >
            {/* Header */}
            <div
              className="relative flex items-center justify-center px-4 py-2 text-white font-bold text-sm"
              style={{
                background: `linear-gradient(180deg, ${headerColor?.start || "#153d68"}, ${headerColor?.end || "#1a4f82"})`,
              }}
            >
              <span className="w-full truncate">AMAR AKBAR ANTHONY</span>
              <button
                onClick={onClose}
                className="absolute right-3 top-1/2 -translate-y-1/2 hover:opacity-80"
                aria-label="Close"
              >
                <IoCloseSharp size={18} />
              </button>
            </div>

            {/* Body */}
            <div className="overflow-y-auto">
              {/* Round Id */}
              <div className="text-end text-[12px] text-black py-2 px-3">
                <span className="font-bold">Round Id: {w.roundId || mid}</span>
              </div>

              {/* Winner name + card + badge */}
              <div className="flex flex-col items-center gap-2 pb-2">

                <div className="flex items-center justify-center py-2">
                  <img
                    src={cardSrc(cardCode)}
                    alt="card"
                    className="w-[50px] border border-black rounded-[12px] shadow"
                  />
                </div>
                <span className="px-5 py-2.5 rounded-md bg-[#2fb45f] text-white text-[15px] font-bold">
                  Winner
                </span>
              </div>

              {/* Rows */}
              <div className="text-[12px]">
                {rows.map((r, i) => (
                  <Row key={i} title={r.title} items={r.items} />
                ))}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default AAAMatchResult;