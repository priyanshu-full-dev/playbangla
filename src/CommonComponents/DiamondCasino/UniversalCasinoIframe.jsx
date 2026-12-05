import React, { useContext, useEffect, useMemo } from "react";
import { useParams } from "react-router-dom";
import { useSelector } from "react-redux";
import { CasinoIframeContext, getCasinoIframeUrl } from "./CasinoIframeContext";

export { getCasinoIframeUrl };

const UniversalCasinoIframe = ({
  eventId,
  gameId,
  iframeUrl,
  src,
  className = "absolute top-0 left-0 w-full h-full border-0",
  allow = "autoplay; fullscreen",
  referrerPolicy = "strict-origin-when-cross-origin",
  title = "Live Casino Stream",
  onLoad,
  ...props
}) => {
  const params = useParams();
  const context = useContext(CasinoIframeContext);

  const token =
    useSelector((state) => state?.user?.token || state?.auth?.token) ||
    localStorage.getItem("token") ||
    "";
  const isLoggedIn = useSelector((state) => state?.user?.isLoggedIn);
  const loggedInType =
    useSelector((state) => state?.user?.loggedInType) ||
    localStorage.getItem("loggedInType") ||
    "";
  const accountType =
    useSelector((state) => state?.account?.accountType) ||
    localStorage.getItem("accountType") ||
    "";
  const userData = useSelector(
    (state) => state?.user?.userData || state?.account?.userData
  );
  const userId =
    userData?._id ||
    userData?.userId ||
    localStorage.getItem("userId") ||
    "";
  const userName =
    userData?.userName ||
    userData?.username ||
    localStorage.getItem("user") ||
    "";

  // Confirmed real user: has valid token or real user ID, and username is not democlient
  const isDefinitelyRealUser =
    (Boolean(token) || isLoggedIn) &&
    userId !== "Demo" &&
    userId !== "" &&
    userName?.toLowerCase() !== "democlient" &&
    !userData?.isDemo;

  const isDemo =
    !isDefinitelyRealUser &&
    (loggedInType === "demo" ||
      accountType === "demo" ||
      userId === "Demo" ||
      userName?.toLowerCase() === "democlient" ||
      Boolean(userData?.isDemo));

  const isRealUser =
    isDefinitelyRealUser || (!isDemo && (isLoggedIn || Boolean(token)));

  const activeId = eventId || gameId || context?.gameId || params?.gameId;
  const rawSrc =
    src ||
    iframeUrl ||
    (context?.iframeUrl && !eventId && !gameId
      ? context.iframeUrl
      : activeId
      ? getCasinoIframeUrl(activeId)
      : context?.iframeUrl || getCasinoIframeUrl("99.0030"));

  // Compute before any early return to preserve consistent hook ordering
  const finalSrc = useMemo(() => {
    if (!rawSrc || !isRealUser) return "";
    const sep = rawSrc.includes("?") ? "&" : "?";
    return `${rawSrc}${sep}_t=${Date.now()}`;
  }, [rawSrc, isRealUser]);

  // Auto-correct any stale 'demo' strings in localStorage for real users
  useEffect(() => {
    if (isDefinitelyRealUser) {
      if (localStorage.getItem("accountType") === "demo") {
        localStorage.setItem("accountType", "real");
      }
      if (localStorage.getItem("loggedInType") === "demo") {
        localStorage.setItem("loggedInType", "real");
      }
    }
  }, [isDefinitelyRealUser]);

  useEffect(() => {
    if (!isRealUser && onLoad) {
      onLoad();
    }
  }, [isRealUser, onLoad]);

  if (!isRealUser) {
    return (
      <div
        className={`${className} flex items-center justify-center bg-black overflow-hidden select-none pointer-events-none`}
        style={{ zIndex: 1 }}
      >
        <img
          src="/casino/universe.gif"
          alt="universe loader"
          className="h-[160px] w-[160px] max-h-[85%] max-w-[85%] object-contain"
          loading="eager"
        />
      </div>
    );
  }

  return (
    <iframe
      key={activeId || "casino-stream"}
      src={finalSrc}
      className={className}
      allow={allow}
      referrerPolicy={referrerPolicy}
      title={title}
      onLoad={onLoad}
      {...props}
    />
  );
};

export default UniversalCasinoIframe;
