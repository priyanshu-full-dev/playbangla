import { useDispatch, useSelector } from "react-redux";
import BannerSlider, { GAME_PROMO_BANNERS } from "../../components/BannerSlider";
import CategoryGrid from "../../components/CategoryGrid";
import MatchLive from "../../components/MatchLive";
import Navbar from "../../components/Navbar";
import TrendingSection from "../../components/TrendingSection";
import { selectDomainID } from "../../../utils/helper/commonSelectors";
import { useEffect, useMemo } from "react";
import { updateCasinoSlice } from "../../../redux/slices/casinoSlice";
import axios from "axios";
import WhatsAppFloat from "../../components/WhatsAppFloat";
import { t } from "../../utils/language";
import { ALL_NEXORNG_GAMES } from "../../data/nexorngGamesData";
import { defaultDiamondGames } from "../../data/defaultCasinoData";

const UNIVERSE_ORIGINAL_GAMES = [
  {
    id: "88.0022",
    gameId: "88.0022",
    name: "VIMAAN",
    img: "/aura/AuraCasinoImages/Vimaan1.jpg",
  },
  {
    id: "88.0023",
    gameId: "88.0023",
    name: "BALLOON",
    img: "/Balloon.webp",
  },
  {
    id: "88.0021",
    gameId: "88.0021",
    name: "HEADS & TAILS",
    img: "/aura/AuraCasinoImages/HeadnTails.jpeg",
  },
  {
    id: "88.0020",
    gameId: "88.0020",
    name: "DREAM CATCHER",
    img: "/aura/AuraCasinoImages/DreamCatcher.jpg",
  },
  {
    id: "88.0019",
    gameId: "88.0019",
    name: "LUCKY 0-9",
    img: "/aura/AuraCasinoImages/Lucky0to9.jpg",
  },
];

const UNIVERSE_IMAGE_OVERRIDE = {
  "99.0021": "/aura/AuraCasinoImages/1DayDragontiger.jpg",
  "99.0025": "/aura/AuraCasinoImages/AndarBahar.jpg",
  "99.0001": "/aura/AuraCasinoImages/Baccarat.jpg",
  "99.0013": "/aura/AuraCasinoImages/1Dayteenpatti.jpg",
  "99.0030": "/aura/AuraCasinoImages/Lucky-7.jpg",
  "99.0014": "/aura/AuraCasinoImages/mufli.jpeg",
  "99.0022": "/aura/AuraCasinoImages/32cards.jpg",
  "99.0010": "/aura/AuraCasinoImages/20-20teenpatti.jpg",
  "99.0019": "/aura/AuraCasinoImages/Dragontiger.jpg",
  "99.0005": "/aura/AuraCasinoImages/AmarAkbarAnthony-01.jpg",
  "99.0007": "/aura/AuraCasinoImages/Poker.jpg",
  "99.0041": "/aura/AuraCasinoImages/DTL.jpeg",
  "99.0046": "/aura/AuraCasinoImages/CardRace.jpeg",
  "99.0027": "/aura/AuraCasinoImages/CasinoWar.jpg",
  "99.0040": "/aura/AuraCasinoImages/3CardJudgement.jpg",
  "99.0018": "/aura/AuraCasinoImages/dragontiger-01.jpeg",
  "99.0016": "/aura/AuraCasinoImages/joker.jpeg",
};

const INTERNATIONAL_CASINO_GAMES = [
  {
    id: "intl-evolution",
    name: "Evolution Gaming",
    img: "/aura/AuraCasinoImages/Evolution.jpg",
    isComingSoon: true,
  },
  {
    id: "intl-dragon-tiger",
    name: "Dragon Tiger",
    img: "/games/mac88_dragon_tiger.jpg",
    isComingSoon: true,
  },
  {
    id: "intl-baccarat",
    name: "Baccarat",
    img: "/games/mac88_baccarat.jpg",
    isComingSoon: true,
  },
  {
    id: "intl-roulette",
    name: "Roulette",
    img: "/games/provider_roulette.jpg",
    isComingSoon: true,
  },
  {
    id: "intl-asia-gaming",
    name: "Asia Gaming",
    img: "/games/provider_ag.jpg",
    isComingSoon: true,
  },
  {
    id: "intl-ezugi",
    name: "Ezugi Live",
    img: "/aura/AuraCasinoImages/ezugi.jpg",
    isComingSoon: true,
  },
  {
    id: "intl-poker",
    name: "Poker",
    img: "/aura/AuraCasinoImages/Poker.jpg",
    isComingSoon: true,
  },
  {
    id: "intl-blackjack",
    name: "Blackjack",
    img: "/games/blackjack.jpg",
    isComingSoon: true,
  },
  {
    id: "intl-game-shows",
    name: "Game Shows",
    img: "/aura/AuraCasinoImages/DreamCatcher.jpg",
    isComingSoon: true,
  },
  {
    id: "intl-playtech",
    name: "Playtech",
    img: "/games/provider_playtech.jpg",
    isComingSoon: true,
  },
  {
    id: "intl-vivo",
    name: "Vivo Gaming",
    img: "/games/provider_vivo.jpg",
    isComingSoon: true,
  },
  {
    id: "intl-winfinity",
    name: "Winfinity",
    img: "/games/provider_winfinity.jpg",
    isComingSoon: true,
  },
];

const SLOTS_GAMES = [
  {
    id: "slot-arabian-legacy",
    name: "Arabian Legacy",
    img: "/slots/arabian-legacy.jpg",
    isComingSoon: true,
  },
  {
    id: "slot-legend-of-pirates",
    name: "The Legend of Pirates",
    img: "/slots/legend-of-pirates.jpg",
    isComingSoon: true,
  },
  {
    id: "slot-dragon-hunter",
    name: "Dragon Hunter",
    img: "/slots/dragon-hunter.jpg",
    isComingSoon: true,
  },
  {
    id: "slot-secret-treasure-pharaoh",
    name: "Secret Treasure of Pharaoh",
    img: "/slots/secret-treasure-pharaoh.jpg",
    isComingSoon: true,
  },
  {
    id: "slot-gladiator",
    name: "Gladiator",
    img: "/slots/gladiator.jpg",
    isComingSoon: true,
  },
  {
    id: "slot-pearl-heart",
    name: "Pearl Heart",
    img: "/slots/pearl-heart.jpg",
    isComingSoon: true,
  },
  {
    id: "slot-crime-empire",
    name: "Crime Empire",
    img: "/games/more_slots_crime_empire.jpg",
    isComingSoon: true,
  },
  {
    id: "slot-battle-cricket",
    name: "Battle Cricket",
    img: "/games/more_slots_battle_cricket.jpg",
    isComingSoon: true,
  },
  {
    id: "slot-satta-matka-express",
    name: "Satta Matka Express",
    img: "/games/more_slots_satta_matka_express.jpg",
    isComingSoon: true,
  },
  {
    id: "slot-golden-empire",
    name: "Golden Empire",
    img: "/games/golden_empire.jpg",
    isComingSoon: true,
  },
];

const HIDE_ON_UNIVERSE_LIVE = new Set(["88.0022", "88.0023", "88.0020", "88.0019"]);

const Home = () => {
  const dispatch = useDispatch();
  const domainId = useSelector(selectDomainID());
  const casinoApiData = useSelector((state) => state.casino.casinoApiData);

  /* ---------------- FETCH CASINO LIST (UNIVERSE LIVE METADATA) ---------------- */

  useEffect(() => {
    if (Array.isArray(casinoApiData) && casinoApiData.length > 0) return;

    const fetchCasinoList = async () => {
      try {
        let res = await axios.get(
          `https://api.professor.monster/api/int/getIntCasinos${domainId ? `?domainId=${domainId}` : ""}`,
        );

        let data = res?.data || [];
        if (!Array.isArray(data) || data.length === 0) {
          res = await axios.get(
            `https://api.professor.monster/api/int/getIntCasinos`,
          );
          data = res?.data || [];
        }

        if (Array.isArray(data) && data.length > 0) {
          dispatch(updateCasinoSlice({ casinoApiData: data }));
        }
      } catch (error) {
        console.error("Error fetching casino list:", error);
      }
    };

    fetchCasinoList();
  }, [domainId, casinoApiData, dispatch]);

  const nexorngGames = useMemo(
    () =>
      ALL_NEXORNG_GAMES.map((g) => ({
        ...g,
        id: g.gameId,
        img: g.url,
        isNexorng: true,
      })),
    [],
  );

  const universeLiveGames = useMemo(() => {
    const diamondProviders = Array.isArray(casinoApiData)
      ? casinoApiData.filter((item) => item?.provider?.name === "diamond")
      : [];

    const apiDiamondGames = diamondProviders.flatMap(
      (p) => p?.provider?.gameList || [],
    );

    const merged = new Map();

    // Instant default Universe Live catalog
    defaultDiamondGames.forEach((g) => {
      const id = String(g.gameId || "");
      if (!id || HIDE_ON_UNIVERSE_LIVE.has(id) || id === "88.0021") return;
      merged.set(id, {
        ...g,
        id,
        img: UNIVERSE_IMAGE_OVERRIDE[id] || g?.images?.[0]?.url || "",
      });
    });

    // Overlay live API entries for Universe Live
    apiDiamondGames.forEach((g) => {
      const id = String(g.gameId || "");
      if (!id || HIDE_ON_UNIVERSE_LIVE.has(id) || id === "88.0021") return;
      const squareImg = g?.images?.find((i) => i?.type === "logo-square")?.url;
      merged.set(id, {
        ...g,
        id,
        img:
          UNIVERSE_IMAGE_OVERRIDE[id] ||
          squareImg ||
          g?.images?.[1]?.url ||
          g?.images?.[0]?.url ||
          "",
      });
    });

    return Array.from(merged.values());
  }, [casinoApiData]);

  const crashNexorngGames = useMemo(
    () => nexorngGames.filter((g) => g.groupEventName === "Crash"),
    [nexorngGames],
  );

  const arcadeNexorngGames = useMemo(
    () => nexorngGames.filter((g) => g.groupEventName === "Arcade"),
    [nexorngGames],
  );

  const cardDiceNexorngGames = useMemo(
    () =>
      nexorngGames.filter((g) =>
        ["Cards", "Roulette", "Dice"].includes(g.groupEventName),
      ),
    [nexorngGames],
  );

  /* ---------------- UI ---------------- */

  return (
    <div className="bg-[#1a1a1a] min-h-screen pb-20 w-full overflow-x-hidden">
      <div className="max-w-[1200px] mx-auto w-full">
      <Navbar />

      <BannerSlider images={GAME_PROMO_BANNERS} />

      <CategoryGrid />
      <WhatsAppFloat />

      <TrendingSection
        title={t("Crash Games", "ক্র্যাশ গেমস")}
        id="nexorng-crash"
        games={crashNexorngGames}
      />

      <TrendingSection
        title={t("Universe Original", "ইউনিভার্স অরিজিনাল")}
        id="universe-original"
        games={UNIVERSE_ORIGINAL_GAMES}
      />

      <MatchLive />

      <TrendingSection
        title={t("Universe Live", "ইউনিভার্স লাইভ")}
        id="universe-live"
        games={universeLiveGames}
      />

      <TrendingSection
        title={t("International Casino", "ইন্টারন্যাশনাল ক্যাসিনো")}
        id="international-casino"
        games={INTERNATIONAL_CASINO_GAMES}
      />

      <TrendingSection
        title={t("Slots", "স্লটস")}
        id="slots-games"
        games={SLOTS_GAMES}
      />

      <TrendingSection
        title={t("Arcade Games", "আর্কেড গেমস")}
        id="nexorng-arcade"
        games={arcadeNexorngGames}
      />

      <TrendingSection
        title={t("Cards, Roulette & Dice", "কার্ডস ও ডাইস")}
        id="nexorng-cards"
        games={cardDiceNexorngGames}
      />
      </div>
    </div>
  );
};

export default Home;
