/* eslint-disable react/prop-types */
import { useEffect, useState } from "react";

import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { isMobile } from "react-device-detect";

import { launcherUrl, updateCasinoBalance } from "../../api";
import { displayAuthModal } from "../../redux/slices/authModalSlice";
import {
  updateAvailableBalance,
  updateUserCasinoBalance,
} from "../../redux/slices/userSlice";
import { prefetchDiamondCasinoOdds } from "../../socketClient";
import {
  NEXORNG_GAME_CODES,
  getNexorngGameCode,
} from "../data/nexorngGamesData";

/* =========================
   CARD SKELETON
========================= */

const CardSkeleton = () => {
  return (
    <div className="flex flex-col w-full animate-pulse">
      <div className="rounded-[10px] overflow-hidden w-full aspect-[3/4] bg-[#2a2a2a]" />
      <div className="h-[10px] bg-[#2a2a2a] mt-2 rounded w-[70%] mx-auto" />
    </div>
  );
};

/* =========================
   MAIN COMPONENT
========================= */

const TrendingSection = ({
  title,
  id,
  games = [],
  categories = [],
}) => {
  const hasCategories = Array.isArray(categories) && categories.length > 0;
  const [activeCategory, setActiveCategory] = useState(
    hasCategories ? categories[0].id : "all",
  );

  useEffect(() => {
    if (
      hasCategories &&
      !categories.some((cat) => cat.id === activeCategory)
    ) {
      setActiveCategory(categories[0].id);
    }
  }, [hasCategories, categories, activeCategory]);

  const activeGames = hasCategories
    ? categories.find((cat) => cat.id === activeCategory)?.games || []
    : games;

  const { permissionList } = useSelector((state) => state.casinoPermission);

  const isLoggedIn = useSelector((state) => state.user.isLoggedIn);
  const token = useSelector((state) => state.user.token);
  const loginType = useSelector((state) => state.user.loggedInType);

  const userData = useSelector((state) => state?.user?.userData);
  const siteCasinoData = useSelector((state) => state.siteCasino);

  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [isProcessing, setIsProcessing] = useState(false);

  const resolveGameId = (game) =>
    String(game?.id || game?.gameId || game?.eventId || "").trim();

  const resolveGameImage = (game) => {
    if (game?.img) return game.img;
    if (game?.url) return game.url;
    if (Array.isArray(game?.images)) {
      const square = game.images.find((img) => img?.type === "logo-square")?.url;
      return square || game.images?.[1]?.url || game.images?.[0]?.url || "";
    }
    return "";
  };

  /* =========================
     PLAY GAME
  ========================= */

  const handlePlayClick = async (game) => {
    if (isProcessing) return;

    const gameId = resolveGameId(game);
    const hasAuth = Boolean(isLoggedIn || token || localStorage.getItem("token"));

    if (!hasAuth) {
      dispatch(displayAuthModal("login"));
      toast.info("Please login to play");
      return;
    }

    // 1. NexoRNG games -> fullscreen /casino-lobby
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

    // 2. Universe Original Crash Games (Vimaan & Balloon)
    if (gameId === "88.0022") {
      navigate("/vimaan");
      return;
    }

    if (gameId === "88.0023") {
      navigate("/balloon");
      return;
    }

    // 3. Universe Live & Diamond Tables (99.* & 88.*)
    if (gameId.startsWith("99.") || gameId.startsWith("88.")) {
      const parts = gameId.split("-");
      const gid = parts[parts.length - 1];
      prefetchDiamondCasinoOdds(gid);
      navigate(`/casino/${gid}`);
      return;
    }

    // 4. Legacy external QT casino fallback
    setIsProcessing(true);

    if (loginType === "" || loginType === "demo") {
      toast.error("login with real id");
      setIsProcessing(false);
      return;
    }

    const amount = (userData?.availableBalance || 0) - (userData?.exposure || 0);
    const siteCasinoBalance = siteCasinoData?.casinoBalance || 0;
    const finalAmountToDeduct = Math.max(0, Math.min(amount, siteCasinoBalance));

    if (
      finalAmountToDeduct === 0 &&
      (!userData?.casinoBalance || userData?.casinoBalance <= 0)
    ) {
      toast.warning("Insufficient balance");
      setIsProcessing(false);
      return;
    }

    try {
      const response = await updateCasinoBalance({
        CasinoBalance: finalAmountToDeduct,
      });

      dispatch(updateAvailableBalance(response.data.user.availableBalance));
      dispatch(updateUserCasinoBalance(response.data.user.casinoBalance));
    } catch (error) {
      console.error("error", error.response?.data?.message);
    }

    const data = {
      gameId,
      playerId: userData?._id || "",
      displayName: userData?.casinoDisplayName || "",
      currency: "INR",
      country: "IN",
      gender: "M",
      birthDate: "1996-10-12",
      mode: isLoggedIn ? "real" : "demo",
      device: isMobile ? "mobile" : "desktop",
      returnUrl: window.location.href,
      walletSessionId: userData?.sessionToken || "",
    };

    try {
      const res = await launcherUrl(data);

      if (res?.success && res?.data?.url) {
        const gameUrl = encodeURIComponent(res.data.url);
        navigate(`/game-lobby?gameId=${gameUrl}`);
      }
    } catch (error) {
      console.error("Game launch error:", error);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <section id={id} className="px-3 mt-4 pb-4">
      {/* HEADER + CATEGORY TABS */}
      <div className="flex flex-col gap-3 mb-4">
        {title && (
          <div className="flex justify-between items-center">
            <h2 className="text-white text-[14px] font-semibold uppercase tracking-wide">
              {title}
            </h2>
            <span className="text-[11px] text-gray-400 font-medium">
              {activeGames.length} Games
            </span>
          </div>
        )}

        {hasCategories && (
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => {
              const isActive = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategory(cat.id)}
                  className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold transition-all cursor-pointer border ${
                    isActive
                      ? "bg-[#00723B] text-white border-[#00994f] shadow-sm"
                      : "bg-[#262626] text-gray-300 border-[#363636] hover:bg-[#303030] hover:text-white"
                  }`}
                >
                  {cat.label}
                  <span
                    className={`ml-1.5 text-[10px] ${
                      isActive ? "text-emerald-100" : "text-gray-400"
                    }`}
                  >
                    ({cat.games?.length || 0})
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* VERTICAL RESPONSIVE GRID (NO HORIZONTAL SCROLL) */}
      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2.5">
        {activeGames.length === 0
          ? Array.from({ length: 6 }).map((_, i) => <CardSkeleton key={i} />)
          : activeGames.map((game, i) => {
              const gameId = resolveGameId(game);
              const gameImg = resolveGameImage(game);

              /* GAME LOCK CHECK */
              const isGameLocked = permissionList?.some(
                (item) =>
                  item.type === "game" &&
                  item.gameId?.toLowerCase() === gameId.toLowerCase(),
              );

              if (isGameLocked) return null;

              return (
                <div
                  key={`${game._id || gameId || i}-${i}`}
                  onMouseEnter={() => {
                    if (gameId.startsWith("99.") || gameId.startsWith("88.")) {
                      prefetchDiamondCasinoOdds(gameId);
                    }
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    handlePlayClick(game);
                  }}
                  className="flex flex-col w-full cursor-pointer group"
                >
                  <div className="relative rounded-[10px] overflow-hidden w-full aspect-[3/4] bg-[#2a2a2a]">
                    <img
                      src={gameImg}
                      alt={game.name || game.eventName || "Casino Game"}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
                    />
                  </div>

                  <p className="text-center text-[11px] text-gray-200 font-semibold mt-1.5 truncate px-0.5">
                    {game.name || game.eventName}
                  </p>
                </div>
              );
            })}
      </div>
    </section>
  );
};

export default TrendingSection;
