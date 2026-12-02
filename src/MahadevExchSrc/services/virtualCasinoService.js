import axios from "axios";
import { toast } from "react-toastify";
import store from "../../redux/store";
import { displayAuthModal } from "../../redux/slices/authModalSlice";

const trimSlash = (value) => String(value || "").trim().replace(/\/+$/, "");

export function getVirtualCasinoApiBase() {
  const configured = "https://api.professor.monster";
  if (configured) return trimSlash(configured);

  if (typeof window !== "undefined") {
    const host = window.location.hostname;
    if (host === "localhost" || host === "127.0.0.1") {
      return "http://localhost:8000";
    }
  }

  const fallback =
    import.meta.env?.VITE_API_BASE_URL_PROD ||
    import.meta.env?.VITE_API_BASE_URL_DEV ||
    import.meta.env?.VITE_API_BASE_URL;

  if (fallback) return trimSlash(fallback);
  if (typeof window !== "undefined") return trimSlash(window.location.origin);
  return "http://localhost:8000";
}

export function getStoredUserSnapshot() {
  const userState = store.getState()?.user || {};
  const accountState = store.getState()?.account || {};
  let lsUserData = null;
  let lsToken = null;
  let lsLoggedIn = false;
  let lsLoggedInType = "";
  let lsAccountType = "";

  if (typeof window !== "undefined" && window.localStorage) {
    try {
      lsToken = localStorage.getItem("token");
      lsLoggedIn = localStorage.getItem("isLoggedIn") === "true";
      lsLoggedInType = localStorage.getItem("loggedInType") || "";
      lsAccountType = localStorage.getItem("accountType") || "";
      const rawUser = localStorage.getItem("userData");
      lsUserData = rawUser ? JSON.parse(rawUser) : null;
    } catch {
      lsUserData = null;
    }
  }

  const userData = userState.userData || lsUserData;
  const token = userState.token || lsToken || "";
  const isLoggedIn = Boolean(userState.isLoggedIn || (lsLoggedIn && token));
  const loggedInType =
    userState.loggedInType ||
    lsLoggedInType ||
    (accountState.accountType === "demo" ? "demo" : "") ||
    (lsAccountType === "demo" ? "demo" : "");

  return { userData, token, isLoggedIn, loggedInType };
}

export function isDemoSession({ userData, loggedInType, token } = {}) {
  if (!token || token === "demo_token") return true;
  if (loggedInType === "demo") return true;
  if (userData?._id === "Demo" || userData?.isDemo === true || userData?.accountType === "demo") return true;
  const username = String(userData?.userName || userData?.name || "").toLowerCase();
  if (username === "democlient" || username.startsWith("demo")) return true;
  try {
    const reduxAccountType = store.getState()?.account?.accountType;
    if (reduxAccountType === "demo") return true;
  } catch {
    // ignore store read failure
  }
  if (typeof window !== "undefined" && window.localStorage) {
    if (localStorage.getItem("accountType") === "demo" || localStorage.getItem("loggedInType") === "demo") return true;
  }
  return false;
}

export async function fetchVirtualCasinoGames() {
  const baseUrl = getVirtualCasinoApiBase();
  const response = await axios.get(`${baseUrl}/api/v1/virtual-casino/games`, {
    timeout: 8000,
  });
  return response.data?.games || [];
}

export async function fetchVirtualCasinoBalance(authToken) {
  const snapshot = getStoredUserSnapshot();
  if (isDemoSession(snapshot)) {
    return {
      availableBalance: 10000,
      exposure: 0,
      balance: 10000,
      currency: "INR",
    };
  }
  const baseUrl = getVirtualCasinoApiBase();
  const response = await axios.get(`${baseUrl}/api/v1/virtual-casino/balance`, {
    headers: {
      Authorization: `Bearer ${authToken}`,
      X_Panel_Type: "user",
    },
    timeout: 6000,
  });
  return response.data?.data || null;
}

export async function launchVirtualCasinoGame({ gameId = "", returnUrl = "", authToken }) {
  const baseUrl = getVirtualCasinoApiBase();
  const response = await axios.post(
    `${baseUrl}/api/v1/virtual-casino/launch`,
    {
      gameId: gameId ? String(gameId) : "",
      returnUrl: returnUrl || (typeof window !== "undefined" ? window.location.href : ""),
    },
    {
      headers: {
        Authorization: `Bearer ${authToken}`,
        "Content-Type": "application/json",
        X_Panel_Type: "user",
      },
      timeout: 12000,
    },
  );
  return response.data;
}

export function getNexorngDirectLaunchUrl(gameId, isDemo = true, returnUrl = "") {
  const code = String(gameId || "").trim() || "vimaanlive";
  const returnTarget = returnUrl || (typeof window !== "undefined" ? window.location.origin : "");
  const params = new URLSearchParams({
    token: isDemo ? "demo" : "demo",
    currency: "INR",
    gameId: code,
  });
  if (returnTarget) params.set("returnUrl", returnTarget);
  return `https://launch.nexorng.cc/auth?${params.toString()}`;
}

export async function resolveVirtualCasinoLaunchUrl({ gameId = "", returnUrl = "" } = {}) {
  const snapshot = getStoredUserSnapshot();
  const isDemo = isDemoSession(snapshot);
  const code = String(gameId || "").trim() || "vimaanlive";

  if (isDemo || !snapshot.token || snapshot.token === "demo_token") {
    return getNexorngDirectLaunchUrl(code, true, returnUrl);
  }

  try {
    const res = await launchVirtualCasinoGame({
      gameId: code,
      returnUrl,
      authToken: snapshot.token,
    });
    if (res?.data?.launchUrl) {
      return String(res.data.launchUrl).replace("launch.nexorng.com", "launch.nexorng.cc");
    }
  } catch (err) {
    console.warn("[VirtualCasino] Real launch failed, falling back to demo URL:", err);
  }

  return getNexorngDirectLaunchUrl(code, true, returnUrl);
}

export function openVirtualCasinoInNewTab({
  gameId = "",
  gameName = "Virtual Casino",
  navigate,
  dispatch,
  isLoggedIn,
  token,
} = {}) {
  const snapshot = getStoredUserSnapshot();
  const activeLoggedIn = isLoggedIn ?? snapshot.isLoggedIn;
  const activeToken = token ?? snapshot.token;

  // If completely not logged in, trigger login modal
  if (!activeLoggedIn && !activeToken) {
    if (dispatch) {
      dispatch(displayAuthModal("login"));
    } else if (navigate) {
      navigate("/login");
    }
    return false;
  }

  const params = new URLSearchParams();
  if (gameId) params.set("gameId", String(gameId));
  if (gameName) params.set("name", String(gameName));

  const playPath = `/virtual-casino/play?${params.toString()}`;
  const gameTab = typeof window !== "undefined" ? window.open(playPath, "_blank") : null;

  if (!gameTab) {
    toast.info("Opening game...");
    if (navigate) navigate(playPath);
  }
  return true;
}
