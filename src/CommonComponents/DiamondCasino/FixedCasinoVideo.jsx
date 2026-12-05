/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { useEffect, useRef, useState } from "react";

/**
 * Tracks rendered height of the fixed top casino video container so market cards
 * below start cleanly underneath without overlap or dead gaps.
 */
export function useIframeHeight() {
  const iframeWrapperRef = useRef(null);
  const [iframeHeight, setIframeHeight] = useState(
    typeof window !== "undefined"
      ? Math.min(320, Math.round((Math.min(window.innerWidth, 1200) * 9) / 16))
      : 220,
  );

  useEffect(() => {
    const el = iframeWrapperRef.current;
    if (!el) return undefined;

    const updateHeight = () => {
      const nextHeight = el.offsetHeight;
      setIframeHeight((prev) => (prev === nextHeight ? prev : nextHeight));
    };

    updateHeight();
    const resizeObserver = new ResizeObserver(updateHeight);
    resizeObserver.observe(el);
    window.addEventListener("resize", updateHeight);

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener("resize", updateHeight);
    };
  }, []);

  return { iframeWrapperRef, iframeHeight };
}

/**
 * Shared fixed video bar anchored directly under the 42px Header and centered to max-w-[1200px].
 */
export default function FixedCasinoVideo({ wrapperRef, children }) {
  return (
    <div className="fixed top-[42px] left-0 right-0 z-40 bg-black">
      <div ref={wrapperRef} className="max-w-[1200px] mx-auto w-full bg-black">
        {children}
      </div>
    </div>
  );
}
