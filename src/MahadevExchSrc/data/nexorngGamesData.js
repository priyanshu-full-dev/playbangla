

// =========================================================================
// Allowed Domains for NexoRNG & Vimaan Casino
// Front-end me jo jo domain yahan dalege sirf unhi me show karega.
// Warna unlisted domains par pehle jaisa (original Coming Soon banner) rahega.
// =========================================================================
export const NEXORNG_ALLOWED_DOMAINS = [
  "http://localhost:5000/cricket",
  "http://localhost:5176/",
  "http://localhost:5177/",
  "http://localhost:5178/",
  "https://playbangla777.com/",
  "https://kuberbook.online/",
  "https://jalwa.biz/",
  "https://www.jalwa.biz/",
  "https://exchange444.com/cricket",
  "https://aura.igambli.com/cricket",
  "https://punt666.biz/cricket",
  "https://aura111.biz/",
];

export function normalizeDomain(input) {
  if (!input) return "";
  let str = String(input).trim().toLowerCase();
  str = str.replace(/^https?:\/\//i, "");
  str = str.split("/")[0].split("?")[0].split("#")[0];
  str = str.replace(/^www\./i, "");
  return str;
}

export function isNexorngDomainAllowed(customDomain = "") {
  if (typeof window === "undefined") return true;

  const currentHost = (window.location.host || "").toLowerCase().trim();
  const currentHostname = (window.location.hostname || "").toLowerCase().trim();
  const cleanCurrentHost = currentHost.replace(/^www\./i, "");
  const cleanCurrentHostname = currentHostname.replace(/^www\./i, "");
  const cleanCustom = customDomain ? normalizeDomain(customDomain) : "";

  const allowedNormalizedList = NEXORNG_ALLOWED_DOMAINS.map(normalizeDomain);
  const allowedSet = new Set(allowedNormalizedList);

  // If localhost:5000 is included, also allow localhost and 127.0.0.1
  if (
    allowedSet.has("localhost:5000") ||
    allowedSet.has("localhost") ||
    allowedSet.has("127.0.0.1")
  ) {
    allowedSet.add("localhost");
    allowedSet.add("127.0.0.1");
    allowedSet.add("localhost:5000");
  }

  // Exact matching against host/hostname
  if (cleanCurrentHostname.endsWith(".vercel.app")) return true;
  if (allowedSet.has(cleanCurrentHost)) return true;
  if (allowedSet.has(cleanCurrentHostname)) return true;
  if (cleanCustom && allowedSet.has(cleanCustom)) return true;

  // Domain root matching (e.g. without ports)
  for (const allowed of allowedSet) {
    const allowedBase = allowed.split(":")[0];
    if (cleanCurrentHostname === allowedBase) return true;
    if (cleanCustom && cleanCustom.split(":")[0] === allowedBase) return true;
  }

  return false;
}

// Official NexoRNG games catalog matching nice444 indexing and animated card assets
export const NEXORNG_GAME_CODES = {
  "88.0034": "vimaanlive",
  "88.0032": "alibaba",
  "88.0003": "aladdin",
  "88.0007": "sindbad",
  "88.0014": "sledrush",
  "88.0088": "digitdrum",
  "88.0098": "chromaten",
  "88.0017": "arrowflight",
  "88.0018": "bounceup",
  "88.0019": "balloon",
  "88.0023": "adventurehoneybee",
  "88.0028": "kiteflyer",
  "88.0097": "baaz",
  "88.0100": "dominocascade",
  "88.0039": "minispin",
  "88.0080": "teenpatti",
  "88.0081": "lucky7",
  "88.0083": "dragontiger",
  "88.0102": "lucky09",
  "88.0103": "jhandimunda",
  "88.0101": "tigerchase",
  "88.0104": "headstails",
  "88.0105": "udtateer",
  "88.0106": "scootersawari",
  "88.0107": "railrush",
  "88.0108": "templeescape",
};

const rawNexorngList = [
  {
    eventId: "88.0034",
    eventName: "Vimaan",
    code: "vimaanlive",
    menuId: "990",
    menuName: "Nexorng",
    url: "https://launch.nexorng.com/cards/vimaanlive/thumb-anim.webp",
    popular: true,
    sequence: -50,
    groupEventName: "Crash",
    companyName: "NEXORNG",
  },
  {
    eventId: "88.0032",
    eventName: "ALI BABA",
    code: "alibaba",
    menuId: "990",
    menuName: "Nexorng",
    url: "https://launch.nexorng.com/cards/alibaba/thumb-anim.webp",
    popular: true,
    sequence: -10,
    groupEventName: "Crash",
    companyName: "NEXORNG",
  },
  {
    eventId: "88.0003",
    eventName: "Aladdin",
    code: "aladdin",
    menuId: "990",
    menuName: "Nexorng",
    url: "https://launch.nexorng.com/cards/aladdin/thumb-anim.webp",
    popular: true,
    sequence: -9,
    groupEventName: "Crash",
    companyName: "NEXORNG",
  },
  {
    eventId: "88.0007",
    eventName: "Sindbad",
    code: "sindbad",
    menuId: "990",
    menuName: "Nexorng",
    url: "https://launch.nexorng.com/cards/sindbad/thumb-anim.webp",
    popular: true,
    sequence: -8,
    groupEventName: "Crash",
    companyName: "NEXORNG",
  },
  {
    eventId: "88.0014",
    eventName: "Sled Rush",
    code: "sledrush",
    menuId: "990",
    menuName: "Nexorng",
    url: "https://launch.nexorng.com/cards/sledrush/thumb-anim.webp",
    popular: true,
    sequence: -1,
    groupEventName: "Crash",
    companyName: "NEXORNG",
  },
  {
    eventId: "88.0088",
    eventName: "Digit Drum",
    code: "digitdrum",
    menuId: "990",
    menuName: "Nexorng",
    url: "https://launch.nexorng.com/cards/digitdrum/thumb-anim.webp",
    popular: false,
    sequence: 20,
    groupEventName: "Arcade",
    companyName: "NEXORNG",
  },
  {
    eventId: "88.0098",
    eventName: "Chroma Ten",
    code: "chromaten",
    menuId: "990",
    menuName: "Nexorng",
    url: "https://launch.nexorng.com/cards/chromaten/thumb-anim.webp",
    popular: false,
    sequence: 20,
    groupEventName: "Arcade",
    companyName: "NEXORNG",
  },
  {
    eventId: "88.0017",
    eventName: "Arrow Flight",
    code: "arrowflight",
    menuId: "990",
    menuName: "Nexorng",
    url: "https://launch.nexorng.com/cards/arrowflight/thumb-anim.webp",
    popular: false,
    sequence: 20,
    groupEventName: "Arcade",
    companyName: "NEXORNG",
  },
  {
    eventId: "88.0018",
    eventName: "Bounce Up",
    code: "bounceup",
    menuId: "990",
    menuName: "Nexorng",
    url: "https://launch.nexorng.com/cards/bounceup/thumb-anim.webp",
    popular: false,
    sequence: 20,
    groupEventName: "Arcade",
    companyName: "NEXORNG",
  },
  {
    eventId: "88.0019",
    eventName: "BALLOON",
    code: "balloon",
    menuId: "990",
    menuName: "Nexorng",
    url: "https://launch.nexorng.com/cards/balloon/thumb-anim.webp",
    popular: false,
    sequence: 20,
    groupEventName: "Arcade",
    companyName: "NEXORNG",
  },
  {
    eventId: "88.0023",
    eventName: "ADVENTURE HONEY BEE",
    code: "adventurehoneybee",
    menuId: "990",
    menuName: "Nexorng",
    url: "https://launch.nexorng.com/cards/adventurehoneybee/thumb-anim.webp",
    popular: false,
    sequence: 20,
    groupEventName: "Crash",
    companyName: "NEXORNG",
  },
  {
    eventId: "88.0028",
    eventName: "Kite Flyer",
    code: "kiteflyer",
    menuId: "990",
    menuName: "Nexorng",
    url: "https://launch.nexorng.com/cards/kiteflyer/thumb-anim.webp",
    popular: false,
    sequence: 20,
    groupEventName: "Arcade",
    companyName: "NEXORNG",
  },
  {
    eventId: "88.0097",
    eventName: "Baaz",
    code: "baaz",
    menuId: "990",
    menuName: "Nexorng",
    url: "https://launch.nexorng.com/cards/baaz/thumb-anim.webp",
    popular: false,
    sequence: 20,
    groupEventName: "Crash",
    companyName: "NEXORNG",
  },
  {
    eventId: "88.0100",
    eventName: "Domino Cascade",
    code: "dominocascade",
    menuId: "990",
    menuName: "Nexorng",
    url: "https://launch.nexorng.com/cards/dominocascade/thumb-anim.webp",
    popular: false,
    sequence: 20,
    groupEventName: "Crash",
    companyName: "NEXORNG",
  },
  {
    eventId: "88.0039",
    eventName: "Mini Spin",
    code: "minispin",
    menuId: "990",
    menuName: "Nexorng",
    url: "https://launch.nexorng.com/cards/minispin/thumb-anim.webp",
    popular: false,
    sequence: 20,
    groupEventName: "Roulette",
    companyName: "NEXORNG",
  },
  {
    eventId: "88.0080",
    eventName: "Teen Patti",
    code: "teenpatti",
    menuId: "990",
    menuName: "Nexorng",
    url: "https://launch.nexorng.com/cards/teenpatti/thumb-anim.webp",
    popular: false,
    sequence: 20,
    groupEventName: "Cards",
    companyName: "NEXORNG",
  },
  {
    eventId: "88.0081",
    eventName: "Lucky 7",
    code: "lucky7",
    menuId: "990",
    menuName: "Nexorng",
    url: "https://launch.nexorng.com/cards/lucky7/thumb-anim.webp",
    popular: false,
    sequence: 20,
    groupEventName: "Cards",
    companyName: "NEXORNG",
  },
  {
    eventId: "88.0083",
    eventName: "Dragon Tiger",
    code: "dragontiger",
    menuId: "990",
    menuName: "Nexorng",
    url: "https://launch.nexorng.com/cards/dragontiger/thumb-anim.webp",
    popular: false,
    sequence: 20,
    groupEventName: "Cards",
    companyName: "NEXORNG",
  },
  {
    eventId: "88.0102",
    eventName: "Lucky 0-9",
    code: "lucky09",
    menuId: "990",
    menuName: "Nexorng",
    url: "https://launch.nexorng.com/cards/lucky09/thumb-anim.webp",
    popular: false,
    sequence: 20,
    groupEventName: "Roulette",
    companyName: "NEXORNG",
  },
  {
    eventId: "88.0103",
    eventName: "Jhandi Munda",
    code: "jhandimunda",
    menuId: "990",
    menuName: "Nexorng",
    url: "https://launch.nexorng.com/cards/jhandimunda/thumb-anim.webp",
    popular: false,
    sequence: 20,
    groupEventName: "Dice",
    companyName: "NEXORNG",
  },
  {
    eventId: "88.0101",
    eventName: "Tiger Chase",
    code: "tigerchase",
    menuId: "990",
    menuName: "Nexorng",
    url: "https://launch.nexorng.com/cards/tigerchase/thumb-anim.webp",
    popular: false,
    sequence: 20,
    groupEventName: "Crash",
    companyName: "NEXORNG",
  },
  {
    eventId: "88.0104",
    eventName: "Heads & Tails",
    code: "headstails",
    menuId: "990",
    menuName: "Nexorng",
    url: "https://launch.nexorng.com/cards/headstails/thumb-anim.webp",
    popular: false,
    sequence: 20,
    groupEventName: "Dice",
    companyName: "NEXORNG",
  },
  {
    eventId: "88.0105",
    eventName: "Udta Teer",
    code: "udtateer",
    menuId: "990",
    menuName: "Nexorng",
    url: "https://launch.nexorng.com/cards/udtateer/thumb-anim.webp",
    popular: false,
    sequence: 20,
    groupEventName: "Crash",
    companyName: "NEXORNG",
  },
  {
    eventId: "88.0106",
    eventName: "Scooter Sawari",
    code: "scootersawari",
    menuId: "990",
    menuName: "Nexorng",
    url: "https://launch.nexorng.com/cards/scootersawari/thumb-anim.webp",
    popular: false,
    sequence: 20,
    groupEventName: "Crash",
    companyName: "NEXORNG",
  },
  {
    eventId: "88.0107",
    eventName: "Rail Rush",
    code: "railrush",
    menuId: "990",
    menuName: "Nexorng",
    url: "https://launch.nexorng.com/cards/railrush/thumb-anim.webp",
    popular: false,
    sequence: 20,
    groupEventName: "Crash",
    companyName: "NEXORNG",
  },
  {
    eventId: "88.0108",
    eventName: "Temple Escape",
    code: "templeescape",
    menuId: "990",
    menuName: "Nexorng",
    url: "https://launch.nexorng.com/cards/templeescape/thumb-anim.webp",
    popular: false,
    sequence: 20,
    groupEventName: "Crash",
    companyName: "NEXORNG",
  },
];

export const ALL_NEXORNG_GAMES = rawNexorngList
  .sort((a, b) => a.sequence - b.sequence)
  .map((item) => ({
    gameId: item.eventId,
    name: item.eventName,
    code: item.code,
    category: `CASINO/${String(item.groupEventName || "NEXORNG").toUpperCase()}`,
    groupEventName: item.groupEventName,
    companyName: item.companyName,
    menuId: item.menuId,
    menuName: item.menuName,
    popular: item.popular,
    sequence: item.sequence,
    url: item.url,
    images: [
      { type: "logo-round", url: item.url, _id: `${item.eventId}_rnd` },
      { type: "banner", url: item.url, _id: `${item.eventId}_bnr` },
      { type: "logo-square", url: item.url, _id: `${item.eventId}_sq` },
    ],
    _id: `nx_${item.eventId}`,
  }));

export const POPULAR_NEXORNG_GAMES = ALL_NEXORNG_GAMES.filter((g) => g.popular);

export const VIMAAN_NEXORNG_GAME = ALL_NEXORNG_GAMES.find(
  (g) => g.gameId === "88.0034",
);

export function getNexorngGameCode(gameId) {
  if (!gameId) return "vimaanlive";
  const idStr = String(gameId).trim();
  return (
    NEXORNG_GAME_CODES[idStr] ||
    ALL_NEXORNG_GAMES.find((g) => g.gameId === idStr || g.code === idStr)?.code ||
    idStr
  );
}
