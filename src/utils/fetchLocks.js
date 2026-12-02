import API from "../api/axios";
import { setMatchLocks } from "../redux/slices/lockSlice";
import store from "../redux/store";

const LOCKS_CACHE_TTL_MS = 30 * 1000;
let lastLocksFetchTs = 0;
let lastLocksDomainId = null;
let inflightLocksPromise = null;

export const fetchLocksApi = async (force = false) => {
  const domainId = store.getState()?.site?.siteDetails?._id || "";
  const now = Date.now();

  if (
    !force &&
    lastLocksDomainId === domainId &&
    now - lastLocksFetchTs < LOCKS_CACHE_TTL_MS
  ) {
    return store.getState()?.locks?.matchLocks || {};
  }

  if (inflightLocksPromise && lastLocksDomainId === domainId) {
    return inflightLocksPromise;
  }

  lastLocksDomainId = domainId;
  inflightLocksPromise = (async () => {
    try {
      const finalLockMap = {};

      const res = await API.get(
        `/api/v1/match-lock/list?domainId=${domainId}`
      ).catch(() => null);

      const data = res?.data;
      const locksArray = Array.isArray(data?.data)
        ? data.data
        : data?.data
          ? [data.data]
          : [];

      locksArray.forEach((item) => {
        if (item.matchId && item.isMatchLocked) {
          finalLockMap[item.matchId] = true;
        }
      });

      lastLocksFetchTs = Date.now();
      store.dispatch(setMatchLocks(finalLockMap));

      return finalLockMap;
    } catch (err) {
      console.error("Failed to fetch locks:", err);
      store.dispatch(setMatchLocks({}));
      return {};
    } finally {
      inflightLocksPromise = null;
    }
  })();

  return inflightLocksPromise;
};
