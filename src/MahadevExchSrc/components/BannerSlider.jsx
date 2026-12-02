/* eslint-disable react/prop-types */
import { Swiper, SwiperSlide } from "swiper/react";
import { Pagination, Autoplay } from "swiper/modules";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";

import "swiper/css";
import "swiper/css/pagination";
import { displayAuthModal } from "../../redux/slices/authModalSlice";
import { prefetchDiamondCasinoOdds } from "../../socketClient";

export const GAME_PROMO_BANNERS = [
  {
    url: "/banners/banner-vimaan.jpg",
    path: "/vimaan",
    title: "Vimaan",
    requiresAuth: true,
  },
  {
    url: "/banners/banner-balloon.jpg",
    path: "/balloon",
    title: "Balloon",
    requiresAuth: true,
  },
  {
    url: "/banners/banner-teenpatti.jpg",
    path: "/casino/99.0010",
    gameId: "99.0010",
    title: "20-20 Teen Patti",
    requiresAuth: true,
  },
  {
    url: "/banners/banner-dragontiger.jpg",
    path: "/casino/99.0019",
    gameId: "99.0019",
    title: "Dragon Tiger",
    requiresAuth: true,
  },
];

const BannerSlider = ({ images = [] }) => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const isLoggedIn = useSelector((state) => state.user.isLoggedIn);
  const token = useSelector((state) => state.user.token);

  if (!images?.length) return null;

  const handleBannerClick = (img) => {
    const rawPath = typeof img === "object" ? img?.path : "";
    if (!rawPath) return;

    const target = rawPath.startsWith("/") ? rawPath : `/${rawPath}`;
    const hasAuth = Boolean(isLoggedIn || token || localStorage.getItem("token"));

    if (img?.requiresAuth && !hasAuth) {
      dispatch(displayAuthModal("login"));
      toast.info(`Please login to play ${img?.title || "this game"}`);
      return;
    }

    if (img?.gameId) {
      prefetchDiamondCasinoOdds(img.gameId);
    }

    navigate(target);
  };

  return (
    <div
      className="
      px-3
      mt-1
      relative
      clear-both
      bg-[linear-gradient(180deg,rgba(255,255,255,0)_0%,rgba(255,255,255,0.1)_15%,rgba(255,255,255,0.2)_40%,rgba(255,255,255,0)_70%)]
      "
    >
      <Swiper
        modules={[Pagination, Autoplay]}
        autoplay={{ delay: 3000, disableOnInteraction: false }}
        pagination={{ clickable: true }}
        loop={images?.length > 1}
        className="bannerSwiper"
      >
        {images?.map((img, i) => {
          const src = typeof img === "string" ? img : img?.url;
          if (!src) return null;
          return (
            <SwiperSlide key={i}>
              <img
                onClick={() => handleBannerClick(img)}
                src={src}
                alt={img?.title || `banner-${i}`}
                className="w-full h-[185px] sm:h-[220px] md:h-[260px] object-cover rounded-md cursor-pointer"
                loading="lazy"
              />
            </SwiperSlide>
          );
        })}
      </Swiper>
    </div>
  );
};

export default BannerSlider;
