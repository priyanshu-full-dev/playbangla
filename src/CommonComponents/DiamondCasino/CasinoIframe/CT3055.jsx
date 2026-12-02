import { memo, useEffect } from "react";
import TimerOverlay from "./TimerOverlay";
import UniversalCasinoIframe from "../UniversalCasinoIframe";

/* =========================================================
   CARD COMPONENT
========================================================= */

const CasinoCard = memo(
  ({
    value,
    rotate = false,
    hidePlaceholder = false,
  }) => {
    const card = String(value || "").trim();

    const isPlaceholder =
      !card ||
      card === "0" ||
      card === "1";

    if (hidePlaceholder && isPlaceholder) {
      return null;
    }

    const imgSrc = isPlaceholder
      ? "/cards/0.webp"
      : `/card/${card}.png`;

    return (
      <img
        src={imgSrc}
        alt={
          isPlaceholder
            ? "Hidden Card"
            : `Card ${card}`
        }
        className={`w-[23px] h-auto object-contain ${rotate ? "rotate-90" : ""
          }`}
        loading="eager"
        draggable={false}
      />
    );
  },
);

CasinoCard.displayName = "CasinoCard";

/* =========================================================
   MAIN COMPONENT
========================================================= */

const CT3055CasinoIframe = ({
  gameId,
  data,
  setSelfSuspend,
  iframeUrl,
}) => {
  /* =========================================================
     SOCKET ROUND1
  ========================================================= */

  const round = data?.data ?? data ?? {};

  const roundId = round?.roundId;

  const cardsArr = round?.cardsArr || {};

  const playerCards =
    cardsArr?.PLAYER || {};

  const bankerCards =
    cardsArr?.BANKER || {};

  const leftSec = Number(
    round?.leftSec ?? 0,
  );

  const status = String(
    round?.status || "",
  )
    .toUpperCase()
    .trim();


  useEffect(() => {
    setSelfSuspend(
      status === "SUSPEND" ||
      status === "SUSPENDED" ||
      leftSec <= 2,
    );
  }, [
    status,
    leftSec,
    setSelfSuspend,
  ]);



  const playerCard1 =
    playerCards?.card_1 || "0";

  const playerCard2 =
    playerCards?.card_2 || "0";

  const playerCard3 =
    playerCards?.card_3 || "0";

  const bankerCard1 =
    bankerCards?.card_1 || "0";

  const bankerCard2 =
    bankerCards?.card_2 || "0";

  const bankerCard3 =
    bankerCards?.card_3 || "0";

  return (
    <div className="bg-black aspect-video relative w-full overflow-hidden">
      {/* =====================================================
          IFRAME
      ===================================================== */}

      <UniversalCasinoIframe
        gameId={gameId || "99.0001"}
        iframeUrl={iframeUrl}
      />
      {data?.badgeresult && (
        <div className="absolute h-[100%] w-[100%] top-0">
          <div className="absolute left-0 bottom-1/2 w-full p-[5px] box-content flex justify-center z-20"><div className="px-[6px] py-[6px] min-h-[20px] text-[14px] leading-[21px] font-normal text-black uppercase
          bg-[linear-gradient(-180deg,#fd8f3b_0%,#fd3523_100%)] rounded-[16px_2px]">{data?.badgeresult} WIN</div></div>
        </div>
      )}

      {/* =====================================================
          TIMER
      ===================================================== */}

      <div className="absolute inset-0 z-[10] pointer-events-none">
        <div className="flex justify-end items-start p-1">
          <TimerOverlay
            mid={roundId}
            gameTime={
              status === "SUSPEND" ||
                status === "SUSPENDED"
                ? 0
                : leftSec
            }
            totalTime={20}
          />
        </div>
      </div>

      {/* =====================================================
          CARD OVERLAY
      ===================================================== */}

      <div className="absolute top-0 left-0 z-[11] min-w-[125px] min-h-[125px] bg-[#00000066] p-1 pointer-events-none">
        {/* ================= RID ================= */}

        <p className="text-white text-[10px] font-bold leading-tight">
          RID: {roundId || "----"}
        </p>

        {/* ================= PLAYER ================= */}

        <div className="flex flex-col mt-[2px]">
          <p className="text-white font-bold text-[12.5px] leading-tight">
            PLAYER
          </p>

          <div className="flex items-center gap-1 min-h-[31px]">
            <CasinoCard
              value={playerCard1}
            />

            <CasinoCard
              value={playerCard2}
            />

            <div className="w-[31px] flex justify-center">
              <CasinoCard
                value={playerCard3}
                rotate={true}
                hidePlaceholder={true}
              />
            </div>
          </div>
        </div>

        {/* ================= BANKER ================= */}

        <div className="flex flex-col mt-[2px]">
          <p className="text-white font-bold text-[12.5px] leading-tight">
            BANKER
          </p>

          <div className="flex items-center gap-1 min-h-[31px]">
            <CasinoCard
              value={bankerCard1}
            />

            <CasinoCard
              value={bankerCard2}
            />

            <div className="w-[31px] flex justify-center">
              <CasinoCard
                value={bankerCard3}
                rotate={true}
                hidePlaceholder={true}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CT3055CasinoIframe;