import React from "react";
import UniversalCasinoIframe from "../UniversalCasinoIframe";

function CT1({ gameId, iframeUrl }) {
  return (
    <div className="w-full aspect-video bg-black relative">
      <UniversalCasinoIframe gameId={gameId || "1"} iframeUrl={iframeUrl} />
    </div>
  );
}

export default CT1;