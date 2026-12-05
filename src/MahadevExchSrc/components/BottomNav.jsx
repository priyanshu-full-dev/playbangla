import { NavLink, useNavigate } from "react-router-dom";
import { useState } from "react";

import HomeInplayIcon from "./icons/HomeInplayIcon";
import HomeIcon from "./icons/HomeIcon";
import CasinoIcon from "./icons/CasinoIcon";
import OpenBetsIcon from "./icons/OpenBetsIcon";
import ProfileIcon from "./icons/ProfileIcon";
import OpenBets from "./OpenBets";

import { getUserId } from "../../utils/helper/commonSelectors";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import { t } from "../utils/language";

const BottomNav = () => {
  const [showPopup, setShowPopup] = useState(false);
  const currentUserId = useSelector(getUserId());
  const navigate = useNavigate();

const navItems = [
  { path: "/", label: t("Home", "হোম"), icon: HomeIcon },
  { path: "/casino-games", label: t("Casino", "ক্যাসিনো"), icon: CasinoIcon },
  { path: "/sports/cricket/inplay", label: t("Live", "লাইভ"), icon: HomeInplayIcon },
  {
    path: "/open-bets",
    label: t("Open Bets", "খোলা বাজি"),
    icon: OpenBetsIcon,
    isPopup: true,
  },
  { path: "/sport/profile", label: t("Account", "অ্যাকাউন্ট"), icon: ProfileIcon },
];

  return (
    <>
      {/* Bottom Nav */}
      <div className="fixed bottom-0 left-0 w-full z-[999] min-h-[64px] bg-[#1a1a1a] shadow-[0_-3px_5px_rgba(0,0,0,0.5)]">
        <div className="max-w-[1200px] mx-auto w-full flex">
        {navItems.map((item, index) => {
          const Icon = item.icon;


          if (item.isPopup) {
            const isActive = showPopup;

            return (
              <div
                key={index}
                onClick={() => setShowPopup(true)}
                className="flex-1 cursor-pointer"
              >
                <div
                  className={`flex flex-col items-center justify-center pt-2 pb-1 transition-all border-b-[3px]
                  ${
                    isActive
                      ? "text-white border-white"
                      : "text-gray-400 border-transparent"
                  }`}
                >
                  <Icon color={isActive ? "#ffffff" : "#9ca3af"} />
                  <span className="text-[9.5px] font-bold mt-1">
                    {item.label}
                  </span>
                </div>
              </div>
            );
          }


          if (item.path === "/sport/profile") {
            return (
              <NavLink
                key={index}
                to={currentUserId ? item.path : "#"}
                onClick={(e) => {
                  if (!currentUserId) {
                    e.preventDefault();
                    toast.error("Please login first");
                  }
                }}
                className="flex-1"
              >
                {({ isActive }) => {
                  const finalActive =
                    !showPopup &&
                    isActive &&
                    (item.path !== "/sport/profile" || currentUserId);

                  return (
                    <div
                      className={`flex flex-col items-center justify-center pt-2 pb-1 transition-all border-b-[3px]
        ${
          finalActive
            ? "text-white border-white"
            : "text-gray-400 border-transparent"
        }`}
                    >
                      <Icon color={finalActive ? "#ffffff" : "#9ca3af"} />
                      <span className="text-[9.5px] font-bold mt-1">
                        {item.label}
                      </span>
                    </div>
                  );
                }}
              </NavLink>
            );
          }


          return (
            <NavLink key={index} to={item.path} className="flex-1">
              {({ isActive }) => {
                const finalActive = !showPopup && isActive;

                return (
                  <div
                    className={`flex flex-col items-center justify-center pt-2 pb-1 transition-all border-b-[3px]
                    ${
                      finalActive
                        ? "text-white border-white"
                        : "text-gray-400 border-transparent"
                    }`}
                  >
                    <Icon color={finalActive ? "#ffffff" : "#9ca3af"} />
                    <span className="text-[9.5px] font-bold mt-1">
                      {item.label}
                    </span>
                  </div>
                );
              }}
            </NavLink>
          );
        })}
        </div>
      </div>


      {showPopup && <OpenBets onClose={() => setShowPopup(false)} />}
    </>
  );
};

export default BottomNav;
