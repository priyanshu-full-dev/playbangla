import axios from "axios";
import { toast } from "react-toastify";
import store, { persistor } from "../redux/store";
import { resetApp } from "../redux/appReset";
import { logout, revertUser } from "../redux/slices/userSlice";
import { revertAccount } from "../redux/slices/accountSlice";
import { encryptPayload, decryptPayload } from "../utils/cryptoUtil";

/* =========================================
   API BASE URL
========================================= */

export const baseUrl =
  (import.meta.env.PROD
    ? import.meta.env.VITE_API_BASE_URL_PROD
    : import.meta.env.VITE_API_BASE_URL_DEV) ||
  import.meta.env.VITE_API_BASE_URL_PROD ||
  "https://api.professor.monster";

const API = axios.create({
  baseURL: baseUrl,
  timeout: 60000,
});

/* =========================================
   ENCRYPTION CONFIGURATION
========================================= */

const SKIP_ENCRYPT_HOSTS = new Set([
  "qt.asianexchange.club",
  "localhost:4000",
]);

const getFullUrl = (config = {}) => {
  const url = config.url || "";
  const base = config.baseURL || baseUrl;

  try {
    return new URL(url, base).href;
  } catch {
    return url;
  }
};

const shouldSkipEncryption = (config = {}) => {
  const fullUrl = getFullUrl(config);

  try {
    const parsedUrl = new URL(fullUrl);
    return SKIP_ENCRYPT_HOSTS.has(parsedUrl.host.toLowerCase());
  } catch {
    return false;
  }
};

/* =========================================
   SESSION HELPERS
========================================= */

const getState = () => {
  try {
    return store?.getState ? store.getState() : {};
  } catch {
    return {};
  }
};

const getUser = () => getState()?.user;

const isDemoUser = () => {
  const user = getUser();
  return (
    user?.loggedInType === "demo" ||
    user?.userData?._id === "Demo" ||
    user?.userData?.userName?.toLowerCase() === "democlient"
  );
};

const hasActiveSession = () => {
  const user = getUser();
  return Boolean(user?.isLoggedIn && (user?.token || user?.userData));
};

const SESSION_INACTIVITY_DURATION = 6 * 60 * 60 * 1000;

export const extendSessionExpiry = () => {
  if (typeof window === "undefined" || !hasActiveSession() || isDemoUser()) {
    return;
  }
  try {
    const nextExpiry = Date.now() + SESSION_INACTIVITY_DURATION;
    localStorage.setItem("loginExpiryAt", String(nextExpiry));
    scheduledExpiry = nextExpiry;
  } catch {
    // ignore
  }
};

const getLoginExpiry = () => {
  try {
    const value = localStorage.getItem("loginExpiryAt");
    if (value === null || value.trim() === "") {
      return null;
    }
    const expiry = Number(value);
    return Number.isFinite(expiry) && expiry > 0 ? expiry : null;
  } catch {
    return null;
  }
};

const isLoginSessionExpired = () => {
  if (!hasActiveSession() || isDemoUser()) {
    return false;
  }

  const expiry = getLoginExpiry();
  if (expiry === null) {
    try {
      localStorage.setItem(
        "loginExpiryAt",
        String(Date.now() + SESSION_INACTIVITY_DURATION)
      );
    } catch {
      // ignore
    }
    return false;
  }

  return Date.now() >= expiry;
};

/* =========================================
   LOGOUT CONFIGURATION
========================================= */

const LOGOUT_TOAST_DURATION = 1000;
const LOGOUT_REDIRECT_DELAY = 1200;
const MAX_TIMEOUT_DELAY = 2_147_000_000;

let logoutPromise = null;
let expiryTimer = null;
let scheduledExpiry = null;
let sessionMonitorInitialized = false;

const clearExpiryTimer = () => {
  if (expiryTimer !== null && typeof window !== "undefined") {
    window.clearTimeout(expiryTimer);
  }
  expiryTimer = null;
  scheduledExpiry = null;
};

export const handleLogout = ({ force = false, message = "" } = {}) => {
  if (logoutPromise) {
    return logoutPromise;
  }

  if (!force && !hasActiveSession()) {
    return Promise.resolve();
  }

  clearExpiryTimer();

  logoutPromise = (async () => {
    try {
      if (store?.dispatch) {
        store.dispatch(logout());
        store.dispatch(revertUser());
        store.dispatch(revertAccount());
        store.dispatch(resetApp());
      }
    } catch (error) {
      console.error("Redux reset error:", error);
    }

    try {
      localStorage.removeItem("isLoggedIn");
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      localStorage.removeItem("userData");
      localStorage.removeItem("userdata");
      localStorage.removeItem("userId");
      localStorage.removeItem("loginExpiryAt");
      localStorage.removeItem("loggedInType");
      sessionStorage.clear();
    } catch (error) {
      console.error("Expiry cleanup error:", error);
    }

    try {
      if (persistor?.purge) {
        await persistor.purge();
      }
    } catch (error) {
      console.error("Persistor purge error:", error);
    }

    if (message && typeof window !== "undefined") {
      toast.error(message, {
        toastId: "token-expired",
        autoClose: LOGOUT_TOAST_DURATION,
      });

      await new Promise((resolve) => {
        window.setTimeout(resolve, LOGOUT_REDIRECT_DELAY);
      });
    }

    if (typeof window !== "undefined" && window.location.pathname !== "/") {
      window.location.replace("/");
    }
  })().finally(() => {
    logoutPromise = null;
  });

  return logoutPromise;
};

/* =========================================
   EXPIRY TIMER
========================================= */

const scheduleExpiryCheck = () => {
  if (typeof window === "undefined") return;

  if (!hasActiveSession() || isDemoUser()) {
    clearExpiryTimer();
    return;
  }

  let expiry = getLoginExpiry();

  if (expiry === null) {
    expiry = Date.now() + SESSION_INACTIVITY_DURATION;
    try {
      localStorage.setItem("loginExpiryAt", String(expiry));
    } catch {
      // ignore
    }
  }

  const remainingTime = expiry - Date.now();

  if (remainingTime <= 0) {
    clearExpiryTimer();
    void handleLogout({
      force: true,
      message: "Please login again.",
    });
    return;
  }

  if (scheduledExpiry === expiry && expiryTimer !== null) {
    return;
  }

  clearExpiryTimer();
  scheduledExpiry = expiry;

  expiryTimer = window.setTimeout(() => {
    expiryTimer = null;
    scheduledExpiry = null;

    if (isLoginSessionExpired()) {
      void handleLogout({
        force: true,
        message: "Please login again.",
      });
      return;
    }

    scheduleExpiryCheck();
  }, Math.min(remainingTime, MAX_TIMEOUT_DELAY));
};

const handleWindowFocus = () => {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      const isLogged = window.localStorage.getItem("isLoggedIn") === "true";
      const hasToken = Boolean(window.localStorage.getItem("token"));
      if (!isLogged && !hasToken && hasActiveSession()) {
        void handleLogout({
          force: true,
          message: "",
        });
        return;
      }
    }
  } catch {
    // ignore
  }

  if (isLoginSessionExpired()) {
    void handleLogout({
      force: true,
      message: "Please login again.",
    });
    return;
  }

  scheduleExpiryCheck();
};

const handleStorageChange = (event) => {
  if (
    event.key === null ||
    event.key === "isLoggedIn" ||
    event.key === "token" ||
    event.key === "loginExpiryAt"
  ) {
    try {
      if (typeof window !== "undefined" && window.localStorage) {
        const isLogged = window.localStorage.getItem("isLoggedIn") === "true";
        const hasToken = Boolean(window.localStorage.getItem("token"));
        if (!isLogged && !hasToken && hasActiveSession()) {
          void handleLogout({
            force: true,
            message: "",
          });
          return;
        }
      }
    } catch {
      // ignore
    }
  }

  if (event.key !== "loginExpiryAt") return;

  if (isLoginSessionExpired()) {
    void handleLogout({
      force: true,
      message: "Please login again.",
    });
  } else {
    scheduleExpiryCheck();
  }
};

const initializeSessionMonitor = () => {
  if (typeof window === "undefined" || sessionMonitorInitialized) {
    return;
  }

  sessionMonitorInitialized = true;
  window.addEventListener("focus", handleWindowFocus);
  window.addEventListener("storage", handleStorageChange);
  scheduleExpiryCheck();
};

export const refreshSessionExpiryTimer = () => {
  initializeSessionMonitor();
  scheduleExpiryCheck();
};

if (typeof window !== "undefined") {
  window.setTimeout(initializeSessionMonitor, 0);
}

/* =========================================
   REQUEST INTERCEPTOR
========================================= */

API.interceptors.request.use(
  async (config) => {
    initializeSessionMonitor();

    if (logoutPromise) {
      const error = new Error("Session is being logged out");
      error.code = "LOGIN_SESSION_EXPIRED";
      return Promise.reject(error);
    }

    if (hasActiveSession() && !isDemoUser()) {
      extendSessionExpiry();
    }

    if (isLoginSessionExpired()) {
      void handleLogout({
        force: true,
        message: "Please login again.",
      });

      const error = new Error("Token expired");
      error.code = "LOGIN_SESSION_EXPIRED";
      return Promise.reject(error);
    }

    scheduleExpiryCheck();

    const state = getState();
    const token = state?.user?.token || localStorage.getItem("token") || "";

    let siteObj = state?.site?.siteDetails;
    if (!siteObj || !siteObj._id) {
      try {
        siteObj = JSON.parse(localStorage.getItem("siteDetails") || "{}");
      } catch {
        siteObj = {};
      }
    }

    config.headers = config.headers || {};

    const domainId =
      config.headers.Domainid ||
      siteObj?.domainDetails?._id ||
      siteObj?.siteDetails?.domainDetails?._id ||
      siteObj?.domain ||
      "6a85553b526a2dbeb187f070";

    const admindomainId =
      config.headers.admindomainId ||
      siteObj?.admindomainName?._id ||
      siteObj?.siteDetails?.admindomainName?._id ||
      siteObj?.ownerDomainId ||
      "6a85553b526a2dbeb187f071";

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    config.headers.Domainid = domainId;
    config.headers.admindomainId = admindomainId;
    config.headers.X_Panel_Type = "user";

    if (shouldSkipEncryption(config)) {
      return config;
    }

    const method = (config.method || "get").toLowerCase();

    if (!config.data || method === "get") {
      return config;
    }

    if (typeof FormData !== "undefined" && config.data instanceof FormData) {
      return config;
    }

    try {
      const encrypted = await encryptPayload(JSON.stringify(config.data));
      config.data = { _data: encrypted };
    } catch (error) {
      console.error("Encryption Error:", error);
      throw error;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

/* =========================================
   RESPONSE DECRYPTION HELPER
========================================= */

const decryptResponse = async (responseData) => {
  if (!responseData || typeof responseData !== "object") {
    return responseData;
  }

  const encryptedData = responseData?._data || responseData?.data?._data;

  if (typeof encryptedData !== "string") {
    return responseData;
  }

  const decrypted = await decryptPayload(encryptedData);
  const parsed = JSON.parse(decrypted);

  if (responseData?._data) {
    return parsed;
  }

  if (responseData?.data?._data) {
    return {
      ...responseData,
      data: parsed,
    };
  }

  return responseData;
};

/* =========================================
   RESPONSE INTERCEPTOR
========================================= */

API.interceptors.response.use(
  async (response) => {
    if (shouldSkipEncryption(response.config)) {
      return response;
    }

    try {
      response.data = await decryptResponse(response.data);
    } catch (error) {
      console.error("Decryption Error:", error);
    }

    return response;
  },
  async (error) => {
    const response = error?.response;

    if (response) {
      if (!shouldSkipEncryption(response.config || {})) {
        try {
          response.data = await decryptResponse(response.data);
        } catch (decryptError) {
          console.error("Error Decryption Failed:", decryptError);
        }
      }

      if (response.status === 401 && !isDemoUser()) {
        void handleLogout({
          message: "Please login again.",
        });
      }
    }

    return Promise.reject(error);
  }
);

export default API;
