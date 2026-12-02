const ENGLISH_PORTS = new Set(["5173", "5174", "5176", "5178"]);

export const isEnglishPort = () => {
  if (typeof window === "undefined") return false;
  if (window.location.port === "5177") return false;
  if (import.meta.env?.VITE_APP_LANG === "bn") return false;
  if (import.meta.env?.VITE_APP_LANG === "en") return true;
  return (
    ENGLISH_PORTS.has(window.location.port) ||
    window.location.host === "kuberbook.online"
  );
};

export const isPort5177 = isEnglishPort;

export const t = (en, bn) => {
  return isEnglishPort() ? en : bn;
};
