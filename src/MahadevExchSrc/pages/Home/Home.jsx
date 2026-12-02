import { useDispatch, useSelector } from "react-redux";
import BannerSlider from "../../components/BannerSlider";
import CategoryGrid from "../../components/CategoryGrid";
import MatchLive from "../../components/MatchLive";
import Navbar from "../../components/Navbar";
import TrendingSection from "../../components/TrendingSection";
import {
  selectDomainID,
  selectSiteBanners,
} from "../../../utils/helper/commonSelectors";
import { useEffect, useMemo, useState } from "react";
import { updateCasinoSlice } from "../../../redux/slices/casinoSlice";
import { generatePresignedUrl } from "../../../utils/helper/generatePresignedUrl";
import axios from "axios";
import WhatsAppFloat from "../../components/WhatsAppFloat";
import { t } from "../../utils/language";
import { ALL_NEXORNG_GAMES } from "../../data/nexorngGamesData";
import { defaultDiamondGames } from "../../data/defaultCasinoData";

const CACHE_KEY = "site_banners_cache";
const CACHE_DURATION = 1000 * 60 * 10;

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

const HIDE_ON_UNIVERSE_LIVE = new Set(["88.0022", "88.0023", "88.0020", "88.0019"]);

const Home = () => {
  const dispatch = useDispatch();
  const domainId = useSelector(selectDomainID());
  const casinoApiData = useSelector((state) => state.casino.casinoApiData);

  const siteBanners = useSelector(selectSiteBanners());
  const [banners, setBanners] = useState([]);

  const fetchBanners = async () => {
    try {
      const cached = localStorage.getItem(CACHE_KEY);
      if (cached) {
        const { data, timestamp } = JSON.parse(cached);
        if (Date.now() - timestamp < CACHE_DURATION) {
          setBanners(data);
          return;
        }
      }

      if (Array.isArray(siteBanners) && siteBanners.length > 0) {
        const bannersWithPresignedUrls = await Promise.all(
          siteBanners.map(async (banner) => {
            const signedUrl = await generatePresignedUrl(banner?.url || banner);
            return {
              url: signedUrl,
              path: banner?.path || "",
            };
          }),
        );

        setBanners(bannersWithPresignedUrls);

        localStorage.setItem(
          CACHE_KEY,
          JSON.stringify({
            data: bannersWithPresignedUrls,
            timestamp: Date.now(),
          }),
        );
      } else {
        setBanners([]);
      }
    } catch (error) {
      console.error("Error fetching banners:", error);
    }
  };

  useEffect(() => {
    if (siteBanners) {
      fetchBanners();
    }
  }, [siteBanners]);

  /* ---------------- FETCH CASINO LIST (UNIVERSE LIVE METADATA) ---------------- */

  useEffect(() => {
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

        dispatch(updateCasinoSlice({ casinoApiData: data }));
      } catch (error) {
        console.error("Error fetching casino list:", error);
      }
    };

    fetchCasinoList();
  }, [domainId, dispatch]);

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

  /* ---------------- UI ---------------- */

  return (
    <div className="bg-[#1a1a1a] min-h-screen pb-20">
      <Navbar />

      <BannerSlider images={banners} />

      <CategoryGrid />
      <WhatsAppFloat />

      <TrendingSection
        title={t("Nexorng Casino", "নেক্সরং ক্যাসিনো")}
        id="nexorng"
        games={nexorngGames}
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
    </div>
  );
};

export default Home;
