import { useEffect, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { displayAuthModal } from "../../redux/slices/authModalSlice";
import {
  resolveVirtualCasinoLaunchUrl,
  getNexorngDirectLaunchUrl,
} from "../services/virtualCasinoService";
import {
  getNexorngGameCode,
  isNexorngDomainAllowed,
} from "../data/nexorngGamesData";

const CasinoLobby = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const rawGameId = searchParams.get("gameId") || searchParams.get("url") || "";
  const [resolvedUrl, setResolvedUrl] = useState(() => {
    if (rawGameId.startsWith("http://") || rawGameId.startsWith("https://")) {
      return rawGameId;
    }
    return "";
  });
  const [loading, setLoading] = useState(!resolvedUrl);

  const isLoggedIn = useSelector((state) => state?.user?.isLoggedIn);
  const token = useSelector((state) => state?.user?.token);
  const dispatch = useDispatch();

  useEffect(() => {
    if (!isNexorngDomainAllowed()) {
      navigate("/", { replace: true });
      return;
    }

    if (!isLoggedIn && !token) {
      dispatch(displayAuthModal("login"));
      navigate(-1);
      return;
    }

    const handlePopState = () => {
      navigate(-1);
    };

    window.history.pushState({ casinoLobby: true }, "", window.location.href);
    window.addEventListener("popstate", handlePopState);

    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, [isLoggedIn, token, dispatch, navigate]);

  useEffect(() => {
    let active = true;
    if (!resolvedUrl && rawGameId) {
      setLoading(true);
      const code = getNexorngGameCode(rawGameId) || rawGameId || "vimaanlive";
      resolveVirtualCasinoLaunchUrl({
        gameId: code,
        returnUrl: window.location.origin,
      })
        .then((url) => {
          if (active && url) {
            setResolvedUrl(url);
          }
        })
        .catch((err) => {
          console.warn("CasinoLobby URL resolution failed, using fallback:", err);
          if (active) {
            setResolvedUrl(
              getNexorngDirectLaunchUrl(code, true, window.location.origin),
            );
          }
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }
    return () => {
      active = false;
    };
  }, [rawGameId, resolvedUrl]);

  if (!rawGameId && !resolvedUrl) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-black text-white text-sm">
        Game URL missing. Please launch the game again.
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[999999] h-screen h-[100dvh] w-screen w-full bg-black overflow-hidden select-none">
      {/* Sleek Floating Exit Button */}

      {/* No TopHeader and No MobileBottomNavbar - 100% Full Screen */}
      {loading ? (
        <div className="flex h-full w-full flex-col items-center justify-center bg-black text-white">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-white/20 border-t-amber-400" />
          <p className="mt-3 text-xs font-semibold text-white/70">Connecting to game...</p>
        </div>
      ) : (
        <iframe
          key={resolvedUrl}
          src={resolvedUrl}
          title="Casino Lobby"
          allow="autoplay; fullscreen; screen-wake-lock"
          allowFullScreen
          className="block h-full w-full border-0 bg-black"
        />
      )}
    </div>
  );
};

export default CasinoLobby;
