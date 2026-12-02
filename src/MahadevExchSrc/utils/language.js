const BANGLA_HOSTS = new Set(["playbangla777.com", "www.playbangla777.com"]);

export const isEnglishPort = () => {
  if (typeof window === "undefined") return true;
  if (window.location.port === "5177") return false;
  if (import.meta.env?.VITE_APP_LANG === "bn") return false;
  if (import.meta.env?.VITE_APP_LANG === "en") return true;
  const hostname = (window.location.hostname || "").toLowerCase();
  if (BANGLA_HOSTS.has(hostname)) return false;
  return true;
};

export const isPort5177 = isEnglishPort;

export const t = (en, bn) => {
  return isEnglishPort() ? en : bn;
};
