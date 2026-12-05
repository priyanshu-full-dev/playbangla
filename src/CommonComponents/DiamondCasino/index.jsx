import { useEffect, useCallback, useState, useRef, lazy, Suspense } from "react";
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

let popularPrefetchStarted = false;

export const prefetchPopularResults = async () => {
  if (popularPrefetchStarted) return;
  popularPrefetchStarted = true;
  await Promise.allSettled(
    POPULAR_CASINO_IDS.filter((id) => !recentResultsCache.has(id)).map(async (id) => {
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
      } catch {
        // ignore background prefetch errors
      }
    })
  );
};

const lazyTable = (importer) => {
  const Comp = lazy(importer);
  Comp.preload = importer;
  return Comp;
};

const casinoComponents = {
  "99.0010": lazyTable(() => import("./CasinoFullMarket/CT3030")),
  "99.0030": lazyTable(() => import("./CasinoFullMarket/CT3058")),
  "99.0013": lazyTable(() => import("./CasinoFullMarket/CT3031")),
  "99.0019": lazyTable(() => import("./CasinoFullMarket/CT3032")),
  "99.0041": lazyTable(() => import("./CasinoFullMarket/CT990041")),
  "99.0022": lazyTable(() => import("./CasinoFullMarket/CT990022")),
  "99.0005": lazyTable(() => import("./CasinoFullMarket/CT990005")),
  "99.0007": lazyTable(() => import("./CasinoFullMarket/CT3044")),
  "99.0025": lazyTable(() => import("./CasinoFullMarket/CT990025")),
  "99.0001": lazyTable(() => import("./CasinoFullMarket/CT3055")),
  "99.0014": lazyTable(() => import("./CasinoFullMarket/CT3081")),
  "88.0021": lazyTable(() => import("./CasinoFullMarket/CT8877")),
  "8877": lazyTable(() => import("./CasinoFullMarket/CT8877")),
  "99.0021": lazyTable(() => import("./CasinoFullMarket/CT990021")),
  "99.0018": lazyTable(() => import("./CasinoFullMarket/CT3034")),
  "99.0016": lazyTable(() => import("./CasinoFullMarket/CT990016")),
  "99.0027": lazyTable(() => import("./CasinoFullMarket/CT990027")),
  "99.0040": lazyTable(() => import("./CasinoFullMarket/CT990040")),
  "99.0046": lazyTable(() => import("./CasinoFullMarket/CT990046")),
  "88.0019": lazyTable(() => import("./CasinoFullMarket/CT09001")),
  "88.0020": lazyTable(() => import("./CasinoFullMarket/CT09002")),
  "3033": lazyTable(() => import("./CasinoFullMarket/CT3033")),
  "3035": lazyTable(() => import("./CasinoFullMarket/CT3035")),
  "3037": lazyTable(() => import("./CasinoFullMarket/CT3037")),
  "3038": lazyTable(() => import("./CasinoFullMarket/CT3038")),
  "3039": lazyTable(() => import("./CasinoFullMarket/CT3039")),
  "3040": lazyTable(() => import("./CasinoFullMarket/CT3040")),
  "3042": lazyTable(() => import("./CasinoFullMarket/CT3042")),
  "3043": lazyTable(() => import("./CasinoFullMarket/CT3043")),
  "3059": lazyTable(() => import("./CasinoFullMarket/CT3059")),
  "1": lazyTable(() => import("./CasinoFullMarket/CT1")),
};

export const preloadCasinoComponentById = (gameId) => {
  const comp = casinoComponents[String(gameId || "")];
  if (comp?.preload) {
    comp.preload().catch(() => {});
  }
};

export const prefetchCasinoComponent = (gameId) => {
  if (gameId) {
    preloadCasinoComponentById(gameId);
  }
  prefetchPopularResults();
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
  const [result, setResult] = useState(() => recentResultsCache.get(gameId) || null);
  const [, setResultLoaded] = useState(() => Boolean(recentResultsCache.get(gameId)?.length));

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

  const [universalLoading, setUniversalLoading] = useState(() => {
    if (!gameId) return false;
    const cached = getCasinoOddsCache(gameId);
    return !(cached && (cached?.roundId || cached?.marketArr));
  });

  // Preload card back images once so card reveals never flash broken
  useEffect(() => {
    if (typeof Image === "undefined") return;
    const backPng = new Image();
    backPng.src = "/card/0.png";
    const backWebp = new Image();
    backWebp.src = "/cards/0.webp";
  }, []);

  // Force-fetch streaming and odds data from backend on table click / switch
  useEffect(() => {
    if (!gameId) {
      setUniversalLoading(false);
      setResult(null);
      setResultLoaded(false);
      return;
    }

    // Strictly reset scroll to top immediately so cards open at top without getting hidden
    window.scrollTo(0, 0);
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;

    // Warm-start data from memory cache if available for instant rendering
    const cachedOdds = getCasinoOddsCache(gameId);
    if (cachedOdds && (cachedOdds?.roundId || cachedOdds?.marketArr)) {
      dispatch(setDiamondCasinoOddsData({ data: cachedOdds }));
      setUniversalLoading(false);
    } else {
      setUniversalLoading(true);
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

    // Secondary force-fetch retry at 450ms if data is still pending
    const retryTimer = setTimeout(() => {
      if (socket && socket.connected) {
        socket.emit("subscribeToDiamondCasinoOdds", {
          eventId: gameId,
          eventType: "casino",
          gmid: gameId,
          force: true,
        });
      }
    }, 450);

    // Quick fallback dismiss so loader never blocks rendering
    const maxTimer = setTimeout(() => {
      setUniversalLoading(false);
    }, 550);

    return () => {
      clearTimeout(retryTimer);
      clearTimeout(maxTimer);
    };
  }, [gameId, dispatch]);

  // Immediate dismissal of loader as soon as backend data arrives
  useEffect(() => {
    if (!gameId || !universalLoading) return;
    if (hasValidData) {
      setUniversalLoading(false);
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
  const fetchedRoundRef = useRef("");

  // Background API data fetch
  const fetchData = useCallback(async (force = false) => {
    if (!gameId || isFetchingRef.current) return;
    const roundKey = `${gameId}:${odds?.roundId || ""}`;
    if (!force && fetchedRoundRef.current === roundKey) return;
    isFetchingRef.current = true;
    fetchedRoundRef.current = roundKey;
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
  }, [gameId, odds?.roundId]);

  useEffect(() => {
    if (!gameId) return;
    fetchData(false);
  }, [gameId, odds?.roundId, fetchData]);

  // Re-fetch latest result from API when round suspends / timer ends
  useEffect(() => {
    if (!gameId) return;
    const sec = Number(odds?.leftSec ?? odds?.seconds ?? -1);
    const status = String(odds?.status || "").toUpperCase();
    if (status === "SUSPEND" || status === "SUSPENDED" || (sec >= 0 && sec <= 25)) {
      const timer = setTimeout(() => {
        fetchData(true);
      }, 1200);
      return () => clearTimeout(timer);
    }
  }, [gameId, odds?.leftSec, odds?.status, fetchData]);

  const isDarkTable =
    gameId === "88.0019" ||
    gameId === "88.0020" ||
    gameId === "88.0021" ||
    gameId === "8877";

  return (
    <div
      className={`w-full min-h-[calc(100vh-42px)] pb-[74px] overflow-x-hidden ${
        isDarkTable ? "bg-black" : "bg-[#ededed]"
      }`}
    >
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
            <div className="h-[42px]" />
          </div>
        )}

      <div className="max-w-[1200px] mx-auto w-full">
        {!gameId ? (
          <div className="text-gray-400 text-center p-6">Select a Casino Game</div>
        ) : CasinoComponent && !error ? (
          <CasinoIframeContext.Provider
            value={{
              iframeUrl: getCasinoIframeUrl(gameId),
              gameId,
              getIframeUrl: getCasinoIframeUrl,
            }}
          >
            <Suspense
              fallback={
                <div className="w-full min-h-[300px] flex items-center justify-center">
                  <div className="w-8 h-8 border-2 border-[#0e7c47] border-t-transparent rounded-full animate-spin" />
                </div>
              }
            >
              <CasinoComponent
                gameId={gameId}
                data={odds}
                socketDis={socketDis}
                result={result}
                iframeUrl={getCasinoIframeUrl(gameId)}
              />
            </Suspense>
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
      </div>

      {(siteLayout?.layout === "skyexchange" ||
        siteLayout?.layout === "gugoexchnage") && (
          <div className="w-full fixed bottom-0 z-50">
            <Sidebar />
          </div>
        )}
    </div>
  );
};

export default DiamondCasino;
