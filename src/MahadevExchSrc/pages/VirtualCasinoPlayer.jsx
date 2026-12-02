import { useEffect, useState, useCallback, useRef } from "react";
import { useSelector } from "react-redux";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  resolveVirtualCasinoLaunchUrl,
  getNexorngDirectLaunchUrl,
} from "../services/virtualCasinoService";
import { getNexorngGameCode } from "../data/nexorngGamesData";

function VirtualCasinoPlayer() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const gameId = searchParams.get("gameId") || "";
  const gameName = searchParams.get("name") || "Virtual Casino";

  const reduxLoggedIn = useSelector((state) => state?.user?.isLoggedIn);
  const isLoggedIn = Boolean(reduxLoggedIn);

  const [errorMsg, setErrorMsg] = useState("");
  const launchedRef = useRef(false);

  const startLaunch = useCallback(async () => {
    try {
      setErrorMsg("");
      const resolvedCode = getNexorngGameCode(gameId) || gameId || "vimaanlive";
      const launchUrl = await resolveVirtualCasinoLaunchUrl({
        gameId: resolvedCode,
        returnUrl: `${window.location.origin}/`,
      });

      if (!launchUrl) {
        throw new Error("Virtual Casino launch URL could not be resolved.");
      }

      window.location.replace(launchUrl);
    } catch (err) {
      console.warn("VirtualCasinoPlayer launch failed, falling back to direct URL:", err);
      const fallbackUrl = getNexorngDirectLaunchUrl(gameId, true, window.location.origin);
      window.location.replace(fallbackUrl);
    }
  }, [gameId]);

  useEffect(() => {
    if (launchedRef.current) return;
    launchedRef.current = true;
    startLaunch();
  }, [startLaunch]);

  return (
    <div className="flex h-dvh w-full flex-col items-center justify-center bg-[#070311] px-4 text-center text-white">
      {errorMsg ? (
        <div className="max-w-md rounded-xl border border-red-500/30 bg-[#141824] p-6 shadow-xl">
          <h2 className="text-base font-extrabold text-red-400">
            Virtual Casino Launch Failed
          </h2>
          <p className="mt-2 text-sm text-white/80">{errorMsg}</p>
          <div className="mt-5 flex items-center justify-center gap-3">
            {!isLoggedIn && (
              <button
                type="button"
                onClick={() => navigate("/login")}
                className="rounded-md bg-amber-400 px-4 py-2 text-xs font-extrabold text-black"
              >
                Go to Login
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                launchedRef.current = false;
                startLaunch();
              }}
              className="rounded-md bg-white/15 px-4 py-2 text-xs font-bold text-white hover:bg-white/25"
            >
              Retry
            </button>
            <button
              type="button"
              onClick={() => (window.opener ? window.close() : navigate("/virtual-casino"))}
              className="rounded-md border border-white/20 px-4 py-2 text-xs font-bold text-white/80"
            >
              Close
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-white/20 border-t-amber-400" />
          <p className="mt-3 text-xs font-semibold text-white/75">
            Launching {gameName}...
          </p>
        </div>
      )}
    </div>
  );
}

export default VirtualCasinoPlayer;
