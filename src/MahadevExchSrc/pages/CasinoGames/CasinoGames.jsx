import { useState } from "react";
import BannerSlider, { GAME_PROMO_BANNERS } from "../../components/BannerSlider";
import IceCasinoIcon from "../../components/icons/IceCasinoIcon";
import LiveCasinoIcon from "../../components/icons/LiveCasinoIcon";
import SlotsIcon from "../../components/icons/SlotsIcon";

import LiveCasinoPage from "./LiveCasinoGames";

const CasinoGames = () => {
  const [activeTab, setActiveTab] = useState("all");

  const tabs = [
    { id: "nexorng", name: "Nexorng", icon: SlotsIcon },
    { id: "live", name: "Universe Live", icon: LiveCasinoIcon },
    { id: "original", name: "Universe Original", icon: IceCasinoIcon },
  ];

  return (
    <div className="bg-[#1a1a1a] min-h-screen pb-20 -mt-1 w-full overflow-x-hidden">
      <div className="max-w-[1200px] mx-auto w-full">
      <BannerSlider images={GAME_PROMO_BANNERS} />

      {/* TABS */}
      <div className="grid grid-cols-3 gap-2 sm:gap-2.5 px-3 mt-4">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isSelected = activeTab === tab.id;

          return (
            <div
              key={tab.id}
              onClick={() => setActiveTab(isSelected ? "all" : tab.id)}
              className={`h-[84px] sm:h-[100px] border border-[rgba(255,255,255,0.2)]
              rounded-[10px] flex flex-col justify-center items-center cursor-pointer transition px-1
              ${isSelected ? "bg-[#343434] border-white/50" : "bg-[#272727]"}`}
            >
              <Icon className="text-white mb-1 w-8 h-8 sm:w-10 sm:h-10" />

              <p className="text-[10.5px] sm:text-[12px] text-center px-1 font-bold uppercase text-white leading-tight truncate max-w-full">
                {tab.name}
              </p>
            </div>
          );
        })}
      </div>

      {/* TAB CONTENT */}
      <div className="mt-4">
        <LiveCasinoPage tab={activeTab} onTabChange={setActiveTab} />
      </div>
      </div>
    </div>
  );
};

export default CasinoGames;
