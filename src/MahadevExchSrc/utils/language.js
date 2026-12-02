export const isEnglishPort = () => {
  if (typeof window === "undefined") return false;
  if (window.location.port === "5177") return false;
  return (
    window.location.port === "5178" ||
    window.location.host === "kuberbook.online"
  );
};

export const isPort5177 = isEnglishPort;

export const t = (en, bn) => {
  return isEnglishPort() ? en : bn;
};
