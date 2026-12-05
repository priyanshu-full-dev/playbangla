// =============================================
// CTSfullMarket.jsx  (main page component)
// =============================================
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";

import MatchDetailsBanner from "./MatchDetailsBanner";
import MatchCategory from "./MatchCategory"; // ← assuming you have this (not shown)
import MarketOdds from "./MarketOdds";
import BookMakerOdds from "./BookmakerOdds";
import FancyOdds from "./FancyOdds";

import {
  subscribeToAuraOddsData,
  subscribeToAuraStateData,
} from "../../../../socketClient";
import { fetchMatchLockDetails } from "../../../../utils/helper/fetchMatcOdds";

import "../../FullMarket/aura-suspended.css";
import { handleCancelPlaceBet } from "../../../../redux/slices/placeBetSlice";
import AnnouncementBar from "../../../components/Sports/AnnouncementBar";
import BallByBall from "../BallbyBall/BallByBall";

const sportsMapping = {
  4: "Cricket",
  1: "Soccer",
  2: "Tennis",
  7522: "Basketball",
  1002: "Basketball",
};

function CTSfullMarket() {
  const dispatch = useDispatch();
  const [searchParams] = useSearchParams();

  // Query params
  const eventName = searchParams.get("eventName");
  const sportId = searchParams.get("eventType");
  const eventId = searchParams.get("eventId");
  const competitionId = searchParams.get("competitionId");
  const joinedMarketIds = searchParams.get("joinedMarketIds");
  const openDate = searchParams.get("openDate");
  const bm = searchParams.get("bm");
  const f = searchParams.get("fancy");
  const s = searchParams.get("pc"); // probably "specials" or "player construct"

  const markets = useSelector((state) => state?.marketOdds?.marketName || []);
  const [activeMarketCategory, setActiveMarketCategory] = useState("All");

  const lowerActiveCategory = useMemo(
    () => activeMarketCategory?.toLowerCase(),
    [activeMarketCategory],
  );

  const isBallByBallEvent =
    String(eventId || "") === "3544687543453" ||
    /ball\s*by\s*ball/i.test(eventName || "");

  const sport = useMemo(() => sportsMapping[sportId] || "", [sportId]);
  const timeoutRefs = useRef(new Map());

  const bookmakerList = useSelector(
    (state) => state?.bookmakerOdds?.bookMakerData?.[eventId]?.data,
  );
  const fancyList = useSelector(
    (state) => state?.fancyOdds?.fancyData?.[eventId]?.data,
  );
  const auraOddsSnapshot = useSelector(
    (state) => state?.auraMatches?.oddsCache?.[String(eventId)],
  );

  const hasBookmaker =
    bm === "true" ||
    (Array.isArray(bookmakerList) && bookmakerList.length > 0) ||
    (Array.isArray(auraOddsSnapshot?.bookmakers) &&
      auraOddsSnapshot.bookmakers.length > 0);
  const hasFancy =
    f === "true" ||
    (Array.isArray(fancyList) && fancyList.length > 0) ||
    (Array.isArray(auraOddsSnapshot?.fancy) &&
      auraOddsSnapshot.fancy.length > 0);
  const hasSportsbook =
    s === "true" ||
    (Array.isArray(auraOddsSnapshot?.sportsbook) &&
      auraOddsSnapshot.sportsbook.length > 0);

  // AURA UNIVERSE ODDS (SINGLE STREAM: Match Odds + Bookmaker + Fancy + Sportsbook)
  useEffect(() => {
    if (!eventId || !sportId || isBallByBallEvent) return undefined;

    fetchMatchLockDetails(eventId);
    const unsubOdds = subscribeToAuraOddsData({
      sportId,
      exEventId: eventId,
    });
    const unsubState = subscribeToAuraStateData({
      sportId,
      exEventId: eventId,
    });

    return () => {
      unsubOdds?.();
      unsubState?.();
      dispatch(handleCancelPlaceBet());
      timeoutRefs.current?.forEach(clearTimeout);
      timeoutRefs.current.clear();
    };
  }, [eventId, sportId, isBallByBallEvent, dispatch]);

  if (isBallByBallEvent) {
    return <BallByBall />;
  }

  return (
    <div className="w-full bg-[#D9D9D9] flex flex-col pb-[100px] min-h-screen overflow-x-hidden">
      <AnnouncementBar/>
      <div className="w-full max-w-[1200px] mx-auto flex flex-col">
      <MatchDetailsBanner
        sportId={sportId}
        eventId={eventId}
        eventName={eventName}
        openDate={openDate}
      />

      <div className="w-full flex flex-col">
        {(lowerActiveCategory === "match odds" ||
          lowerActiveCategory === "all" ||
          lowerActiveCategory === "popular" ||
          lowerActiveCategory === "to win the toss" ||
          lowerActiveCategory === "tied match") && (
          <MarketOdds activeMarketCategory={lowerActiveCategory} />
        )}

        {hasBookmaker &&
          (lowerActiveCategory === "bookmaker" ||
            lowerActiveCategory === "all" ||
            lowerActiveCategory === "popular") && <BookMakerOdds />}

        {(hasFancy || hasSportsbook) && (
          <FancyOdds
            f={hasFancy ? "true" : f}
            s={hasSportsbook ? "true" : s}
          />
        )}
      </div>
      </div>
    </div>
  );
}

export default CTSfullMarket;
