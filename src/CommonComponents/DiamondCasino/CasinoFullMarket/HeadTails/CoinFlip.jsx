import { useState, forwardRef, useImperativeHandle } from "react";
import headImg from "../assets/coin-head.png";
import tailImg from "../assets/coin-tail.png";
const flipSound = new Audio("/sounds/flip.mp3");
const headSound = new Audio("/sounds/head-win.mp3");
const tailSound = new Audio("/sounds/tail-win.mp3");

const CoinFlip = forwardRef(({ onResult }, ref) => {
  const [flipping, setFlipping] = useState(false);
  const [result, setResult] = useState("HEAD");

  const flipCoin = () => {
    if (flipping) return;

    setFlipping(true);

    const res = Math.random() < 0.5 ? "HEAD" : "TAIL";

    flipSound.currentTime = 0;
    flipSound.play().catch(() => {});

    setTimeout(() => {
      setResult(res);
    }, 1800);

    setTimeout(() => {
      setFlipping(false);
      onResult(res);

      const resultSound = res === "HEAD" ? headSound : tailSound;
      resultSound.currentTime = 0;
      resultSound.play().catch(() => {});
    }, 2000);

    return res;
  };

  useImperativeHandle(ref, () => ({
    flipCoin,
  }));

  return (
    <div className="flex flex-col items-center">
      <div className="perspective">
        <div
          className={`coin ${flipping ? "flipping" : ""} ${
            result === "HEAD" ? "heads" : "tails"
          }`}
        >
          <div className="side front">
            <img src={headImg} />
          </div>

          <div className="side back">
            <img src={tailImg} />
          </div>
        </div>
      </div>
    </div>
  );
});

export default CoinFlip;
