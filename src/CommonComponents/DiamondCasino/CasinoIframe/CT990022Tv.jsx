import { useEffect, useRef, useState } from "react";
import TimerOverlay from "./TimerOverlay";
import UniversalCasinoIframe from "../UniversalCasinoIframe";

const PLAYER_CONFIG = [
  {
    key: "PLAYER_8",
    label: "Player 8",
    defaultScore: 8,
  },
  {
    key: "PLAYER_9",
    label: "Player 9",
    defaultScore: 9,
  },
  {
    key: "PLAYER_10",
    label: "Player 10",
    defaultScore: 10,
  },
  {
    key: "PLAYER_11",
    label: "Player 11",
    defaultScore: 11,
  },
];

/*
 * =========================================================
 * CARD IMAGE
 * =========================================================
 */

const getCardImageSrc = (value) => {
  if (!value || value === "0" || value === "1") return "/card/0.png";
  const val = String(value).trim();
  if (val.startsWith("/")) return val;
  if (
    val.endsWith(".png") ||
    val.endsWith(".webp") ||
    val.endsWith(".jpeg") ||
    val.endsWith(".jpg")
  ) {
    return val.includes("/") ? val : `/card/${val}`;
  }
  // Double-suit format in /cards/ (e.g. 6DD, 10CC, 8SS, 4HH)
  if (/^[0-9AJQK]+(CC|DD|HH|SS)$/i.test(val)) {
    return `/cards/${val}.webp`;
  }
  if (val.endsWith("_")) {
    return `/card/${val}.png`;
  }
  if (/^[SHDC][0-9AJQK]+$/i.test(val)) {
    return `/card/${val}_.png`;
  }
  // Single-suit suffix (e.g. 6D, 8S) -> /cards/6DD.webp
  if (/^[0-9AJQK]+[SHDC]$/i.test(val)) {
    const suit = val.slice(-1).toUpperCase();
    const rank = val.slice(0, -1).toUpperCase();
    return `/cards/${rank}${suit}${suit}.webp`;
  }
  return `/card/${val}_.png`;
};

const CasinoCard = ({ value }) => {
  const isPlaceholder = !value || value === "0" || value === "1";
  const src = getCardImageSrc(value);

  return (
    <img
      src={src}
      alt={`Card ${value}`}
      className="w-[20px] h-auto shrink-0 rounded-[2px]"
      loading="eager"
      draggable={false}
      onError={(e) => {
        const cur = e.currentTarget.src;
        if (cur.includes("/cards/") && cur.endsWith(".webp")) {
          const fname = cur.split("/").pop().replace(".webp", "");
          const match = fname.match(/^([0-9AJQK]+)([CDHS])/i);
          if (match) {
            e.currentTarget.src = `/card/${match[2].toUpperCase()}${match[1]}_.png`;
            return;
          }
        }
        if (cur.endsWith("_.png")) {
          e.currentTarget.src = cur.replace("_.png", ".png");
          return;
        }
        if (cur.includes("/card/") && !cur.includes("/cards/")) {
          const cardName = cur
            .split("/")
            .pop()
            .replace(/\.[^.]+$/, "")
            .replace(/_$/, "");
          const match = cardName.match(/^([CDHS])([0-9AJQK]+)$/i);
          if (match) {
            e.currentTarget.src = `/cards/${match[2]}${match[1].toUpperCase()}${match[1].toUpperCase()}.webp`;
            return;
          }
          e.currentTarget.src = `/cards/${cardName}.webp`;
          return;
        }
        if (!cur.includes("/card/0.png")) {
          e.currentTarget.src = "/card/0.png";
        }
      }}
    />
  );
};

const getCardScore = (card) => {
  if (!card || card === "0" || card === "1") return 0;

  const value = String(card)
    .toUpperCase()
    .trim()
    .replace(/_/g, "")
    .replace(/(CC|DD|HH|SS)$/, "")
    .replace(/^[SHDC]/, "")
    .replace(/[SHDC]$/, "");

  if (value === "A") {
    return 1;
  }

  if (value === "J") {
    return 11;
  }

  if (value === "Q") {
    return 12;
  }

  if (value === "K") {
    return 13;
  }

  const number = Number(value);

  return Number.isFinite(number) ? number : 0;
};

/*
 * =========================================================
 * GET PLAYER TOTAL (Starting Score + Dealt Card Points)
 * =========================================================
 */

const getPlayerScore = (cards, defaultScore, serverScore) => {
  const numServer = Number(serverScore);
  if (Number.isFinite(numServer) && numServer >= defaultScore) {
    return numServer;
  }

  if (!Array.isArray(cards) || cards.length === 0) {
    return defaultScore;
  }

  const addedScore = cards.reduce(
    (total, card) => total + getCardScore(card),
    0
  );

  return defaultScore + addedScore;
};

/*
 * =========================================================
 * EXTRACT PLAYER CARDS ROBUSTLY FROM ALL PROVIDER SHAPES
 * =========================================================
 */

const extractPlayerCards = (data, playerKey) => {
  if (!data) return [];

  const t1Round = data?.data?.t1?.[0] || data?.t1?.[0] || {};

  const source =
    data?.cardsArr ||
    data?.cards ||
    t1Round?.cardsArr ||
    t1Round?.cards ||
    data?.diamondCasinoOdds?.cardsArr ||
    data?.diamondCasinoOdds?.cards ||
    data?.data?.cardsArr ||
    data?.data?.cards ||
    data?.data ||
    {};

  const num = playerKey.replace("PLAYER_", "");
  const numInt = parseInt(num, 10);
  const playerIndex = numInt - 8; // 0 for 8, 1 for 9, 2 for 10, 3 for 11

  const candidateKeys = [
    playerKey, // "PLAYER_8"
    playerKey.toLowerCase(), // "player_8"
    `player${num}`, // "player8"
    `Player ${num}`, // "Player 8"
    `PLAYER ${num}`, // "PLAYER 8"
    `P${num}`, // "P8"
    `p${num}`, // "p8"
    num, // "8"
    `P_${num}`, // "P_8"
  ];

  let rawList = null;

  for (const k of candidateKeys) {
    if (source && source[k] !== undefined && source[k] !== null) {
      rawList = source[k];
      break;
    }
  }

  if (rawList !== null) {
    let list = [];
    if (Array.isArray(rawList)) {
      list = rawList;
    } else if (typeof rawList === "object") {
      list = Object.values(rawList);
    } else if (typeof rawList === "string") {
      list = rawList.includes(",") ? rawList.split(",") : [rawList];
    }

    const filtered = list
      .map((c) => String(c || "").trim())
      .filter((c) => c && c !== "0" && c !== "1");

    if (filtered.length > 0) return filtered;
  }

  // Check desc string (e.g. "6DD,6CC,9HH,8DD,1,1,8SS,...")
  const descStr =
    t1Round?.desc ||
    data?.desc ||
    data?.data?.desc ||
    (typeof source === "string" ? source : "");

  if (descStr && typeof descStr === "string" && descStr.includes(",")) {
    const tokens = descStr.split(",").map((c) => String(c || "").trim());
    const res = [];
    tokens.forEach((c, idx) => {
      if (idx % 4 === playerIndex && c && c !== "0" && c !== "1") {
        res.push(c);
      }
    });
    if (res.length > 0) return res;
  }

  let allCards = [];
  if (Array.isArray(source)) {
    allCards = source;
  }

  if (allCards.length > 0) {
    const res = [];
    allCards.forEach((c, idx) => {
      const cardStr = String(c || "").trim();
      if (idx % 4 === playerIndex && cardStr && cardStr !== "0" && cardStr !== "1") {
        res.push(cardStr);
      }
    });
    return res;
  }

  return [];
};

/*
 * =========================================================
 * COMPONENT
 * =========================================================
 */

const CT990022Tv = ({
  gameId,
  data,
  setSelfSuspend,
  iframeUrl,
}) => {
  const [latestPlayer, setLatestPlayer] = useState(null);

  const previousCardsRef = useRef({
    PLAYER_8: [],
    PLAYER_9: [],
    PLAYER_10: [],
    PLAYER_11: [],
  });

  const previousRoundIdRef = useRef(null);

  const roundId = data?.roundId;

  /*
   * =========================================================
   * LATEST CARD DETECTION
   * =========================================================
   */

  useEffect(() => {
    if (!roundId) return;

    if (previousRoundIdRef.current !== roundId) {
      previousRoundIdRef.current = roundId;

      previousCardsRef.current = {
        PLAYER_8: [],
        PLAYER_9: [],
        PLAYER_10: [],
        PLAYER_11: [],
      };

      setLatestPlayer(null);
    }

    let detectedLatestPlayer = null;

    PLAYER_CONFIG.forEach((player) => {
      const currentCards = extractPlayerCards(data, player.key);
      const previousCards = previousCardsRef.current[player.key] || [];

      const currentCardsString = JSON.stringify(currentCards);
      const previousCardsString = JSON.stringify(previousCards);

      if (
        currentCards.length > 0 &&
        currentCardsString !== previousCardsString
      ) {
        detectedLatestPlayer = player.key;
      }

      previousCardsRef.current[player.key] = [...currentCards];
    });

    if (detectedLatestPlayer) {
      setLatestPlayer(detectedLatestPlayer);
    }
  }, [
    roundId,
    data?.cardsArr,
    data?.cards,
    data?.diamondCasinoOdds?.cardsArr,
    data?.diamondCasinoOdds?.cards,
    data?.data?.cardsArr,
    data?.data?.cards,
  ]);

  /*
   * =========================================================
   * SUSPEND
   * =========================================================
   */

  useEffect(() => {
    const shouldSuspend =
      data?.status === "SUSPEND" ||
      data?.status === "SUSPENDED" ||
      Number(data?.leftSec || 0) <= 2;

    setSelfSuspend(shouldSuspend);
  }, [
    data?.status,
    data?.leftSec,
    setSelfSuspend,
  ]);

  return (
    <div className="bg-black aspect-video relative w-full h-full overflow-hidden">
      {/* ================= VIDEO ================= */}

      <div className="relative w-full aspect-video bg-black">
        <UniversalCasinoIframe
          gameId={gameId || "99.0022"}
          iframeUrl={iframeUrl}
        />
        {data?.badgeresult && (
          <div className="absolute h-[100%] w-[100%] top-0">
            <div className="absolute left-0 bottom-1/2 w-full p-[5px] box-content flex justify-center z-20"><div className="px-[6px] py-[6px] min-h-[20px] text-[14px] leading-[21px] font-normal text-black uppercase
          bg-[linear-gradient(-180deg,#fd8f3b_0%,#fd3523_100%)] rounded-[16px_2px]">{data?.badgeresult} WIN</div></div>
          </div>
        )}
      </div>

      {/* ================= TIMER ================= */}

      <div className="absolute inset-0 z-[10] flex flex-col justify-start p-1 pointer-events-none">
        <div className="flex justify-between items-start">
          <TimerOverlay
            mid={roundId}
            gameTime={
              data?.status === "SUSPEND" ||
                data?.status === "SUSPENDED"
                ? 0
                : Number(data?.leftSec || 0)
            }
            totalTime={25}
          />
        </div>
      </div>

      {/* ================= CARDS OVERLAY ================= */}

      <div className="absolute top-0 left-0 z-[20] w-[120px] min-h-[125px] flex flex-col justify-start bg-[#00000066] p-1 pointer-events-none">
        {/* ROUND ID */}

        <p className="text-white text-[10px] leading-[11px] font-bold">
          RID: {roundId || "---"}
        </p>

        {/* ================= PLAYERS ================= */}

        {PLAYER_CONFIG.map((player, pIdx) => {
          const cards = extractPlayerCards(data, player.key);
          const t1Round = data?.data?.t1?.[0] || data?.t1?.[0] || {};
          const serverScore =
            t1Round?.[`C${pIdx + 1}`] ?? data?.[`C${pIdx + 1}`];

          const score = getPlayerScore(
            cards,
            player.defaultScore,
            serverScore,
          );

          const isLatest =
            latestPlayer === player.key;

          return (
            <div
              key={player.key}
              className="flex flex-col"
            >
              {/* PLAYER NAME + SCORE */}

              <p
                className={`font-bold text-[12.5px] leading-[14px] ${isLatest
                  ? "text-green-500"
                  : "text-yellow-400"
                  }`}
              >
                {player.label}:{score}
              </p>

              {/* CARDS */}

              <div className="flex gap-[2px] min-h-[20px] items-start flex-wrap">
                {cards.length > 0 ? (
                  cards.map((card, cardIndex) => (
                    <CasinoCard
                      key={`${player.key}-${card}-${cardIndex}`}
                      value={card}
                    />
                  ))
                ) : (
                  <CasinoCard value="0" />
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default CT990022Tv;