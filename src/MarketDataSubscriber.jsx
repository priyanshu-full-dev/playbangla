import { useEffect } from "react";
import { subscribeToAuraOddsData } from "./socketClient";

const MarketDataSubscriber = ({ eventType, eventId }) => {
  useEffect(() => {
    if (!eventType || !eventId) return undefined;
    return subscribeToAuraOddsData({
      sportId: eventType,
      exEventId: eventId,
    });
  }, [eventType, eventId]);

  return null;
};

export default MarketDataSubscriber;
