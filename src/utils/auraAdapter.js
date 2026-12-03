export const normalizeRunner = (runner = {}, runnersDataMap = {}, index = 0) => {
  const selectionId = runner?.selectionId ?? index + 1;
  const sIdStr = String(selectionId);

  const runnerName =
    runnersDataMap?.[sIdStr] ||
    runnersDataMap?.[selectionId] ||
    runner?.runnerName ||
    runner?.runner ||
    runner?.name ||
    "";

  const availableToBack = Array.isArray(runner?.ex?.availableToBack)
    ? runner.ex.availableToBack
    : Array.isArray(runner?.price?.back)
      ? runner.price.back
      : Number(runner?.back?.price) > 0
        ? [{ price: runner.back.price, size: runner.back?.size ?? runner.back?.rawSize ?? 0 }]
        : Number(runner?.backPrice) > 0
          ? [{ price: runner.backPrice, size: runner?.backSize || 0 }]
          : [];

  const availableToLay = Array.isArray(runner?.ex?.availableToLay)
    ? runner.ex.availableToLay
    : Array.isArray(runner?.price?.lay)
      ? runner.price.lay
      : Number(runner?.lay?.price) > 0
        ? [{ price: runner.lay.price, size: runner.lay?.size ?? runner.lay?.rawSize ?? 0 }]
        : Number(runner?.layPrice) > 0
          ? [{ price: runner.layPrice, size: runner?.laySize || 0 }]
          : [];

  return {
    ...runner,
    selectionId,
    runnerName,
    runner: runnerName,
    status: runner?.status || "ACTIVE",
    handicap: runner?.handicap ?? 0,
    price: {
      back: availableToBack,
      lay: availableToLay,
    },
    ex: {
      availableToBack,
      availableToLay,
    },
  };
};

export const normalizeAuraEvent = (event = {}, sportName = "") => {
  const exEventId = event?.exEventId || event?.eventId || event?.id || "";
  const legueId =
    event?.legueId ||
    event?.competitionId ||
    event?.leagueId ||
    event?.seriesId ||
    event?.tournamentId ||
    event?.competition?.id ||
    "";
  const runnersDataMap =
    event?.runnersData && typeof event.runnersData === "object"
      ? event.runnersData
      : {};

  const rawMatchOdds = Array.isArray(event?.matchOdds)
    ? event.matchOdds
    : event?.matchOdds && typeof event.matchOdds === "object"
      ? [event.matchOdds]
      : [];

  const isEventInplay = Boolean(
    event?.inPlay ??
      event?.inplay ??
      rawMatchOdds.some((m) => m?.inplay || m?.inPlay)
  );

  let normalizedMatchOdds = rawMatchOdds.map((m) => {
    const mRunnersMap =
      m?.runnersData && typeof m.runnersData === "object"
        ? { ...runnersDataMap, ...m.runnersData }
        : runnersDataMap;
    const rawRunners = Array.isArray(m?.oddsData?.runners)
      ? m.oddsData.runners
      : Array.isArray(m?.runners)
        ? m.runners
        : [];

    return {
      ...m,
      marketId: m?.marketId || event?.marketId || exEventId,
      marketName: m?.marketName || event?.marketName || "Match Odds",
      inplay: Boolean(m?.inplay ?? m?.inPlay ?? isEventInplay),
      status: m?.oddsData?.status || m?.status || event?.status || "OPEN",
      runners: rawRunners.map((r, idx) =>
        normalizeRunner(r, mRunnersMap, idx)
      ),
    };
  });

  if (normalizedMatchOdds.length === 0) {
    const fallbackRunners = Array.isArray(event?.runners)
      ? event.runners
      : Array.isArray(event?.matchRunners)
        ? event.matchRunners
        : [];
    normalizedMatchOdds = [
      {
        marketId: event?.marketId || exEventId,
        marketName: event?.marketName || "Match Odds",
        inplay: isEventInplay,
        status: event?.status || "OPEN",
        runners: fallbackRunners.map((r, idx) =>
          normalizeRunner(r, runnersDataMap, idx)
        ),
      },
    ];
  }

  const normalizedMatchRunners = Array.isArray(event?.matchRunners)
    ? event.matchRunners.map((r, idx) => normalizeRunner(r, runnersDataMap, idx))
    : normalizedMatchOdds[0]?.runners || [];

  const normalizedMarkets = Array.isArray(event?.markets)
    ? event.markets
    : normalizedMatchOdds.map((m) => ({
        marketId: m.marketId,
        marketName: m.marketName,
        runners: m.runners,
      }));

  return {
    ...event,
    sportName: event?.sportName || sportName,
    eventId: event?.eventId || exEventId,
    exEventId,
    competitionId: legueId,
    legueId,
    marketId: event?.marketId || normalizedMatchOdds[0]?.marketId || exEventId,
    joinedMarketIds:
      event?.joinedMarketIds || exEventId || event?.marketId || "",
    openDate: event?.openDate || event?.eventTime || "",
    bm: Boolean(event?.isBookmakers ?? event?.bm),
    fancy: Boolean(event?.isFancy ?? event?.fancy),
    pc: Boolean(event?.isSportsbook ?? event?.pc),
    inPlay: isEventInplay,
    marketName: event?.marketName || "Match Odds",
    matchOdds: normalizedMatchOdds,
    matchRunners: normalizedMatchRunners,
    markets: normalizedMarkets,
  };
};

export const normalizeAuraOddsPayload = (oddsData = {}, exEventId = "") => {
  if (!oddsData || typeof oddsData !== "object") {
    return {
      matchOdds: [],
      metaMarkets: [],
      bookmakers: [],
      fancy: [],
      sportsbook: [],
    };
  }

  // 1. Match Odds + Betfair markets
  const rawMatchMarkets = [];
  if (Array.isArray(oddsData.matchOdds)) {
    rawMatchMarkets.push(...oddsData.matchOdds);
  }
  if (Array.isArray(oddsData.betfair)) {
    oddsData.betfair.forEach((bm) => {
      const bmId = String(bm?.marketId || bm?.id || "");
      if (
        !rawMatchMarkets.some(
          (m) => String(m?.marketId || m?.id || "") === bmId
        )
      ) {
        rawMatchMarkets.push(bm);
      }
    });
  }
  if (
    rawMatchMarkets.length === 0 &&
    Array.isArray(oddsData.runners) &&
    oddsData.runners.length > 0
  ) {
    rawMatchMarkets.push({
      marketId: oddsData.marketId || exEventId,
      marketName: oddsData.marketName || "Match Odds",
      status: oddsData.status || "OPEN",
      min: oddsData.min ?? oddsData.minBet ?? oddsData.minL,
      max: oddsData.max ?? oddsData.maxBet ?? oddsData.maxL,
      totalMatched: oddsData.totalMatched ?? 0,
      runners: oddsData.runners,
      runnersData: oddsData.runnersData || {},
    });
  }

  const normalizedMatchOdds = rawMatchMarkets.map((m) => {
    const runnersMap =
      m?.runnersData && typeof m.runnersData === "object"
        ? m.runnersData
        : oddsData?.runnersData || {};
    const rawRunners = Array.isArray(m?.oddsData?.runners)
      ? m.oddsData.runners
      : Array.isArray(m?.runners)
        ? m.runners
        : [];
    const runners = rawRunners.map((r, idx) =>
      normalizeRunner(r, runnersMap, idx)
    );
    const marketId = m?.marketId || m?.id || exEventId;
    const marketName = m?.marketName || "Match Odds";

    return {
      ...m,
      marketId,
      marketName,
      status: m?.oddsData?.status || m?.status || "OPEN",
      min: m?.min ?? m?.minBet ?? m?.oddsData?.min ?? m?.oddsData?.minBet,
      max: m?.max ?? m?.maxBet ?? m?.oddsData?.max ?? m?.oddsData?.maxBet,
      totalMatched: m?.oddsData?.totalMatched ?? m?.totalMatched ?? 0,
      runners,
    };
  });

  const metaMarkets = normalizedMatchOdds.map((m) => ({
    marketId: m.marketId,
    marketName: m.marketName,
    runners: m.runners,
  }));

  // 2. Bookmaker markets
  const rawBookmakers = Array.isArray(oddsData.bookmakers)
    ? oddsData.bookmakers
    : [];
  const normalizedBookmakers = rawBookmakers.map((m) => {
    const runnersMap =
      m?.runnersData && typeof m.runnersData === "object" ? m.runnersData : {};
    const rawRunners = Array.isArray(m?.oddsData?.runners)
      ? m.oddsData.runners
      : Array.isArray(m?.runners)
        ? m.runners
        : [];
    const runners = rawRunners.map((r, idx) =>
      normalizeRunner(r, runnersMap, idx)
    );
    const marketName = m?.marketName || m?.market || "Bookmaker";

    return {
      ...m,
      marketId: m?.marketId || m?.id || exEventId,
      market: marketName,
      marketName,
      status: m?.oddsData?.status || m?.status || "",
      totalMatched: m?.oddsData?.totalMatched ?? m?.totalMatched ?? 0,
      min: m?.min ?? m?.minBet ?? m?.oddsData?.min ?? m?.oddsData?.minBet,
      max: m?.max ?? m?.maxBet ?? m?.oddsData?.max ?? m?.oddsData?.maxBet,
      runners,
    };
  });

  // 3. Fancy markets (mapped to legacy FancyOdds.jsx fields)
  const rawFancy = Array.isArray(oddsData.fancy) ? oddsData.fancy : [];
  const normalizedFancy = rawFancy.map((item, idx) => {
    const runner = item?.oddsData?.runners?.[0] || item?.runners?.[0] || {};
    const selectionId = runner?.selectionId ?? item?.SelectionId ?? idx + 1;
    const runnersMap =
      item?.runnersData && typeof item.runnersData === "object"
        ? item.runnersData
        : {};
    const runnerName =
      runnersMap[String(selectionId)] ??
      runnersMap[selectionId] ??
      item?.marketName ??
      item?.RunnerName ??
      "";
    const back0 =
      runner?.price?.back?.[0] || runner?.ex?.availableToBack?.[0] || {};
    const lay0 =
      runner?.price?.lay?.[0] || runner?.ex?.availableToLay?.[0] || {};
    const gameStatus = item?.oddsData?.status ?? item?.GameStatus ?? "";

    return {
      ...item,
      marketId: item?.marketId || selectionId,
      SelectionId: selectionId,
      RunnerName: runnerName,
      BackPrice1: back0?.price ?? item?.BackPrice1 ?? "",
      BackSize1: back0?.size ?? item?.BackSize1 ?? "",
      LayPrice1: lay0?.price ?? item?.LayPrice1 ?? "",
      LaySize1: lay0?.size ?? item?.LaySize1 ?? "",
      GameStatus: gameStatus,
      min: item?.min ?? item?.oddsData?.min ?? 0,
      max: item?.max ?? item?.oddsData?.max ?? 0,
      news: item?.news || "",
    };
  });

  const normalizedSportsbook = Array.isArray(oddsData.sportsbook)
    ? oddsData.sportsbook
    : [];

  return {
    matchOdds: normalizedMatchOdds,
    metaMarkets,
    bookmakers: normalizedBookmakers,
    fancy: normalizedFancy,
    sportsbook: normalizedSportsbook,
  };
};

export const getSafeOddsPrice = (runner, side = "back") => {
  if (!runner) return undefined;
  const list =
    side === "lay"
      ? runner?.ex?.availableToLay || runner?.price?.lay
      : runner?.ex?.availableToBack || runner?.price?.back;
  const direct = side === "lay" ? runner?.layPrice ?? runner?.lay?.price : runner?.backPrice ?? runner?.back?.price;
  const raw = list?.[0]?.price ?? direct;
  const num = Number(raw);
  return Number.isFinite(num) && num > 0 ? raw : undefined;
};

export const getOrderedMatchOddsRunners = (runners = [], eventName = "") => {
  if (!Array.isArray(runners) || runners.length === 0) {
    return [null, null, null];
  }

  const isDrawRunner = (r) => {
    const idStr = String(r?.selectionId ?? "");
    const nameStr = String(r?.runnerName || r?.name || "").trim();
    return idStr === "58805" || /^the draw$|^draw$/i.test(nameStr);
  };

  let drawRunner = runners.find(isDrawRunner) || null;
  const teamRunners = runners.filter((r) => !isDrawRunner(r));

  if (!drawRunner && teamRunners.length >= 3) {
    return [teamRunners[0] || null, teamRunners[2] || null, teamRunners[1] || null];
  }

  if (teamRunners.length === 2 && typeof eventName === "string") {
    const parts = eventName.includes(" vs ")
      ? eventName.split(" vs ")
      : eventName.split(" v ");
    if (parts.length >= 2) {
      const team1Title = parts[0].trim().toLowerCase();
      const firstName = String(
        teamRunners[0]?.runnerName || teamRunners[0]?.name || ""
      )
        .trim()
        .toLowerCase();
      const secondName = String(
        teamRunners[1]?.runnerName || teamRunners[1]?.name || ""
      )
        .trim()
        .toLowerCase();
      if (
        secondName &&
        firstName &&
        !firstName.includes(team1Title) &&
        !team1Title.includes(firstName) &&
        (secondName.includes(team1Title) || team1Title.includes(secondName))
      ) {
        return [teamRunners[1], drawRunner, teamRunners[0]];
      }
    }
  }

  return [teamRunners[0] || null, drawRunner, teamRunners[1] || null];
};

export const filterAndSortSportMatches = (
  matchesList = [],
  type = "all",
  isSportsbook = false,
) => {
  if (!Array.isArray(matchesList)) return [];

  const today = new Date();
  const tomorrow = new Date();
  tomorrow.setDate(today.getDate() + 1);
  const todayStr = today.toDateString();
  const tomorrowStr = tomorrow.toDateString();

  return matchesList
    .filter((match) => {
      const isInPlay = Boolean(
        match?.inPlay || match?.matchOdds?.some((odds) => odds?.inplay),
      );
      if (isSportsbook || !type || type === "all") {
        return true;
      }
      if (type === "inplay") {
        return isInPlay;
      }
      const matchDate = new Date(match?.openDate || match?.eventTime);
      const validDate = !Number.isNaN(matchDate.getTime());
      if (type === "today") {
        return isInPlay || (validDate && matchDate.toDateString() === todayStr);
      }
      if (type === "tomorrow") {
        return validDate && matchDate.toDateString() === tomorrowStr;
      }
      return true;
    })
    .sort((a, b) => {
      const aInPlay = Boolean(
        a?.inPlay || a?.matchOdds?.some((odds) => odds?.inplay),
      );
      const bInPlay = Boolean(
        b?.inPlay || b?.matchOdds?.some((odds) => odds?.inplay),
      );
      return Number(bInPlay) - Number(aInPlay);
    });
};

export const calculateMarketRunnerPnl = (
  placedBets = [],
  runnerSelectionId,
  eventId,
  marketId,
  isBookmaker = false,
) => {
  if (!Array.isArray(placedBets) || placedBets.length === 0) return 0;

  const targetSelection = String(runnerSelectionId ?? "").trim();
  const targetEvent = String(eventId ?? "").trim();
  const targetMarket = String(marketId ?? "").trim();

  return placedBets.reduce((acc, fb) => {
    if (!fb) return acc;
    if (fb.status && String(fb.status).toLowerCase() === "settled") return acc;

    const fbMarketId = String(fb.marketId ?? "").trim();
    if (targetMarket && fbMarketId && fbMarketId !== targetMarket) return acc;

    const fbEventId = String(fb.eventId ?? fb.matchId ?? "").trim();
    if (targetEvent && fbEventId && fbEventId !== targetEvent) return acc;

    const fbSelection = String(fb.selectionId ?? "").trim();
    if (!fbSelection) return acc;

    const stake = Number(fb.stake) || 0;
    const odds = Number(fb.oddsReq ?? fb.price ?? 0);

    const rawFavour =
      fb.favourMargin !== undefined && fb.favourMargin !== null && !Number.isNaN(Number(fb.favourMargin))
        ? Math.abs(Number(fb.favourMargin))
        : isBookmaker
          ? (odds * stake) / 100
          : odds > 1 && stake > 0
            ? (odds - 1) * stake
            : 0;

    const rawAgainst =
      fb.againstMargin !== undefined && fb.againstMargin !== null && !Number.isNaN(Number(fb.againstMargin))
        ? Math.abs(Number(fb.againstMargin))
        : stake;

    const isBack = String(fb.type || "").toLowerCase() === "back";
    const isSameRunner = fbSelection === targetSelection;

    if (isSameRunner) {
      return acc + (isBack ? rawFavour : -rawAgainst);
    }
    return acc + (isBack ? -rawAgainst : rawFavour);
  }, 0);
};
