import { useEffect, useMemo, useRef, Suspense } from "react";

import { RouterProvider } from "react-router-dom";
import { useDispatch } from "react-redux";

import {
  getRefreshSitesByDomain,
  getSiteMetaData,
  getSitesByDomain,
} from "./api";

import { setMetaDataSettings, setSiteDetails } from "./redux/slices/siteSlice";

import { fetchNetworkDetails } from "./redux/slices/networkSlice";

import "./App.css";

import { MahadevExchRouter } from "./MahadevExchSrc/MahadevExchRoutes";
import Loader from "./MahadevExchSrc/components/Loader/Loader";

/* =========================================================
   NORMALIZE SITE DETAILS
========================================================= */

const normalizeSiteDetails = (rawData) => {
  if (!rawData) return null;

  if (rawData?.siteDetails) {
    return {
      ...rawData.siteDetails,

      createdBy: rawData.createdBy || rawData.siteDetails?.createdBy,

      userRoleId: rawData.userRoleId || rawData.siteDetails?.userRoleId,

      domainDetails:
        rawData.siteDetails?.domainDetails || rawData.domainDetails,

      admindomainName:
        rawData.siteDetails?.admindomainName || rawData.admindomainName,

      siteDetails: rawData.siteDetails,
    };
  }

  return rawData;
};

/* =========================================================
   META PIXEL
========================================================= */

const loadMetaPixel = (pixelId) => {
  if (!pixelId) return;

  if (window.fbq && window.__PIXEL_ALREADY_INIT__) {
    return;
  }

  !(function (f, b, e, v, n, t, s) {
    if (f.fbq) return;

    n = f.fbq = function () {
      n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
    };

    if (!f._fbq) f._fbq = n;

    n.push = n;
    n.loaded = true;
    n.version = "2.0";
    n.queue = [];

    t = b.createElement(e);
    t.async = true;
    t.src = v;

    s = b.getElementsByTagName(e)[0];
    s.parentNode.insertBefore(t, s);
  })(
    window,
    document,
    "script",
    "https://connect.facebook.net/en_US/fbevents.js",
  );

  window.fbq("init", pixelId);

  window.__PIXEL_ALREADY_INIT__ = true;
};

/* =========================================================
   APP
========================================================= */

const App = () => {
  const dispatch = useDispatch();

  const mountedRef = useRef(true);

  /* ---------------------------------------------------------
     DOMAIN
  --------------------------------------------------------- */

  const domainName = useMemo(() => {
    const searchParams = new URLSearchParams(window.location.search);
    const urlDomain = searchParams.get("domain");
    if (urlDomain) return urlDomain;

    const cleanHost = window.location.host.replace(/^www\./i, "");
    const isLocalOrPreview =
      cleanHost.includes("localhost") ||
      cleanHost.includes("127.0.0.1") ||
      cleanHost.endsWith(".vercel.app");

    if (!isLocalOrPreview && cleanHost) {
      return cleanHost;
    }

    const envDomain = import.meta.env.VITE_SITE_DOMAIN;
    if (envDomain && envDomain !== "asianexchange.club") return envDomain;

    return "jalwa.biz";
  }, []);

  /* =========================================================
     FETCH SITE META DATA
  ========================================================= */

  const fetchSiteMetaData = async (siteID) => {
    if (!siteID) return;

    try {
      const response = await getSiteMetaData(siteID);

      if (response?.success && response?.data) {
        dispatch(setMetaDataSettings(response.data));
      }
    } catch (error) {
      console.error("Failed to fetch site meta data:", error);
    }
  };

  /* =========================================================
     INITIAL SITE FETCH
  ========================================================= */

  useEffect(() => {
    mountedRef.current = true;

    const fetchInitial = async () => {
      try {
        const response = await getSitesByDomain(domainName);

        const rawData = response?.data;

        const details = normalizeSiteDetails(rawData);
        console.log({details});
        

        if (details && mountedRef.current) {
          /* ---------------------------------------------
             Redux & Local Storage
          --------------------------------------------- */

          dispatch(setSiteDetails(details));
          localStorage.setItem("siteDetails", JSON.stringify(details));

          /* ---------------------------------------------
             META DATA
          --------------------------------------------- */

          void fetchSiteMetaData(details?._id);

          /* ---------------------------------------------
             META PIXEL
          --------------------------------------------- */

          const pixelId = details?.meta_data?.metaPixelId;

          if (pixelId) {
            if (window.__LOADED_PIXEL_ID__ !== pixelId) {
              loadMetaPixel(pixelId);

              window.__LOADED_PIXEL_ID__ = pixelId;
            }
          }
        }
      } catch (error) {
        console.error("Site fetch failed:", error);
      }
    };

    fetchInitial();

    return () => {
      mountedRef.current = false;
    };
  }, [dispatch, domainName]);

  /* =========================================================
     PERIODIC SITE REFRESH
     EVERY 15 MINUTES
  ========================================================= */

  useEffect(() => {
    let active = true;
    let intervalId;

    const startRefresh = () => {
      const refresh = async () => {
        try {
          const response = await getRefreshSitesByDomain(domainName);

          const rawData = response?.data;

          const details = normalizeSiteDetails(rawData);

          if (details && active) {
            dispatch(setSiteDetails(details));
            localStorage.setItem("siteDetails", JSON.stringify(details));
          }
        } catch (error) {
          console.error("Refresh failed:", error);
        }
      };

      /* Run immediately */
      refresh();

      /* Then every 15 minutes */
      intervalId = setInterval(refresh, 900000);
    };

    /* Wait for complete page load */

    if (document.readyState === "complete") {
      startRefresh();
    } else {
      window.addEventListener("load", startRefresh, {
        once: true,
      });
    }

    return () => {
      active = false;

      if (intervalId) {
        clearInterval(intervalId);
      }

      window.removeEventListener("load", startRefresh);
    };
  }, [dispatch, domainName]);

  /* =========================================================
     NETWORK DETAILS
     EVERY 15 MINUTES
  ========================================================= */

  useEffect(() => {
    dispatch(fetchNetworkDetails());

    const intervalId = setInterval(() => {
      dispatch(fetchNetworkDetails());
    }, 900000);

    return () => {
      clearInterval(intervalId);
    };
  }, [dispatch]);

  /* =========================================================
     UI & FINAL ROUTER (PlayBangla / MahadevExch)
  ========================================================= */

  return (
    <Suspense fallback={<Loader />}>
      <RouterProvider router={MahadevExchRouter} />
    </Suspense>
  );
};

export default App;
