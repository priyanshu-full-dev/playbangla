import React, { useMemo } from "react";
import { useSelector } from "react-redux";
import { AnimatePresence, motion } from "framer-motion";
import { FaTrophy } from "react-icons/fa";

import { selectSiteHeaderColor } from "../../../utils/helper/commonSelectors";

/* =========================================================
   HELPERS
========================================================= */

const normalize = (value) =>
  String(value ?? "")
    .trim()
    .toUpperCase();

const isValidCard = (card) => {
  const value = normalize(card);

  return (
    value !== "" &&
    value !== "0" &&
    value !== "1" &&
    value !== "NULL" &&
    value !== "UNDEFINED"
  );
};

/* =========================================================
   CARD IMAGE

   SOCKET:
   S5_
   HK_
   D10_

   IMAGE:
   /card/S5_.png
   /card/HK_.png
   /card/D10_.png
========================================================= */

const getCardImage = (card) => {
  const value = String(card ?? "").trim();

  if (!isValidCard(value)) {
    return "";
  }

  /*
   * Agar socket S5_ bhej raha hai:
   * /card/S5_.png
   *
   * Agar socket S5 bhej raha hai:
   * /card/S5.png
   */

  return `/card/${value}.png`;
};

/* =========================================================
   WIN VALUE CHECK
========================================================= */

const isWinningValue = (value) => {
  if (value === true) {
    return true;
  }

  if (
    value === false ||
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return false;
  }

  if (typeof value === "object") {
    return isWinningValue(
      value?.result ??
        value?.win ??
        value?.winner ??
        value?.statusResult,
    );
  }

  const normalized = normalize(value);

  if (
    normalized === "WINNER" ||
    normalized === "WIN" ||
    normalized === "WON" ||
    normalized === "YES" ||
    normalized === "TRUE"
  ) {
    return true;
  }

  const numberValue = Number(value);

  return (
    Number.isFinite(numberValue) &&
    numberValue > 0
  );
};

/* =========================================================
   RESULT MARKETS
========================================================= */

const getResultMarkets = (result) => {
  if (Array.isArray(result?.resultsArr)) {
    return result.resultsArr;
  }

  if (Array.isArray(result?.results)) {
    return result.results;
  }

  if (Array.isArray(result?.data?.resultsArr)) {
    return result.data.resultsArr;
  }

  if (Array.isArray(result?.data?.results)) {
    return result.data.results;
  }

  return [];
};

/* =========================================================
   FIND MARKET
========================================================= */

const findMarket = (markets, marketName) =>
  markets.find(
    (market) =>
      normalize(market?.marketName) ===
      normalize(marketName),
  );

/* =========================================================
   GET MARKET RUNNERS
========================================================= */

const getMarketRunners = (market) => {
  if (!market) {
    return [];
  }

  const runnersName =
    market?.runnersName &&
    typeof market.runnersName === "object"
      ? market.runnersName
      : {};

  /*
   * ARRAY FORMAT
   */

  if (Array.isArray(market?.runners)) {
    return market.runners.map((runner, index) => {
      const selectionId = String(
        runner?.selectionId ?? index,
      );

      return {
        selectionId,

        label: normalize(
          runnersName?.[selectionId] ||
            runner?.name ||
            runner?.runnerName ||
            selectionId,
        ),

        win: isWinningValue(
          runner?.result ??
            runner?.win ??
            runner?.winner ??
            runner?.statusResult,
        ),
      };
    });
  }

  /*
   * OBJECT FORMAT
   *
   * runners: {
   *   38371235: "WINNER",
   *   38847854: ""
   * }
   */

  if (
    market?.runners &&
    typeof market.runners === "object"
  ) {
    const selectionIds =
      Object.keys(runnersName).length > 0
        ? Object.keys(runnersName)
        : Object.keys(market.runners);

    return selectionIds.map((selectionId) => {
      const runnerValue =
        market.runners?.[selectionId];

      return {
        selectionId,

        label: normalize(
          runnersName?.[selectionId] ||
            runnerValue?.name ||
            runnerValue?.runnerName ||
            selectionId,
        ),

        win: isWinningValue(runnerValue),
      };
    });
  }

  return [];
};

/* =========================================================
   GET WINNING RUNNER NAMES
========================================================= */

const getWinningRunnerNames = (market) =>
  getMarketRunners(market)
    .filter((runner) => runner.win)
    .map((runner) => runner.label);

/* =========================================================
   MAIN WINNER
========================================================= */

const getMainWinner = (result) => {
  if (!result) {
    return "";
  }

  const directValues = [
    result?.winner,
    result?.result,
    result?.win,
    result?.data?.winner,
    result?.data?.result,
    result?.data?.win,
  ];

  for (const value of directValues) {
    const normalized = normalize(value);

    if (
      normalized === "PLAYER" ||
      normalized === "P" ||
      normalized === "1" ||
      normalized === "A"
    ) {
      return "PLAYER";
    }

    if (
      normalized === "BANKER" ||
      normalized === "B" ||
      normalized === "2"
    ) {
      return "BANKER";
    }

    if (
      normalized === "TIE" ||
      normalized === "T" ||
      normalized === "3"
    ) {
      return "TIE";
    }
  }

  const markets = getResultMarkets(result);

  const winnerMarket = findMarket(
    markets,
    "WINNER",
  );

  const winnerNames =
    getWinningRunnerNames(winnerMarket);

  if (winnerNames.includes("PLAYER")) {
    return "PLAYER";
  }

  if (winnerNames.includes("BANKER")) {
    return "BANKER";
  }

  const tieMarket = findMarket(
    markets,
    "TIE",
  );

  const tieNames =
    getWinningRunnerNames(tieMarket);

  if (tieNames.includes("TIE")) {
    return "TIE";
  }

  return "";
};

/* =========================================================
   CARD OBJECT -> ARRAY
========================================================= */

const cardObjectToArray = (cards) => {
  if (!cards) {
    return [];
  }

  if (Array.isArray(cards)) {
    return cards.filter(isValidCard);
  }

  if (typeof cards !== "object") {
    return [];
  }

  return Object.keys(cards)
    .sort((a, b) => {
      const aNumber =
        Number(
          String(a).match(/\d+/)?.[0],
        ) || 0;

      const bNumber =
        Number(
          String(b).match(/\d+/)?.[0],
        ) || 0;

      return aNumber - bNumber;
    })
    .map((key) => cards[key])
    .filter(isValidCard);
};

/* =========================================================
   GET CARDS
========================================================= */

const getCards = (result) => {
  if (!result) {
    return {
      playerCards: [],
      bankerCards: [],
    };
  }

  const cardsArr =
    result?.cardsArr ||
    result?.data?.cardsArr;

  /*
   * SOCKET FORMAT
   *
   * cardsArr: {
   *   PLAYER: {
   *     card_1: "HK_",
   *     card_2: "S4_",
   *     card_3: "0"
   *   },
   *
   *   BANKER: {
   *     card_1: "D10_",
   *     card_2: "S5_",
   *     card_3: "0"
   *   }
   * }
   */

  if (
    cardsArr?.PLAYER ||
    cardsArr?.BANKER
  ) {
    return {
      playerCards: cardObjectToArray(
        cardsArr?.PLAYER,
      ),

      bankerCards: cardObjectToArray(
        cardsArr?.BANKER,
      ),
    };
  }

  /*
   * cards.PLAYER / cards.BANKER
   */

  if (
    result?.cards &&
    typeof result.cards === "object" &&
    !Array.isArray(result.cards)
  ) {
    if (
      result.cards?.PLAYER ||
      result.cards?.BANKER
    ) {
      return {
        playerCards: cardObjectToArray(
          result.cards?.PLAYER,
        ),

        bankerCards: cardObjectToArray(
          result.cards?.BANKER,
        ),
      };
    }
  }

  /*
   * API STRING FALLBACK
   */

  if (typeof result?.cards === "string") {
    const allCards = result.cards
      .split(",")
      .map((card) => card.trim())
      .filter(isValidCard);

    return {
      playerCards: allCards.filter(
        (_, index) => index % 2 === 0,
      ),

      bankerCards: allCards.filter(
        (_, index) => index % 2 === 1,
      ),
    };
  }

  /*
   * ARRAY FALLBACK
   */

  if (Array.isArray(result?.cards)) {
    const allCards =
      result.cards.filter(isValidCard);

    return {
      playerCards: allCards.filter(
        (_, index) => index % 2 === 0,
      ),

      bankerCards: allCards.filter(
        (_, index) => index % 2 === 1,
      ),
    };
  }

  return {
    playerCards: [],
    bankerCards: [],
  };
};

/* =========================================================
   GET PAIR RESULT
========================================================= */

const getPairResult = (result) => {
  const markets = getResultMarkets(result);

  const pairMarket = findMarket(
    markets,
    "PAIR",
  );

  const pairWinners =
    getWinningRunnerNames(pairMarket);

  if (pairWinners.length > 0) {
    return {
      playerPair: pairWinners.some(
        (name) =>
          name.includes("PLAYER") &&
          name.includes("PAIR"),
      ),

      bankerPair: pairWinners.some(
        (name) =>
          name.includes("BANKER") &&
          name.includes("PAIR"),
      ),
    };
  }

  /*
   * DIRECT FALLBACKS
   */

  const directPlayerPair =
    result?.playerPair ??
    result?.PLAYER_PAIR ??
    result?.data?.playerPair;

  const directBankerPair =
    result?.bankerPair ??
    result?.BANKER_PAIR ??
    result?.data?.bankerPair;

  if (
    directPlayerPair !== undefined ||
    directBankerPair !== undefined
  ) {
    return {
      playerPair: isWinningValue(
        directPlayerPair,
      ),

      bankerPair: isWinningValue(
        directBankerPair,
      ),
    };
  }

  /*
   * OLD API FALLBACK
   */

  const descParts = String(
    result?.newdesc ??
      result?.data?.newdesc ??
      "",
  ).split("#");

  return {
    playerPair:
      normalize(descParts?.[2]) === "YES",

    bankerPair:
      normalize(descParts?.[3]) === "YES",
  };
};

/* =========================================================
   MAIN COMPONENT
========================================================= */

const CT3055Result = ({
  isOpen,
  onClose,
  gameId,
  result,
  gameName = "BACCARAT",
}) => {
  const headerColor = useSelector(
    selectSiteHeaderColor(),
  );

  /* =========================================================
     RESULT VIEW

     IMPORTANT:

     NO getDresult()
     NO API FETCH

     Clicked recent-result item direct use hoga.
  ========================================================= */

  const resultView = useMemo(() => {
    const {
      playerCards,
      bankerCards,
    } = getCards(result);

    const mainWinner =
      getMainWinner(result);

    const {
      playerPair,
      bankerPair,
    } = getPairResult(result);

    return {
      playerCards,

      bankerCards,

      mainWinner,

      resultConfig: [
        {
          title: "WINNER",

          columns: [
            "PLAYER",
            "BANKER",
          ],

          wins: [
            mainWinner === "PLAYER",
            mainWinner === "BANKER",
          ],
        },

        {
          title: "TIE",

          columns: ["TIE"],

          wins: [
            mainWinner === "TIE",
          ],
        },

        {
          title: "PAIR",

          columns: [
            "PLAYER PAIR",
            "BANKER PAIR",
          ],

          wins: [
            playerPair,
            bankerPair,
          ],
        },
      ],
    };
  }, [result]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{
            opacity: 0,
          }}
          animate={{
            opacity: 1,
          }}
          exit={{
            opacity: 0,
          }}
          transition={{
            duration: 0.2,
          }}
          className="fixed inset-0 z-[999999] font-[Tahoma,Helvetica,sans-serif] flex items-start justify-center bg-black/50 px-1"
          onClick={onClose}
        >
          <motion.div
            initial={{
              scale: 0.94,
              y: -30,
            }}
            animate={{
              scale: 1,
              y: 0,
            }}
            exit={{
              scale: 0.94,
              y: -30,
            }}
            transition={{
              duration: 0.25,
            }}
            className="bg-white rounded-[5px] shadow-lg w-full max-w-[400px] overflow-hidden relative max-h-[96vh] top-[5px] flex flex-col"
            onClick={(event) =>
              event.stopPropagation()
            }
          >
            {/* ================= HEADER ================= */}

            <div
              className="relative flex items-center px-2 h-[32px] text-white font-bold text-[12px] shrink-0"
              style={{
                background: `linear-gradient(180deg, ${
                  headerColor?.start ||
                  "#0d47a1"
                }, ${
                  headerColor?.end ||
                  "#1976d2"
                })`,
              }}
            >
              <span>{gameName}</span>

              <button
                type="button"
                onClick={onClose}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[23px] leading-none font-bold"
              >
                ×
              </button>
            </div>

            {/* ================= CONTENT ================= */}

            <div className="overflow-y-auto">
              {/* ================= ROUND ID ================= */}

              <div className="text-right text-[10px] text-black pt-[8px] pb-[5px] px-2">
                <span className="font-bold">
                  Round Id:{" "}
                  {result?.roundId ||
                    result?.mid ||
                    result?.data?.roundId ||
                    "-"}
                </span>
              </div>

              {/* ================= RESULT ================= */}

              {result ? (
                <>
                  {/* ================= CARDS ================= */}

                  <div className="flex flex-col items-center pb-[10px] border-b border-[#ccc]">
                    {/* PLAYER */}

                    <PlayerCards
                      title="Player"
                      cards={
                        resultView.playerCards
                      }
                    />

                    {resultView.mainWinner ===
                      "PLAYER" && (
                      <WinnerBadge />
                    )}

                    {/* BANKER */}

                    <div className="mt-[8px]">
                      <PlayerCards
                        title="Banker"
                        cards={
                          resultView.bankerCards
                        }
                      />
                    </div>

                    {resultView.mainWinner ===
                      "BANKER" && (
                      <WinnerBadge />
                    )}
                  </div>

                  {/* ================= MARKETS ================= */}

                  <div>
                    {resultView.resultConfig.map(
                      (row) => (
                        <ResultRow
                          key={row.title}
                          title={row.title}
                          columns={
                            row.columns
                          }
                          wins={row.wins}
                        />
                      ),
                    )}
                  </div>
                </>
              ) : (
                <div className="min-h-[220px] flex items-center justify-center text-[12px] font-bold text-red-600">
                  Result Not Available
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

/* =========================================================
   PLAYER CARDS
========================================================= */

const PlayerCards = ({
  title,
  cards,
}) => {
  const validCards = Array.isArray(cards)
    ? cards.filter(isValidCard)
    : [];

  return (
    <div className="flex flex-col items-center">
      <div className="font-bold text-[14px] text-[#222] leading-[20px]">
        {title}
      </div>

      <div className="flex items-center justify-center gap-[4px] min-h-[53px]">
        {validCards.map(
          (card, index) => {
            const image =
              getCardImage(card);

            if (!image) {
              return null;
            }

            return (
              <img
                key={`${card}-${index}`}
                src={image}
                alt={card}
                className="w-[50px]  rounded-[17px] border mx-2 border-black object-contain shrink-0"
              />
            );
          },
        )}
      </div>
    </div>
  );
};

/* =========================================================
   WINNER BADGE
========================================================= */

const WinnerBadge = () => (
  <div className="bg-[#22a447] text-white font-bold text-[14px] px-[10px] py-[5px] rounded-[4px] mt-[5px]">
    Winner
  </div>
);

/* =========================================================
   RESULT ROW
========================================================= */

const ResultRow = ({
  title,
  columns,
  wins,
}) => {
  const gridClass =
    columns.length === 1
      ? "grid-cols-1"
      : "grid-cols-2";

  return (
    <div className="py-[6px] px-2 border-b border-[#ccc]">
      <div className="font-bold text-black text-[11px] text-center mb-[4px]">
        {title}
      </div>

      <div
        className={`grid ${gridClass} gap-x-2 gap-y-1`}
      >
        {columns.map(
          (column, index) => {
            const win = Boolean(
              wins?.[index],
            );

            return (
              <motion.div
                key={`${title}-${column}-${index}`}
                initial={{
                  y: 5,
                  opacity: 0,
                }}
                animate={{
                  y: 0,
                  opacity: 1,
                }}
                transition={{
                  duration: 0.2,
                  delay:
                    index * 0.03,
                }}
                className="flex items-center justify-center min-w-0"
              >
                <div className="flex items-center justify-center gap-[5px] whitespace-nowrap text-[10px] text-black">
                  <span>
                    {column}
                  </span>

                  <span>-</span>

                  <FaTrophy
                    className={`text-[15px] ${
                      win
                        ? "text-green-600"
                        : "text-red-600 rotate-180"
                    }`}
                  />
                </div>
              </motion.div>
            );
          },
        )}
      </div>
    </div>
  );
};

export default CT3055Result;