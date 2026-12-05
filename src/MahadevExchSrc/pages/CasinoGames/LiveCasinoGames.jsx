/* eslint-disable react/prop-types */
import { useState, useEffect, useMemo, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import axios from "axios";
import { toast } from "react-toastify";
import { selectDomainID } from "../../../utils/helper/commonSelectors";

import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation, FreeMode } from "swiper/modules";
import { FaSearch, FaChevronDown, FaCaretRight, FaCaretLeft } from "react-icons/fa";
import "swiper/css";
import "swiper/css/navigation";
import { useNavigate } from "react-router-dom";
import { displayAuthModal } from "../../../redux/slices/authModalSlice";
import { updateCasinoSlice } from "../../../redux/slices/casinoSlice";
import { prefetchDiamondCasinoOdds } from "../../../socketClient";

const preloadedLiveGames = new Set();
const preloadLiveGameAssets = (gameId, game) => {
  const id = String(gameId || "").trim();
  if (!id || preloadedLiveGames.has(id)) return;
  preloadedLiveGames.add(id);

  if (game?.isNexorng || game?.companyName === "NEXORNG" || game?.menuId === "990" || NEXORNG_GAME_CODES[id]) {
    import("../CasinoLobby").catch(() => {});
    return;
  }
  if (id === "88.0022") {
    import("../Vimaan").catch(() => {});
    return;
  }
  if (id === "88.0023") {
    import("../Balloon").catch(() => {});
    return;
  }
  if (id.startsWith("99.") || id.startsWith("88.")) {
    const parts = id.split("-");
    const gid = parts[parts.length - 1];
    prefetchDiamondCasinoOdds(gid);
    import("../../../CommonComponents/DiamondCasino")
      .then((m) => m.preloadCasinoComponentById?.(gid))
      .catch(() => {});
  }
};
import {
  ALL_NEXORNG_GAMES,
  NEXORNG_GAME_CODES,
  getNexorngGameCode,
} from "../../data/nexorngGamesData";
import { defaultDiamondGames } from "../../data/defaultCasinoData";

const UNIVERSE_ORIGINAL_GAMES = [
  {
    gameId: "88.0022",
    name: "VIMAAN",
    category: "CASINO/CRASH",
    providerKey: "original",
    providerName: "Universe Original",
    img: "/aura/AuraCasinoImages/Vimaan1.jpg",
  },
  {
    gameId: "88.0023",
    name: "BALLOON",
    category: "CASINO/CRASH",
    providerKey: "original",
    providerName: "Universe Original",
    img: "/Balloon.webp",
  },
  {
    gameId: "88.0021",
    name: "HEADS & TAILS",
    category: "CASINO/HEADTAILS",
    providerKey: "original",
    providerName: "Universe Original",
    img: "/aura/AuraCasinoImages/HeadnTails.jpeg",
  },
  {
    gameId: "88.0020",
    name: "DREAM CATCHER",
    category: "CASINO/DREAMCATCHER",
    providerKey: "original",
    providerName: "Universe Original",
    img: "/aura/AuraCasinoImages/DreamCatcher.jpg",
  },
  {
    gameId: "88.0019",
    name: "LUCKY 0-9",
    category: "CASINO/LUCKY09",
    providerKey: "original",
    providerName: "Universe Original",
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

const HIDE_ON_UNIVERSE_LIVE = new Set([
  "88.0022",
  "88.0023",
  "88.0021",
  "88.0020",
  "88.0019",
]);

const PROVIDER_TABS = [
  { id: "all", label: "All Providers" },
  { id: "nexorng", label: "NEXORNG" },
  { id: "live", label: "UNIVERSE LIVE" },
  { id: "original", label: "UNIVERSE ORIGINAL" },
];

const LiveCasinoPage = ({ tab = "all", onTabChange }) => {
  const { permissionList } = useSelector((state) => state.casinoPermission);
  const casinoApiData = useSelector((state) => state.casino.casinoApiData);
  const domainId = useSelector(selectDomainID());
  const isLoggedIn = useSelector((state) => state.user.isLoggedIn);
  const token = useSelector((state) => state.user.token);

  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [activeCategory, setActiveCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [showDropdown, setShowDropdown] = useState(false);

  const swiperRef = useRef(null);
  const [isBeginning, setIsBeginning] = useState(true);
  const [isEnd, setIsEnd] = useState(false);

  const providerSliderId = "aura-providers";

  useEffect(() => {
    setActiveCategory("All");
  }, [tab]);

  // Background refresh of diamond metadata if Redux slice isn't populated yet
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
            "https://api.professor.monster/api/int/getIntCasinos",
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

  const lockedProviders = useMemo(
    () =>
      new Set(
        (permissionList || [])
          .filter((p) => p.type === "provider")
          .map((p) => String(p.provider || "").toLowerCase()),
      ),
    [permissionList],
  );

  const lockedGameIds = useMemo(
    () =>
      new Set(
        (permissionList || [])
          .filter((p) => p.type === "game")
          .map((p) => String(p.gameId || "").toLowerCase()),
      ),
    [permissionList],
  );

  const nexorngGames = useMemo(
    () =>
      ALL_NEXORNG_GAMES.map((g) => ({
        ...g,
        gameId: g.gameId,
        providerKey: "nexorng",
        providerName: "NEXORNG",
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

    defaultDiamondGames.forEach((g) => {
      const id = String(g.gameId || "");
      if (!id || HIDE_ON_UNIVERSE_LIVE.has(id)) return;
      merged.set(id, {
        ...g,
        gameId: id,
        providerKey: "live",
        providerName: "Universe Live",
        img: UNIVERSE_IMAGE_OVERRIDE[id] || g?.images?.[0]?.url || "",
      });
    });

    apiDiamondGames.forEach((g) => {
      const id = String(g.gameId || "");
      if (!id || HIDE_ON_UNIVERSE_LIVE.has(id)) return;
      const squareImg = g?.images?.find((i) => i?.type === "logo-square")?.url;
      merged.set(id, {
        ...g,
        gameId: id,
        providerKey: "live",
        providerName: "Universe Live",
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

  const allAvailableGames = useMemo(() => {
    const combined = [
      ...nexorngGames,
      ...UNIVERSE_ORIGINAL_GAMES,
      ...universeLiveGames,
    ];

    return combined.filter((game) => {
      const gid = String(game.gameId || "").toLowerCase();
      const prov = String(game.providerName || "").toLowerCase();
      if (lockedProviders.has(prov)) return false;
      if (lockedGameIds.has(gid)) return false;
      return true;
    });
  }, [nexorngGames, universeLiveGames, lockedProviders, lockedGameIds]);

  const gamesForTab = useMemo(() => {
    if (!tab || tab === "all") return allAvailableGames;
    return allAvailableGames.filter((g) => g.providerKey === tab);
  }, [allAvailableGames, tab]);

  const uniqueCategories = useMemo(() => {
    const cats = new Set();
    gamesForTab.forEach((game) => {
      const rawCat = String(game.category || "").split("/").pop();
      const grpCat = String(game.groupEventName || "").trim();
      const label = grpCat || rawCat;
      if (label && label.toUpperCase() !== "CASINO") {
        cats.add(label);
      }
    });
    return ["All", ...cats];
  }, [gamesForTab]);

  const filteredGames = useMemo(() => {
    return gamesForTab.filter((game) => {
      if (activeCategory !== "All") {
        const cat = String(game.category || "").toLowerCase();
        const grp = String(game.groupEventName || "").toLowerCase();
        const target = activeCategory.toLowerCase();
        if (!cat.includes(target) && !grp.includes(target)) return false;
      }

      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const name = String(game.name || "").toLowerCase();
        const prov = String(game.providerName || "").toLowerCase();
        if (!name.includes(q) && !prov.includes(q)) return false;
      }

      return true;
    });
  }, [gamesForTab, activeCategory, search]);

  const handleProviderClick = (providerId, index) => {
    if (onTabChange) {
      onTabChange(providerId);
    }
    if (swiperRef.current) {
      const swiper = swiperRef.current;
      const slidesPerView = swiper.params.slidesPerView || 3;
      const targetIndex = Math.max(index - Math.floor(slidesPerView / 2), 0);
      swiper.slideTo(targetIndex);
    }
  };

  const handlePlayClick = (game) => {
    const gameId = String(game?.gameId || "").trim();
    const hasAuth = Boolean(isLoggedIn || token || localStorage.getItem("token"));

    if (!hasAuth) {
      dispatch(displayAuthModal("login"));
      toast.info("Please login to play");
      return;
    }

    const isNexorng =
      Boolean(game?.isNexorng) ||
      game?.companyName === "NEXORNG" ||
      game?.menuId === "990" ||
      Boolean(NEXORNG_GAME_CODES[gameId]);

    if (isNexorng) {
      const code = getNexorngGameCode(gameId) || game?.code || "vimaanlive";
      navigate(`/casino-lobby?gameId=${encodeURIComponent(code)}`);
      return;
    }

    if (gameId === "88.0022") {
      navigate("/vimaan");
      return;
    }

    if (gameId === "88.0023") {
      navigate("/balloon");
      return;
    }

    if (gameId.startsWith("99.") || gameId.startsWith("88.")) {
      const parts = gameId.split("-");
      const gid = parts[parts.length - 1];
      prefetchDiamondCasinoOdds(gid);
      navigate(`/casino/${gid}`);
    }
  };

  return (
    <div className="w-full">
      {/* PROVIDER SECTION */}
      <div className="px-3 bg-[#151515] mt-4 pt-3 pb-3">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-white text-[14px] font-semibold uppercase">
            Select Provider
          </h2>

          <div className="flex gap-2">
            <button
              type="button"
              className={`provider-prev-${providerSliderId} w-[25.5px] h-[25.5px] rounded-[5px] flex items-center justify-center ${
                isBeginning
                  ? "bg-[#2a2a2a] text-gray-500"
                  : "bg-[#3a3a3a] text-white"
              }`}
            >
              <FaCaretLeft size={18} />
            </button>

            <button
              type="button"
              className={`provider-next-${providerSliderId} w-[25.5px] h-[25.5px] rounded-[5px] flex items-center justify-center ${
                isEnd ? "bg-[#2a2a2a] text-gray-500" : "bg-[#3a3a3a] text-white"
              }`}
            >
              <FaCaretRight size={18} />
            </button>
          </div>
        </div>

        <Swiper
          modules={[Navigation, FreeMode]}
          onSwiper={(swiper) => (swiperRef.current = swiper)}
          navigation={{
            nextEl: `.provider-next-${providerSliderId}`,
            prevEl: `.provider-prev-${providerSliderId}`,
          }}
          freeMode
          spaceBetween={10}
          slidesPerView={2.4}
          breakpoints={{
            640: { slidesPerView: 4 },
            1024: { slidesPerView: 4 },
          }}
          onSlideChange={(swiper) => {
            setIsBeginning(swiper.isBeginning);
            setIsEnd(swiper.isEnd);
          }}
        >
          {PROVIDER_TABS.map((item, idx) => (
            <SwiperSlide key={item.id}>
              <button
                type="button"
                onClick={() => handleProviderClick(item.id, idx)}
                className={`w-full h-[32px] rounded-[4px] text-[11px] font-semibold px-2 truncate ${
                  tab === item.id
                    ? "bg-[#757575] border border-[#ffffff33] text-white"
                    : "bg-[#2a2a2a] text-white"
                }`}
              >
                {item.label}
              </button>
            </SwiperSlide>
          ))}
        </Swiper>
      </div>

      {/* SEARCH & CATEGORY */}
      <div className="flex gap-2 px-3 mt-3">
        <div className="relative w-1/2">
          <input
            type="text"
            placeholder="Search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-[#00723B] focus:bg-transparent text-white placeholder:text-white border border-[#ffffff33] h-[26px] pl-2 pr-6 text-[11px] rounded w-full outline-none"
          />
          <FaSearch className="absolute right-2 top-1/2 -translate-y-1/2 text-white text-[10px]" />
        </div>

        <div className="relative w-1/2">
          <button
            type="button"
            onClick={() => setShowDropdown(!showDropdown)}
            className="bg-[#00723B] text-white h-[26px] border border-[#ffffff33] text-[11px] w-full rounded flex items-center justify-between px-2"
          >
            <span className="truncate">{activeCategory}</span>
            <FaChevronDown
              className={`text-[10px] transition-transform duration-200 ${
                showDropdown ? "rotate-180" : ""
              }`}
            />
          </button>

          {showDropdown && (
            <div className="absolute top-[26px] px-1 left-0 w-full bg-black border border-gray-700 rounded-md z-50 max-h-[250px] overflow-y-auto">
              {uniqueCategories.map((cat) => (
                <div
                  key={cat}
                  onClick={() => {
                    setActiveCategory(cat);
                    setShowDropdown(false);
                  }}
                  className="px-2 py-2.5 text-[11px] border-b border-gray-800 text-white hover:bg-gray-800 cursor-pointer"
                >
                  {cat}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* GAMES GRID */}
      {filteredGames.length === 0 ? (
        <div className="text-center text-gray-400 text-xs py-12">
          No games found.
        </div>
      ) : (
        <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 px-3 mt-4">
          {filteredGames.map((game, i) => {
            const gameId = String(game.gameId || "");
            return (
              <div
                key={game._id || gameId || i}
                onMouseEnter={() => preloadLiveGameAssets(gameId, game)}
                onTouchStart={() => preloadLiveGameAssets(gameId, game)}
                onClick={(e) => {
                  e.stopPropagation();
                  handlePlayClick(game);
                }}
                className="flex flex-col cursor-pointer"
              >
                <div className="rounded-[8px] overflow-hidden aspect-[3/4] w-full bg-[#2a2a2a]">
                  <img
                    src={game.img}
                    alt={game.name}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover"
                  />
                </div>

                <p className="text-center text-[11px] text-gray-300 font-semibold mt-1 truncate">
                  {game.name}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default LiveCasinoPage;
