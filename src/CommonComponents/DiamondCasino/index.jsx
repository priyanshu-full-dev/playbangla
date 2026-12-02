import { useEffect, useCallback, useState, createContext, useRef } from "react";
import { useParams } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { resetDiamondCasinoOdds, setDiamondCasinoOddsData } from "../../redux/slices/diamondCasinoOddsSlice";
import { toast } from "react-toastify";
import axios from "axios";
import { subscribeToDiamondCasinoOddsData, socket, getCasinoOddsCache } from "../../socketClient";
import CasinoHeader from "../CasinoHeader";
import {
  selectSite,
  selectSiteHeaderColor,
} from "../../utils/helper/commonSelectors";
import { getDresult } from "../../api";
import Sidebar from "../CasinoBottomNav";

import {
  CasinoIframeContext,
  getCasinoIframeUrl,
} from "./CasinoIframeContext";
import UniversalCasinoIframe from "./UniversalCasinoIframe";

import CT3030 from "./CasinoFullMarket/CT3030";
import CT3058 from "./CasinoFullMarket/CT3058";
import CT3031 from "./CasinoFullMarket/CT3031";
import CT3032 from "./CasinoFullMarket/CT3032";
import CT990041 from "./CasinoFullMarket/CT990041";
import CT990022 from "./CasinoFullMarket/CT990022";
import CT990005 from "./CasinoFullMarket/CT990005";
import CT3044 from "./CasinoFullMarket/CT3044";
import CT990025 from "./CasinoFullMarket/CT990025";
import CT3055 from "./CasinoFullMarket/CT3055";
import CT3081 from "./CasinoFullMarket/CT3081";
import CT8877 from "./CasinoFullMarket/CT8877";
import CT990021 from "./CasinoFullMarket/CT990021";
import CT3034 from "./CasinoFullMarket/CT3034";
import CT990016 from "./CasinoFullMarket/CT990016";
import CT990046 from "./CasinoFullMarket/CT990046";
import CT09001 from "./CasinoFullMarket/CT09001";
import CT09002 from "./CasinoFullMarket/CT09002";
import CT3033 from "./CasinoFullMarket/CT3033";
import CT3035 from "./CasinoFullMarket/CT3035";
import CT3037 from "./CasinoFullMarket/CT3037";
import CT3038 from "./CasinoFullMarket/CT3038";
import CT3039 from "./CasinoFullMarket/CT3039";
import CT3040 from "./CasinoFullMarket/CT3040";
import CT3042 from "./CasinoFullMarket/CT3042";
import CT3043 from "./CasinoFullMarket/CT3043";
import CT3059 from "./CasinoFullMarket/CT3059";
import CT990027 from "./CasinoFullMarket/CT990027";
import CT990040 from "./CasinoFullMarket/CT990040";
import CT1 from "./CasinoFullMarket/CT1";

export { CasinoIframeContext, getCasinoIframeUrl, UniversalCasinoIframe };

export const recentResultsCache = new Map();

const POPULAR_CASINO_IDS = [
  "99.0030",
  "99.0010",
  "99.0013",
  "99.0019",
  "99.0041",
  "99.0022",
  "99.0005",
  "99.0007",
  "99.0025",
  "99.0001",
  "99.0014",
  "99.0021",
  "99.0018",
  "99.0016",
  "99.0027",
  "99.0040",
  "99.0046",
  "88.0019",
  "88.0020",
  "88.0021",
];

export const prefetchPopularResults = async () => {
  for (const id of POPULAR_CASINO_IDS) {
    if (!recentResultsCache.has(id)) {
      try {
        const res = await axios.get(
          `https://stream.chimneysolutions.info/api/casino/results/${encodeURIComponent(id)}`,
          { timeout: 3000 }
        );
        if (
          res?.data?.success &&
          Array.isArray(res.data.data) &&
          res.data.data.length > 0
        ) {
          recentResultsCache.set(id, res.data.data);
        }
      } catch (e) {
        // ignore background prefetch errors
      }
    }
  }
};

export const prefetchCasinoComponent = () => {
  prefetchPopularResults();
};

const casinoComponents = {
  "99.0010": CT3030,
  "99.0030": CT3058,
  "99.0013": CT3031,
  "99.0019": CT3032,
  "99.0041": CT990041,
  "99.0022": CT990022,
  "99.0005": CT990005,
  "99.0007": CT3044,
  "99.0025": CT990025,
  "99.0001": CT3055,
  "99.0014": CT3081,
  "88.0021": CT8877,
  "8877": CT8877,
  "99.0021": CT990021,
  "99.0018": CT3034,
  "99.0016": CT990016,
  "99.0027": CT990027,
  "99.0040": CT990040,
  "99.0046": CT990046,
  "88.0019": CT09001,
  "88.0020": CT09002,
  "3033": CT3033,
  "3035": CT3035,
  "3037": CT3037,
  "3038": CT3038,
  "3039": CT3039,
  "3040": CT3040,
  "3042": CT3042,
  "3043": CT3043,
  "3059": CT3059,
  "1": CT1,
};

const DiamondCasino = () => {
  const { gameId } = useParams();
  const { odds, loading, error } = useSelector(
    (state) => state.diamondCasinoOdds,
  );

  const siteLayout = useSelector(selectSite());
  const headerColor = useSelector(selectSiteHeaderColor());

  const CasinoComponent = casinoComponents[gameId];
  const dispatch = useDispatch();
  const [socketDis, setsocketDis] = useState(false);
  const [result, setResult] = useState(null);
  const [resultLoaded, setResultLoaded] = useState(false);
  const [minTimerDone, setMinTimerDone] = useState(false);

  const hasValidData = Boolean(
    odds?.roundId &&
    ((Array.isArray(odds?.marketArr) &&
      odds.marketArr.length > 0 &&
      (odds.marketArr[0]?.runners?.length > 0 || odds.marketArr[0]?.runnersName)) ||
      odds?.data?.t1 ||
      odds?.data?.t2 ||
      odds?.t1 ||
      odds?.t2 ||
      odds?.cardsArr)
  );

  const [universalLoading, setUniversalLoading] = useState(Boolean(gameId));
  const startTimeRef = useRef(Date.now());

  // Force-fetch streaming and odds data from backend on table click / switch
  useEffect(() => {
    if (!gameId) {
      setUniversalLoading(false);
      setResult(null);
      setResultLoaded(false);
      return;
    }

    startTimeRef.current = Date.now();
    setUniversalLoading(true);

    // Strictly reset scroll to top immediately so cards open at top without getting hidden
    window.scrollTo(0, 0);
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    const scrollContainers = document.querySelectorAll(
      '[style*="overflow-y: auto"], [style*="overflowY: auto"]'
    );
    scrollContainers.forEach((el) => {
      el.scrollTop = 0;
    });

    // Warm-start data from memory cache if available for instant background readiness
    const cachedOdds = getCasinoOddsCache(gameId);
    if (cachedOdds && (cachedOdds?.roundId || cachedOdds?.marketArr)) {
      dispatch(setDiamondCasinoOddsData({ data: cachedOdds }));
    } else {
      dispatch(resetDiamondCasinoOdds());
    }

    const cached = recentResultsCache.get(gameId);
    if (cached && cached.length > 0) {
      setResult(cached);
      setResultLoaded(true);
    } else {
      setResult(null);
      setResultLoaded(false);
    }

    // Force immediate socket packet push from backend on click
    if (socket && socket.connected) {
      socket.emit("subscribeToDiamondCasinoOdds", {
        eventId: gameId,
        eventType: "casino",
        gmid: gameId,
        force: true,
      });
    }

    // Secondary force-fetch retry at 800ms if data is still pending
    const retryTimer = setTimeout(() => {
      if (socket && socket.connected) {
        socket.emit("subscribeToDiamondCasinoOdds", {
          eventId: gameId,
          eventType: "casino",
          gmid: gameId,
          force: true,
        });
      }
    }, 800);

    // Hard fallback dismiss at 1500ms so loader never hangs
    const maxTimer = setTimeout(() => {
      setUniversalLoading(false);
      window.scrollTo(0, 0);
      scrollContainers.forEach((el) => {
        el.scrollTop = 0;
      });
    }, 1500);

    return () => {
      clearTimeout(retryTimer);
      clearTimeout(maxTimer);
    };
  }, [gameId, dispatch]);

  // Early dismissal of loader as soon as backend data is ready (smooth transition)
  useEffect(() => {
    if (!gameId || !universalLoading) return;
    if (hasValidData) {
      const elapsed = Date.now() - (startTimeRef.current || 0);
      const remaining = Math.max(0, 450 - elapsed);
      const timer = setTimeout(() => {
        setUniversalLoading(false);
      }, remaining);
      return () => clearTimeout(timer);
    }
  }, [gameId, hasValidData, universalLoading]);

  const disconnectTimerRef = useRef(null);

  // Background socket streaming subscription & resilient connection management
  useEffect(() => {
    if (!gameId) return;

    const unsubscribe = subscribeToDiamondCasinoOddsData({
      eventId: gameId,
      eventType: "casino",
      gmid: gameId,
    });

    const onConnect = () => {
      if (disconnectTimerRef.current) {
        clearTimeout(disconnectTimerRef.current);
        disconnectTimerRef.current = null;
      }
      setsocketDis(false);
      toast.dismiss("casino-network-error");
    };

    const onDisconnect = () => {
      // Do NOT show error toast immediately on transient transport reconnects or table switches.
      // Only set socketDis and alert if connection is genuinely broken for > 6 seconds.
      if (disconnectTimerRef.current) clearTimeout(disconnectTimerRef.current);
      disconnectTimerRef.current = setTimeout(() => {
        if (!socket.connected) {
          setsocketDis(true);
          toast.error("Network connection unstable, reconnecting...", {
            toastId: "casino-network-error",
            position: "top-center",
            autoClose: 3000,
          });
        }
      }, 6000);
    };

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);

    return () => {
      if (disconnectTimerRef.current) {
        clearTimeout(disconnectTimerRef.current);
        disconnectTimerRef.current = null;
      }
      if (typeof unsubscribe === "function") unsubscribe();
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      toast.dismiss("casino-network-error");
    };
  }, [gameId]);

  const isFetchingRef = useRef(false);

  // Background API data fetch
  const fetchData = useCallback(async () => {
    if (!gameId || isFetchingRef.current) return;
    isFetchingRef.current = true;
    try {
      const res = await getDresult(gameId, "teen20", gameId);
      const rawResults = Array.isArray(res?.data?.data)
        ? res.data.data
        : Array.isArray(res?.data)
          ? res.data
          : Array.isArray(res?.results)
            ? res.results
            : null;

      if (rawResults && rawResults.length > 0) {
        setResult(rawResults);
        recentResultsCache.set(gameId, rawResults);
      }
    } catch (err) {
      console.error("Error fetching casino data:", err);
    } finally {
      setResultLoaded(true);
      isFetchingRef.current = false;
    }
  }, [gameId]);

  useEffect(() => {
    if (!gameId) return;
    fetchData();
  }, [gameId, fetchData]);

  useEffect(() => {
    if (!gameId || !odds?.roundId) return;

    fetchData();
  }, [gameId, odds?.roundId, fetchData]);

  // Re-fetch latest result from API when round suspends / timer ends
  useEffect(() => {
    if (!gameId) return;
    const sec = Number(odds?.leftSec ?? odds?.seconds ?? -1);
    const status = String(odds?.status || "").toUpperCase();
    if (status === "SUSPEND" || status === "SUSPENDED" || (sec >= 0 && sec <= 25)) {
      const timer = setTimeout(() => {
        fetchData();
      }, 1200);
      return () => clearTimeout(timer);
    }
  }, [gameId, odds?.leftSec, odds?.status, fetchData]);

  return (
    <>
      {universalLoading && (
        <div className="fixed inset-0 z-[999999] flex flex-col items-center justify-center bg-black w-screen h-screen pointer-events-none select-none">
          <img
            src="/casino/universe.gif"
            alt="universe"
            className="h-[400px] w-[400px] object-contain pointer-events-none"
            loading="eager"
            style={{ willChange: "transform" }}
          />
        </div>
      )}
      {(siteLayout?.layout === "skyexchange" ||
        siteLayout?.layout === "gugoexchnage") && (
          <div className="w-full">
            <CasinoHeader headerColor={headerColor} />
            <div className="h-[56px]" />
          </div>
        )}



      {!gameId ? (
        <div className="text-white text-center p-6">Select a Casino Game</div>
      ) : CasinoComponent && !error ? (
        <CasinoIframeContext.Provider
          value={{
            iframeUrl: getCasinoIframeUrl(gameId),
            gameId,
            getIframeUrl: getCasinoIframeUrl,
          }}
        >
          <CasinoComponent
            gameId={gameId}
            data={odds}
            socketDis={socketDis}
            result={result}
            iframeUrl={getCasinoIframeUrl(gameId)}
          />
        </CasinoIframeContext.Provider>
      ) : (
        !loading &&
        !error && (
          <div className="text-center mt-4">
            <p className="text-red-500">
              This Casino Table is under maintenance.
            </p>
          </div>
        )
      )}

      {(siteLayout?.layout === "skyexchange" ||
        siteLayout?.layout === "gugoexchnage") && (
          <div className="w-full fixed bottom-0 z-50">
            <Sidebar />
          </div>
        )}
    </>
  );
};

export default DiamondCasino;
