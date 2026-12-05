import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import CoinFlip from "../CasinoIframe/CoinFlip";
import Result from "./HeadTails/Result";
import BetPanel from "./HeadTails/BetPanel";
import Timer, { getDisplaySec } from "./HeadTails/Timer";
import { getDresult, headTailsResult } from "../../../api";

const normalizeResult = (win) => {
  if (win === undefined || win === null) return "";
  if (typeof win === "object") {
    const nested =
      win.winner ?? win.result ?? win.runnerName ?? win.name ?? win.selection;
    return nested !== undefined && nested !== win
      ? normalizeResult(nested)
      : "";
  }
  const s = String(win).trim().toUpperCase();
  if (!s) return "";
  if (
    s === "HEAD" ||
    s === "HEADS" ||
    s === "H" ||
    s === "1" ||
    s.startsWith("HEAD")
  ) {
    return "HEAD";
  }
  if (
    s === "TAIL" ||
    s === "TAILS" ||
    s === "T" ||
    s === "2" ||
    s.startsWith("TAIL")
  ) {
    return "TAIL";
  }
  return "";
};

const extractWinnerFromResultsArray = (results) => {
  if (!Array.isArray(results) || results.length === 0) return "";
  const winnerMarket =
    results.find(
      (m) =>
        String(m?.marketName || "")
          .trim()
          .toUpperCase() === "WINNER",
    ) || results[0];

  const runners = Array.isArray(winnerMarket?.runners)
    ? winnerMarket.runners
    : winnerMarket?.runners && typeof winnerMarket.runners === "object"
      ? Object.entries(winnerMarket.runners).map(([selectionId, result]) => ({
        selectionId,
        result,
      }))
      : [];

  const winRunner = runners.find((r) => {
    const rVal = String(r?.result || "")
      .trim()
      .toUpperCase();
    return rVal === "WINNER" || rVal === "WIN" || rVal === "1";
  });

  if (!winRunner) return "";

  const label =
    winnerMarket?.runnersName?.[winRunner.selectionId] ??
    winRunner.runnerName ??
    winRunner.name ??
    winRunner.selectionId;
  return normalizeResult(label);
};

const extractWinnerFromItem = (item) => {
  if (!item || typeof item !== "object") return "";
  // Check winner directly (STRICTLY NO badgeResult / badgeresult)
  const rawWin =
    item.winner !== undefined && item.winner !== null && item.winner !== ""
      ? item.winner
      : item.gameResult !== undefined &&
        item.gameResult !== null &&
        item.gameResult !== ""
        ? item.gameResult
        : item.win !== undefined && item.win !== null && item.win !== ""
          ? item.win
          : item.result !== undefined &&
            item.result !== null &&
            item.result !== "" &&
            typeof item.result !== "object"
            ? item.result
            : null;

  if (rawWin !== null) {
    const direct = normalizeResult(rawWin);
    if (direct) return direct;
  }
  return extractWinnerFromResultsArray(item.results || item.marketArr);
};

const dedupeAndFormatResults = (raw) => {
  if (!Array.isArray(raw) || raw.length === 0) return [];
  const seen = new Map();

  for (const item of raw) {
    const mid = String(item?.roundId || item?.round_id || item?.mid || "");
    if (!mid || seen.has(mid)) continue;
    const norm = extractWinnerFromItem(item);
    if (!norm) continue;
    seen.set(mid, {
      mid,
      roundId: mid,
      result: norm,
      winner: norm,
    });
    if (seen.size >= 10) break;
  }

  return Array.from(seen.values());
};

const resolveWinnerForRound = (dd, targetRoundId, extraResults) => {
  if (!targetRoundId) return "";
  const target = String(targetRoundId);

  if (dd && typeof dd === "object") {
    const ddRoundId = String(dd.roundId || dd.mid || "");
    if (ddRoundId === target) {
      // STRICTLY check winner directly (NO badgeResult / badgeresult)
      const rawWin =
        dd.winner !== undefined && dd.winner !== null && dd.winner !== ""
          ? dd.winner
          : dd.gameResult !== undefined &&
            dd.gameResult !== null &&
            dd.gameResult !== ""
            ? dd.gameResult
            : dd.win !== undefined && dd.win !== null && dd.win !== ""
              ? dd.win
              : dd.result !== undefined &&
                dd.result !== null &&
                dd.result !== "" &&
                typeof dd.result !== "object"
                ? dd.result
                : null;

      if (rawWin !== null) {
        const direct = normalizeResult(rawWin);
        if (direct) return direct;
      }

      // nice444 live-round market resultsArr shape (no roundId on market item)
      if (
        Array.isArray(dd.resultsArr) &&
        dd.resultsArr.length > 0 &&
        !dd.resultsArr[0]?.roundId &&
        !dd.resultsArr[0]?.mid
      ) {
        const fromMarket = extractWinnerFromResultsArray(dd.resultsArr);
        if (fromMarket) return fromMarket;
      }
      if (Array.isArray(dd.marketArr) && dd.marketArr.length > 0) {
        const fromMarket = extractWinnerFromResultsArray(dd.marketArr);
        if (fromMarket) return fromMarket;
      }
    }
  }

  const candidates = [
    ...(Array.isArray(dd?.resultsArr) ? dd.resultsArr : []),
    ...(Array.isArray(dd?.result) ? dd.result : []),
    ...(Array.isArray(extraResults) ? extraResults : []),
  ];

  const match = candidates.find(
    (item) =>
      String(item?.roundId || item?.round_id || item?.mid || "") === target,
  );
  return match ? extractWinnerFromItem(match) : "";
};

function CT8877({ gameId = "88.0021", data, result }) {
  const gameData = data;

  const [history, setHistory] = useState([]);
  const [latest, setLatest] = useState(null);
  const [locked, setLocked] = useState(false);

  const currentWinner = useMemo(() => {
    if (Array.isArray(history) && history.length > 0 && history[0]?.result) {
      return normalizeResult(history[0].result);
    }
    return "HEAD";
  }, [history]);

  const coinRef = useRef();
  const initialDoneRef = useRef(false);
  const flippedRoundsRef = useRef(new Set());
  const activeRoundIdRef = useRef("");
  const lastSuspendedRoundRef = useRef("");
  const diamondDataRef = useRef({});
  const resultPropRef = useRef(result);

  // Audio context unlock on initial user interaction
  useEffect(() => {
    const unlock = () => {
      const audioFiles = [
        "/sounds/flip.mp3",
        "/sounds/head-win.mp3",
        "/sounds/tail-win.mp3",
      ];
      audioFiles.forEach((src) => {
        try {
          const a = new Audio(src);
          a.volume = 0.01;
          a.play()
            .then(() => {
              a.pause();
              a.currentTime = 0;
            })
            .catch(() => { });
        } catch {
          // ignore unlock errors
        }
      });
    };
    window.addEventListener("click", unlock, { once: true });
    window.addEventListener("touchstart", unlock, { once: true });
    return () => {
      window.removeEventListener("click", unlock);
      window.removeEventListener("touchstart", unlock);
    };
  }, []);

  const diamondData = useMemo(() => {
    return (
      data?.diamondCasinoOdds?.data ||
      data?.diamondCasinoOdds ||
      data?.data?.diamondCasinoOdds ||
      data?.data ||
      data ||
      {}
    );
  }, [data]);

  diamondDataRef.current = diamondData;
  resultPropRef.current = result;

  const currentRoundId = useMemo(() => {
    return String(
      diamondData?.roundId ||
      diamondData?.mid ||
      data?.roundId ||
      data?.mid ||
      "",
    );
  }, [diamondData, data]);

  const fetchApiResults = useCallback(async (targetMid = "") => {
    // ── 1. Dedicated ultra-fast single result from stream proxy (0ms RAM cache) ──
    try {
      const resp = await fetch(
        `https://stream.chimneysolutions.info/api/casino/result/88.0021?_t=${Date.now()}`,
        { cache: "no-store" },
      );
      if (resp.ok) {
        const json = await resp.json();
        if (json?.success && json?.data) {
          const r = json.data;
          // STRICTLY check winner or gameResult (NO badgeResult / badgeresult)
          const rawW =
            r.winner !== undefined && r.winner !== null && r.winner !== ""
              ? r.winner
              : r.gameResult !== undefined &&
                r.gameResult !== null &&
                r.gameResult !== ""
                ? r.gameResult
                : r.result;
          const w = normalizeResult(rawW);
          const rMid = String(r.roundId || r.mid || "");
          if (w && (!targetMid || rMid === targetMid)) {
            return [{ mid: rMid, roundId: rMid, result: w, winner: w }];
          }
        }
      }
    } catch {
      // fall through
    }

    // ── 2. Results list from stream proxy (real-time Nice444 event results) ──
    try {
      const resp = await fetch(
        "https://stream.chimneysolutions.info/api/casino/results/88.0021",
        { cache: "no-store" },
      );
      if (resp.ok) {
        const json = await resp.json();
        if (
          json?.success &&
          Array.isArray(json?.data) &&
          json.data.length > 0
        ) {
          return json.data;
        }
      }
    } catch {
      // fall through
    }

    // ── 3. getDresult via axios (calls proxy then fallback) ───
    try {
      const res = await getDresult("88.0021", "headtails", "88.0021");
      const list =
        res?.data?.data || (Array.isArray(res?.data) ? res.data : []);
      if (Array.isArray(list) && list.length > 0) {
        if (
          !targetMid ||
          list.some((i) => String(i?.mid || i?.roundId || "") === targetMid)
        ) {
          return list;
        }
      }
    } catch {
      // fall through
    }

    // ── 4. headTailsResult (via decrypted axios API client) ───────
    try {
      const res = await headTailsResult(
        targetMid ? { mid: targetMid } : undefined,
      );
      const last10 = res?.data?.data?.last10 || res?.data?.last10;
      const single = res?.data?.data?.result || res?.data?.result;
      if (Array.isArray(last10) && last10.length > 0) {
        return single &&
          !last10.some((i) => String(i.mid) === String(single.mid))
          ? [single, ...last10]
          : last10;
      }
      if (single) return [single];
    } catch {
      // ignore
    }

    return null;
  }, []);

  // Initial load: set static coin face from latest completed history (never flip on page load)
  useEffect(() => {
    let isMounted = true;
    const initHistory = async () => {
      const rawList = await fetchApiResults();
      if (!isMounted || !Array.isArray(rawList) || rawList.length === 0) return;

      const formatted = dedupeAndFormatResults(rawList);
      if (formatted.length === 0) return;

      setHistory((prev) => (prev.length === 0 ? formatted : prev));

      if (!initialDoneRef.current) {
        initialDoneRef.current = true;
        const top = formatted[0];
        setLatest({
          mid: top.mid,
          result: top.result,
          winner: top.winner,
          isInitial: true,
        });
        coinRef.current?.setFace(top.result);
        if (top.mid) flippedRoundsRef.current.add(top.mid);
      }
    };

    if (!initialDoneRef.current) {
      initHistory();
    }

    return () => {
      isMounted = false;
    };
  }, [fetchApiResults]);

  // Use incoming socket results ONLY on initial load if history is empty (never overwrite active history)
  useEffect(() => {
    if (history.length > 0) return;
    const incomingList =
      (Array.isArray(diamondData?.resultsArr) &&
        diamondData.resultsArr.length > 0 &&
        (diamondData.resultsArr[0]?.roundId || diamondData.resultsArr[0]?.mid)
        ? diamondData.resultsArr
        : null) ||
      (Array.isArray(diamondData?.result) &&
        diamondData.result.length > 0 &&
        (diamondData.result[0]?.roundId || diamondData.result[0]?.mid)
        ? diamondData.result
        : null) ||
      (Array.isArray(result) && result.length > 0 ? result : null);

    if (incomingList) {
      const formatted = dedupeAndFormatResults(incomingList);
      if (formatted.length > 0) {
        setHistory(formatted);
        const top = formatted[0];
        setLatest({
          mid: top.mid,
          result: top.result,
          winner: top.winner,
          isInitial: true,
        });
        coinRef.current?.setFace(top.result);
        if (!initialDoneRef.current) {
          initialDoneRef.current = true;
          if (top.mid) flippedRoundsRef.current.add(top.mid);
        }
      }
    }
  }, [diamondData, result, history.length]);

  // Monitor round state, suspension, and new round transitions
  useEffect(() => {
    if (!currentRoundId) return;

    const hasSec =
      diamondData?.leftSec !== undefined ||
      diamondData?.left_sec !== undefined ||
      diamondData?.seconds !== undefined ||
      gameData?.leftSec !== undefined;

    const rawSec = hasSec
      ? Number(
        diamondData?.leftSec ??
        diamondData?.left_sec ??
        diamondData?.seconds ??
        gameData?.leftSec ??
        0,
      )
      : null;

    const autoTime = Number(diamondData?.autoTime ?? gameData?.autoTime ?? 0);
    const bettingSec =
      rawSec !== null
        ? getDisplaySec(rawSec, autoTime, diamondData?.seconds)
        : 20;

    const status = String(
      diamondData?.status || gameData?.status || "",
    ).toUpperCase();

    const roundStatus = String(
      diamondData?.roundStatus || gameData?.roundStatus || "",
    ).toUpperCase();

    if (
      (rawSec !== null && bettingSec <= 0) ||
      status === "SUSPEND" ||
      status === "SUSPENDED" ||
      roundStatus === "RESULT_DECLARED"
    ) {
      setLocked(true);
      // If user opened page mid-SUSPEND with winner already declared, mark as already handled so we don't spin on page load
      if (!activeRoundIdRef.current) {
        const earlyWin = resolveWinnerForRound(
          diamondData,
          currentRoundId,
          result,
        );
        if (earlyWin) {
          flippedRoundsRef.current.add(currentRoundId);
          coinRef.current?.setFace(earlyWin);
        }
      } else {
        lastSuspendedRoundRef.current = currentRoundId;
      }
      return;
    }

    if (
      currentRoundId !== activeRoundIdRef.current &&
      bettingSec > 0 &&
      status !== "SUSPEND" &&
      status !== "SUSPENDED" &&
      roundStatus !== "RESULT_DECLARED"
    ) {
      activeRoundIdRef.current = currentRoundId;
      setLocked(false);
    }
  }, [currentRoundId, diamondData, gameData, result]);

  const handleFlipComplete = useCallback((roundId, winnerFace) => {
    // Recent Result updates ONLY AFTER the coin has finished flipping and settled on the result face!
    setHistory((prev) => {
      const cleanPrev = Array.isArray(prev) ? prev : [];
      const filtered = cleanPrev.filter(
        (item) => String(item.roundId || item.mid) !== String(roundId)
      );
      return [
        {
          mid: roundId,
          roundId: roundId,
          result: winnerFace,
          winner: winnerFace,
        },
        ...filtered,
      ].slice(0, 10);
    });

    setLatest({
      mid: roundId,
      result: winnerFace,
      winner: winnerFace,
      isInitial: false,
    });
  }, []);

  // When betting timer reaches 0 (SUSPEND):
  // 1. Instantly trigger flip on 0 seconds!
  // 2. Fetch the result concurrently in background (<300ms)
  // 3. Set the target landing face so coin lands on exact winner
  const handleTimerEnd = useCallback(async () => {
    setLocked(true);
    const targetRoundId = currentRoundId || activeRoundIdRef.current;
    if (!targetRoundId) return;
    lastSuspendedRoundRef.current = targetRoundId;

    if (flippedRoundsRef.current.has(targetRoundId)) return;
    flippedRoundsRef.current.add(targetRoundId);

    // Check if winner is already available in live memory
    let earlyWinner = resolveWinnerForRound(
      diamondDataRef.current,
      targetRoundId,
      resultPropRef.current,
    );
    const initialFace = earlyWinner ? normalizeResult(earlyWinner) : null;

    // STEP 1: Flip coin IMMEDIATELY on 0 seconds!
    if (initialFace) {
      coinRef.current?.flipForResult(targetRoundId, initialFace);
    } else {
      coinRef.current?.startFlip(targetRoundId);
    }

    // STEP 2: Concurrently fetch winner in background if not known yet
    let winner = initialFace;
    if (!winner) {
      for (let attempt = 0; attempt < 25; attempt++) {
        winner = resolveWinnerForRound(
          diamondDataRef.current,
          targetRoundId,
          resultPropRef.current,
        );
        if (winner) break;

        const list = await fetchApiResults(targetRoundId);
        if (Array.isArray(list) && list.length > 0) {
          const formatted = dedupeAndFormatResults(list);
          const match = formatted.find(
            (item) => String(item.roundId || item.mid) === targetRoundId,
          );
          if (match?.result) {
            winner = match.result;
            break;
          }
        }

        await new Promise((r) => setTimeout(r, 100));
      }
    }

    const finalFace = normalizeResult(winner) || "HEAD";

    // STEP 3: Confirm target landing face on coin
    coinRef.current?.setLanding(targetRoundId, finalFace);
  }, [currentRoundId, fetchApiResults]);

  const isSuspended = useMemo(() => {
    if (locked) return true;

    const hasSec =
      diamondData?.leftSec !== undefined ||
      diamondData?.left_sec !== undefined ||
      diamondData?.seconds !== undefined ||
      gameData?.leftSec !== undefined;

    const rawSec = hasSec
      ? Number(
        diamondData?.leftSec ??
        diamondData?.left_sec ??
        diamondData?.seconds ??
        gameData?.leftSec ??
        0,
      )
      : null;

    const autoTime = Number(diamondData?.autoTime ?? gameData?.autoTime ?? 0);
    const bettingSec =
      rawSec !== null
        ? getDisplaySec(rawSec, autoTime, diamondData?.seconds)
        : 20;

    const status = String(
      diamondData?.status || gameData?.status || "",
    ).toUpperCase();

    const roundStatus = String(
      diamondData?.roundStatus || gameData?.roundStatus || "",
    ).toUpperCase();

    return (
      (rawSec !== null && bettingSec <= 0) ||
      status === "SUSPEND" ||
      status === "SUSPENDED" ||
      status === "CLOSED" ||
      roundStatus === "RESULT_DECLARED" ||
      (status && status !== "ONLINE" && status !== "ACTIVE")
    );
  }, [locked, diamondData, gameData]);

  return (
    <div className="bg-black text-white w-full min-h-[calc(100vh-106px)]">
      <div className="w-full bg-black overflow-hidden relative">
        <div className="relative bg-black flex flex-col justify-between">
          <Timer
            data={diamondData}
            isSuspended={isSuspended}
            onEnd={handleTimerEnd}
          />
          <p className="text-white text-[11px] md:text-[12px] font-bold p-[3px] pb-0 md:pb-[3px] m-0 z-[2]">
            RID: {currentRoundId}
          </p>
          <CoinFlip
            activeResult={currentWinner}
            newResult={latest}
            ref={coinRef}
            onFlipComplete={handleFlipComplete}
          />
          <BetPanel
            locked={isSuspended}
            eventId={gameId || "88.0021"}
            data={gameData}
          />
        </div>

        <Result history={history} />
      </div>
    </div>
  );
}

export default CT8877;
