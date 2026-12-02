import React, { useState } from "react";
import CT3035CasinoIframe from "../CasinoIframe/CT3035";

function CT3035({ gameId, data, socketDis, iframeUrl }) {
  const [selfSuspend, setSelfSuspend] = useState(false);

  return (
    <div className="w-full">
      <CT3035CasinoIframe
        gameId={gameId}
        data={data}
        setSelfSuspend={(bool) => setSelfSuspend(bool)}
        iframeUrl={iframeUrl}
      />
    </div>
  );
}

export default CT3035;