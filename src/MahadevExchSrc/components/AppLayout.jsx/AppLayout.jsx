import { Outlet, useLocation } from "react-router-dom";
import Header from "../Header";
import Footer from "../footer/Footer";
import BottomNav from "../BottomNav";
import { useEffect } from "react";
import {
  subscribeToAuraEventsData,
  subscribeToGreyhoundMatchesData,
  subscribeToHorseMatchesData,
  subscribeToJoinMyBets,
  subscribeToJoinProfileRoom,
  subscribeToKabaddiMatchesData,
} from "../../../socketClient";
import { getUserId } from "../../../utils/helper/commonSelectors";
import { useSelector } from "react-redux";

const AppLayout = () => {
  const location = useLocation();
  const currentUserId = useSelector(getUserId());
  const hideLayoutRoutes = ["/sport/profile"];
  const hideLayout = hideLayoutRoutes.includes(location.pathname);

    useEffect(() => {
    if (currentUserId) {
      subscribeToJoinProfileRoom(currentUserId);
      subscribeToJoinMyBets(currentUserId);
    }
  }, [currentUserId]);

  const hideFooterRoutes = [
    "/casino-games",
    "/casino/",
    "/sports",
    "/full-market",
    "/ballByBall",
    "/ball-by-ball",
    "/balance-overview",
    "/bet-history",
    "/myAccount/bank-transfer",
    "/profit-loss-report",
    "/account-statement",
    "/change-password",
    "/activityLog",
    "/horseRacing",
    "/horse-market",
    "/greyhoundRacing",
    "/greyhound-market",
  ];

  const hideFooter = hideFooterRoutes.some((route) =>
    location.pathname.startsWith(route),
  );

  useEffect(() => {
    const unsubs = [
      subscribeToAuraEventsData({ sportId: 4 }),
      subscribeToAuraEventsData({ sportId: 1 }),
      subscribeToAuraEventsData({ sportId: 2 }),
      subscribeToAuraEventsData({ sportId: 7 }),
      subscribeToAuraEventsData({ sportId: 4339 }),
      subscribeToAuraEventsData({ sportId: 8 }),
      subscribeToKabaddiMatchesData(),
      subscribeToGreyhoundMatchesData(),
      subscribeToHorseMatchesData(),
    ];

    return () => {
      unsubs.forEach((unsub) => {
        if (typeof unsub === "function") unsub();
      });
    };
  }, []);



  return (
    <>
      {!hideLayout && <Header />}
      {!hideLayout && <div className="pt-[42px]" />}

      <main style={{ minHeight: "80vh" }}>
        <Outlet />
      </main>

      {!hideLayout && !hideFooter && <Footer />}
      <BottomNav />
    </>
  );
};

export default AppLayout;
