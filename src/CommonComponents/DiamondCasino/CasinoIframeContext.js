import { createContext } from "react";

export const getCasinoIframeUrl = (eventId) =>
  `https://cstv.chimneysolutions.info/api/stream/player/${eventId}`;



export const CasinoIframeContext = createContext({
  iframeUrl: "",
  gameId: "",
  getIframeUrl: getCasinoIframeUrl,
});

export default CasinoIframeContext;
