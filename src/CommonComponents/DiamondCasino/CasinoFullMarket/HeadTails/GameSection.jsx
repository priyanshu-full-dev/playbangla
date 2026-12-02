import { useState, useRef, useEffect } from "react";
import CoinFlip from "./CoinFlip";
import BetPanel from "./BetPanel";
import Result from "./Result";
import Timer from "./Timer";

export default function GameSection() {
  const [selected, setSelected] = useState(null);
  const [amount, setAmount] = useState(0);
  const [history, setHistory] = useState([]);
  const [locked, setLocked] = useState(false);
  const [round, setRound] = useState(0);
  const [resultText, setResultText] = useState("");

  const coinRef = useRef();

  useEffect(() => {
    const unlockAudio = () => {
      const audio = new Audio("/sounds/flip.mp3");

      audio
        .play()
        .then(() => {
          audio.pause();
          audio.currentTime = 0;
        })
        .catch(() => {});

      window.removeEventListener("click", unlockAudio);
    };

    window.addEventListener("click", unlockAudio);
  }, []);

  // ⏱ Timer ends (20 → 0)
  const handleTimerEnd = () => {
    setLocked(true);

    const res = coinRef.current.flipCoin();

    // show result text after flip
    setTimeout(() => {
      setResultText(res === "HEAD" ? "HEADS WINS" : "TAILS WINS");
    }, 2000);

    // keep locked for 10 sec
    setTimeout(() => {
      setLocked(false);
      setResultText("");
      setRound((r) => r + 1); // restart timer
    }, 10000);
  };

  const handleResult = (res) => {
    setHistory((prev) => [res, ...prev.slice(0, 9)]);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-200 w-[55%] mx-auto">
      <div className="w-full max-w-5xl bg-white rounded-xl shadow-lg overflow-hidden relative">
        {/* TIMER */}
        <Timer trigger={round} onEnd={handleTimerEnd} />

        {/* RESULT TEXT */}
        {resultText && (
          <div className="absolute top-20 w-full text-center text-yellow-400 text-xl font-bold">
            {resultText}
          </div>
        )}

        {/* GAME AREA */}
        <div className="bg-black flex flex-col justify-between py-10 min-h-[600px]">
          <CoinFlip ref={coinRef} onResult={handleResult} />

          <BetPanel
            selected={selected}
            setSelected={setSelected}
            setAmount={setAmount}
            locked={locked}
          />
        </div>

        <div className="bg-black py-1 px-6 border-t">
          <Result history={history} />
        </div>
      </div>
    </div>
  );
}
