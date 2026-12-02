export const unwrapCardValue = (entry) => {
  if (entry === undefined || entry === null) return "0";
  if (typeof entry === "string" || typeof entry === "number") {
    const clean = String(entry).trim();
    return clean || "0";
  }
  if (Array.isArray(entry)) {
    return unwrapCardValue(entry[0]);
  }
  if (typeof entry === "object") {
    const candidate =
      entry.card_1 ??
      entry.card ??
      entry.value ??
      entry.code ??
      Object.values(entry)[0];
    return unwrapCardValue(candidate);
  }
  return "0";
};

export const isPlaceholderCard = (value) => {
  if (value === undefined || value === null) return true;
  const clean = String(value).trim().toLowerCase();
  return (
    !clean ||
    clean === "0" ||
    clean === "1" ||
    clean === "null" ||
    clean === "undefined"
  );
};

export const extractCasinoWarCards = (diamondData = {}, data = {}) => {
  const cardsSource =
    diamondData?.cardsArr ??
    diamondData?.cards ??
    data?.cardsArr ??
    data?.cards ??
    null;

  const t1Row = Array.isArray(diamondData?.t1)
    ? diamondData.t1[0]
    : Array.isArray(data?.t1)
      ? data.t1[0]
      : null;

  let dealer = "0";
  let players = ["0", "0", "0", "0", "0", "0"];

  if (typeof cardsSource === "string") {
    const parts = cardsSource.split(",").map((s) => s.trim());
    players = [0, 1, 2, 3, 4, 5].map((i) => parts[i] || "0");
    dealer = parts[6] || "0";
  } else if (Array.isArray(cardsSource)) {
    players = [0, 1, 2, 3, 4, 5].map((i) => unwrapCardValue(cardsSource[i]));
    dealer = unwrapCardValue(cardsSource[6]);
  } else if (cardsSource && typeof cardsSource === "object") {
    const entries = Object.entries(cardsSource);
    const findKeyValue = (patterns, targetEntries = entries) => {
      for (const p of patterns) {
        const found = targetEntries.find(([k]) => p.test(k.trim()));
        if (found) return unwrapCardValue(found[1]);
      }
      return null;
    };

    dealer =
      findKeyValue([/^dealer$/i, /^c7$/i, /^card_?7$/i, /^d$/i, /^7$/]) || "0";

    // Handle Casino War 99.0027 structure: cardsArr.PLAYER = { card_1..card_6 } (or PLAYERS / CARDS)
    const nestedPlayerGroup =
      cardsSource.PLAYER ??
      cardsSource.PLAYERS ??
      cardsSource.CARDS ??
      cardsSource.player ??
      cardsSource.players ??
      null;

    if (Array.isArray(nestedPlayerGroup)) {
      players = [0, 1, 2, 3, 4, 5].map((i) =>
        unwrapCardValue(nestedPlayerGroup[i])
      );
      if (isPlaceholderCard(dealer) && nestedPlayerGroup[6]) {
        dealer = unwrapCardValue(nestedPlayerGroup[6]);
      }
    } else if (nestedPlayerGroup && typeof nestedPlayerGroup === "object") {
      const groupEntries = Object.entries(nestedPlayerGroup);
      players = [1, 2, 3, 4, 5, 6].map((num) => {
        return (
          findKeyValue(
            [
              new RegExp(`^card_?${num}$`, "i"),
              new RegExp(`^c${num}$`, "i"),
              new RegExp(`^p[\\s_-]*${num}$`, "i"),
              new RegExp(`^player[\\s_-]*${num}$`, "i"),
              new RegExp(`^${num}$`),
            ],
            groupEntries
          ) || "0"
        );
      });
      if (isPlaceholderCard(dealer)) {
        const dVal = findKeyValue(
          [/^dealer$/i, /^card_?7$/i, /^c7$/i, /^7$/],
          groupEntries
        );
        if (dVal) dealer = dVal;
      }
    }

    // Fill any remaining slots from top-level PLAYER_1..6 / WINNER_1..6 / C1..C6 keys
    players = players.map((curVal, idx) => {
      if (!isPlaceholderCard(curVal)) return curVal;
      const num = idx + 1;
      return (
        findKeyValue([
          new RegExp(`^player[\\s_-]*${num}$`, "i"),
          new RegExp(`^winner[\\s_-]*${num}$`, "i"),
          new RegExp(`^seat[\\s_-]*${num}$`, "i"),
          new RegExp(`^p[\\s_-]*${num}$`, "i"),
          new RegExp(`^hand[\\s_-]*${num}$`, "i"),
          new RegExp(`^c${num}$`, "i"),
          new RegExp(`^card_?${num}$`, "i"),
          new RegExp(`^${num}$`),
        ]) || curVal
      );
    });
  }

  if (t1Row && typeof t1Row === "object") {
    players = players.map((val, idx) =>
      isPlaceholderCard(val) && t1Row[`C${idx + 1}`]
        ? unwrapCardValue(t1Row[`C${idx + 1}`])
        : val
    );
    if (isPlaceholderCard(dealer) && (t1Row.C7 || t1Row.dealer)) {
      dealer = unwrapCardValue(t1Row.C7 || t1Row.dealer);
    }
  }

  return { dealer, players };
};
