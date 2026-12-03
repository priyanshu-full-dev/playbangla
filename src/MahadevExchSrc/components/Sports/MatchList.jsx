import { useState, useEffect, useRef, Fragment } from "react";
import { useNavigate, useLocation, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  setMarketName,
  setMarketOddsData,
  setRunningData,
} from "../../../redux/slices/fullmarketSlice";
import MatchSkeleton from "../Skeleton/MatchSkeleton";
import { Premiumcricket } from "../../../utils/helper/commonSelectors";
import { BsFillPinFill } from "react-icons/bs";
import { MdOutlineAlarmOn } from "react-icons/md";
import LiveIocn from "../../../../public/SportsIcon/LiveIocn";
import { prefetchAuraOddsData } from "../../../socketClient";
import {
  getOrderedMatchOddsRunners,
  getSafeOddsPrice,
  normalizeAuraOddsPayload,
} from "../../../utils/auraAdapter";
import "../../pages/FullMarket/aura-suspended.css";

const OddsBox = ({ value, type, hasChanged }) => (
  <div
    className={`h-[30px] flex items-center justify-center rounded-[8px] text-[14px] font-bold
    ${type === "back" ? "bg-[#8ec5fe]" : "bg-[#ffa0d0]"}
    ${hasChanged ? "animate-pulse" : ""}
    `}
  >
    {value || "-"}
  </div>
);

export default function MatchList({ matches }) {
  const location = useLocation();
  const pathname = location.pathname;
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const premiumCricket = useSelector(Premiumcricket());
  const oddsCache = useSelector((state) => state?.auraMatches?.oddsCache || {});

  const { type } = useParams();

  const [pinnedMatches, setPinnedMatches] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [prevOdds, setPrevOdds] = useState({});
  const prevOddsRef = useRef({});

  useEffect(() => {
    try {
      const stored = localStorage.getItem("pinnedMatches");
      const parsed = stored ? JSON.parse(stored) : [];
      setPinnedMatches(parsed);
    } catch (err) {
      console.error("Failed to load pinned matches:", err);
    }
  }, []);

  const handlePin = (marketId, eventId, bmOdds, event) => {
    event?.stopPropagation();

    let updatedMatches = JSON.parse(
      localStorage.getItem("pinnedMatches") || "[]",
    );

    const matchIndex = updatedMatches.findIndex((m) => m.id === eventId);

    if (matchIndex !== -1) {
      updatedMatches = updatedMatches.filter((m) => m.id !== eventId);
    } else {
      updatedMatches.push({
        id: eventId,
        matchOdds: true,
        bookmaker: !!bmOdds,
        marketId,
        bmOdds,
        eventId,
      });
    }

    setPinnedMatches(updatedMatches);
    localStorage.setItem("pinnedMatches", JSON.stringify(updatedMatches));
  };

  useEffect(() => {
    if (!matches?.data) {
      setIsLoading(true);
      return;
    }

    setIsLoading(false);

    const newOdds = {};
    matches.data?.forEach((match) => {
      const eventKey = String(match?.exEventId || match?.eventId || "");
      const cachedRaw = eventKey ? oddsCache?.[eventKey] : null;
      const cachedNormalized = cachedRaw
        ? normalizeAuraOddsPayload(cachedRaw, eventKey)
        : null;
      const filteredOdds =
        cachedNormalized?.matchOdds?.find(
          (odds) => odds?.marketId === match?.marketId,
        ) ||
        cachedNormalized?.matchOdds?.[0] ||
        match?.matchOdds?.find((odds) => odds?.marketId === match?.marketId) ||
        match?.matchOdds?.[0];

      const orderedRunners = getOrderedMatchOddsRunners(
        filteredOdds?.runners,
        match?.eventName,
      );

      if (orderedRunners.some(Boolean)) {
        newOdds[match.eventId] = {
          back: orderedRunners.map((r) => getSafeOddsPrice(r, "back")),
          lay: orderedRunners.map((r) => getSafeOddsPrice(r, "lay")),
        };
      }
    });

    prevOddsRef.current = prevOdds;
    setPrevOdds(newOdds);
  }, [matches, oddsCache]);

  const filteredMatches = matches?.data
    ?.filter((match) => {
      const isInPlay = match?.matchOdds?.some((odds) => odds?.inplay);

      const matchDate = new Date(match?.openDate);
      const today = new Date();

      const isToday = matchDate.toDateString() === today.toDateString();

      const tomorrow = new Date();
      tomorrow.setDate(today.getDate() + 1);

      const isTomorrow = matchDate.toDateString() === tomorrow.toDateString();

      if (type === "inplay") {
        return isInPlay;
      }

      if (type === "today") {
        return isToday;
      }

      if (type === "tomorrow") {
        return isTomorrow;
      }

      return true;
    })
    ?.sort((a, b) => {
      const aInPlay = a?.matchOdds?.some((odds) => odds?.inplay);
      const bInPlay = b?.matchOdds?.some((odds) => odds?.inplay);
      return bInPlay - aInPlay;
    });

  if (isLoading) return <MatchSkeleton />;

  if (!filteredMatches?.length)
    return <div className="text-center p-3">No live matches currently.</div>;

  return (
    <div className="w-[97%] mx-auto rounded-xl overflow-hidden">
      {filteredMatches.map((e) => {
        const eventKey = String(e?.exEventId || e?.eventId || "");
        const cachedRaw = eventKey ? oddsCache?.[eventKey] : null;
        const cachedNormalized = cachedRaw
          ? normalizeAuraOddsPayload(cachedRaw, eventKey)
          : null;
        const cachedMatchOdds =
          cachedNormalized?.matchOdds?.find(
            (odds) => odds?.marketId === e?.marketId,
          ) || cachedNormalized?.matchOdds?.[0];

        const baseOdds =
          e?.matchOdds?.find((odds) => odds?.marketId === e?.marketId) ||
          e?.matchOdds?.[0];

        const cachedHasPrice = cachedMatchOdds?.runners?.some(
          (r) => getSafeOddsPrice(r, "back") || getSafeOddsPrice(r, "lay"),
        );
        const filteredOdds = cachedHasPrice ? cachedMatchOdds : baseOdds;

        if (e?.marketName !== "Match Odds") return null;

        const orderedRunners = getOrderedMatchOddsRunners(
          filteredOdds?.runners,
          e?.eventName,
        );
        const hasAnyOdds = orderedRunners.some(
          (r) => getSafeOddsPrice(r, "back") || getSafeOddsPrice(r, "lay"),
        );
        const marketStatus = String(
          filteredOdds?.status || e?.status || "",
        ).toUpperCase();
        const isSuspendedOverlay =
          !hasAnyOdds &&
          (marketStatus === "SUSPENDED" ||
            marketStatus === "CLOSED" ||
            marketStatus === "INACTIVE");

        const isPinned = pinnedMatches.some(
          (m) => m.id === e?.eventId && (m.matchOdds || m.bookmaker),
        );

        return (
          <div
            key={e?.exEventId || e?.eventId}
            className="bg-white p-3  cursor-pointer border-b border-[#00000033]"
            onMouseEnter={() =>
              prefetchAuraOddsData({
                sportId: e?.sportId,
                exEventId: e?.exEventId || e?.eventId,
              })
            }
            onClick={() => {
              const targetEventId = e?.exEventId || e?.eventId;
              prefetchAuraOddsData({
                sportId: e?.sportId,
                exEventId: targetEventId,
              });
              dispatch(setRunningData(e?.matchRunners));
              dispatch(setMarketName(e?.markets));

              dispatch(
                setMarketOddsData({
                  data: { data: e?.matchOdds },
                  sport: e?.sportName,
                }),
              );

              navigate(
                `/full-market?eventType=${e?.sportId}&eventId=${targetEventId}&marketId=${e?.marketId}&joinedMarketIds=${e?.joinedMarketIds || targetEventId}&competitionId=${e?.competitionId || e?.legueId}&bm=${e?.bm ?? Boolean(e?.isBookmakers)}&fancy=${e?.fancy ?? Boolean(e?.isFancy)}&pc=${e?.pc ?? Boolean(e?.isSportsbook)}&eventName=${encodeURIComponent(
                  e?.eventName,
                )}&openDate=${e?.openDate || e?.eventTime}&tv=${e?.tv}`,
              );
            }}
          >
            {/* Match Title */}
            <div className="flex justify-between items-start mb-2">
              <div className="font-extrabold text-[14px] leading-[18px] text-[#212529] mb-1">
                {e?.eventName}
              </div>

              <div className="flex items-center gap-1">
                {e?.pc && premiumCricket && (
                  <img
                    src="/SportsIcon/premiummarkets.svg"
                    alt="bm"
                    className="w-[16px]"
                  />
                )}

                {e?.bm && (
                  <img
                    src="/SportsIcon/bookmakerSymbol.svg"
                    alt="bm"
                    className="w-[25px]"
                  />
                )}
                {/* 
                {e?.fancy && (
                  <img src="/Icon/fancy.svg" alt="fancy" className="h-[14px]" />
                )} */}

                {e?.matchOdds?.some((odds) => odds?.inplay) && <LiveIocn />}
                {/* 
                <div
                  className={`h-[22px] w-[22px]   rounded flex items-center justify-center cursor-pointer ${
                    isPinned ? "bg-[#095771]" : ""
                  }`}
                  onClick={(event) =>
                    handlePin(e.marketId, e.eventId, e.bmOdds, event)
                  }
                >
                  <BsFillPinFill
                    size={12}
                    color={isPinned ? "#fff" : "#095771"}
                  />
                </div> */}
              </div>
            </div>

            {/* Odds (1 / X / 2) */}
            <div
              className={`grid grid-cols-6 gap-1 ${
                isSuspendedOverlay ? "sport-aura-suspended" : ""
              }`}
              data-label={isSuspendedOverlay ? marketStatus : ""}
            >
              {orderedRunners.map((runner, index) => {
                const backPrice = getSafeOddsPrice(runner, "back");
                const layPrice = getSafeOddsPrice(runner, "lay");

                const prevBack = prevOddsRef.current[e?.eventId]?.back?.[index];
                const prevLay = prevOddsRef.current[e?.eventId]?.lay?.[index];

                const backChanged =
                  backPrice !== prevBack && prevBack !== undefined;

                const layChanged =
                  layPrice !== prevLay && prevLay !== undefined;

                return (
                  <Fragment key={runner?.selectionId || index}>
                    <OddsBox
                      value={backPrice}
                      type="back"
                      hasChanged={backChanged}
                    />
                    <OddsBox
                      value={layPrice}
                      type="lay"
                      hasChanged={layChanged}
                    />
                  </Fragment>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
