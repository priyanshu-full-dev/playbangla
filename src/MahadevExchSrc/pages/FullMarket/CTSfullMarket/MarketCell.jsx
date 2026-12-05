import React, { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import "./MarketCell.css";
import { formatToKOrM } from "./MarketOdds";

const MarketCell = React.memo(function MarketCell({
  handleMarketCellClick,
  price,
  size,
  bgColor,
  betType,
  hideOnMobile = false,
}) {
  const [flash, setFlash] = useState(false);
  const prevPrice = useRef(null);
  const prevSize = useRef(null);

  const isFirstPrice = useRef(true);
  const isFirstSize = useRef(true);

  useEffect(() => {
    const priceChanged = price !== prevPrice.current;
    const sizeChanged = size !== prevSize.current;

    if (priceChanged || sizeChanged) {
      setFlash(true);
      const timeout = setTimeout(() => setFlash(false), 222);

      prevPrice.current = price;
      prevSize.current = size;

      return () => clearTimeout(timeout);
    }

    if (price && isFirstPrice.current) {
      isFirstPrice.current = false;
    }

    if (size && isFirstSize.current) {
      isFirstSize.current = false;
    }
  }, [price, size]);

  return (
    <div
      onClick={() => handleMarketCellClick(bgColor, price, betType)}
      className={`market-cell rounded-md flex-1 min-w-0 ${
        hideOnMobile ? "hidden md:flex md:basis-1/6" : "flex basis-1/2 md:basis-1/6"
      } flex-col justify-evenly items-center h-[2.70rem] p-1 transition-colors duration-300 ${flash ? "flash" : ""}`}
      style={{
        backgroundColor: bgColor,
      }}
    >
      <AnimatePresence mode="wait">
        <motion.span
          key={price} // re-triggers animation on price change
          className="text-[13px] sm:text-[14px] font-bold truncate max-w-full"
        >
          {price ? price : 0}
        </motion.span>
      </AnimatePresence>

      <AnimatePresence mode="wait">
        <motion.span
          key={size} // re-triggers animation on size change
          className="text-[10px] sm:text-[11px] text-[#00000080] font-bold truncate max-w-full"
        >
          {formatToKOrM(size) || "--"}
        </motion.span>
      </AnimatePresence>
    </div>
  );
});

export default MarketCell;
