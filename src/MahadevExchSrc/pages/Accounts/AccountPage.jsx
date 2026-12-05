import { IoChevronBack, IoNotifications } from "react-icons/io5";
import { FaCircleUser } from "react-icons/fa6";
import { resetApp } from "../../../redux/appReset";
import { resetBetSettings } from "../../../redux/slices/betSettingsSlice";
import { logout, revertUser } from "../../../redux/slices/userSlice";
import { revertAccount } from "../../../redux/slices/accountSlice";
import { persistor } from "../../../redux/store";
import { setUserOffline } from "../../../socketClient";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { t } from "../../utils/language";

const AccountPage = () => {
  const getPlColor = () => {
    if (Pl > 0) return "text-green-600";
    if (Pl < 0) return "text-red-600";
    return "text-black";
  };

  const userData = useSelector((state) => state?.user?.userData) || {};
  const dispatch = useDispatch();
  const navigate = useNavigate();
const menuItems = [
  { label: t("Deposit & Withdrawal", "ডিপোজিট ও উত্তোলন"), path: "/balance-overview" },
  { label: t("Unsettled Bet", "অসম্পূর্ণ বাজি"), path: "/unsettled-bet" },
  { label: t("Bet History", "বাজির ইতিহাস"), path: "/bet-history" },
  { label: t("Bank Transfer", "ব্যাংক ট্রান্সফার"), path: "/myAccount/bank-transfer" },
  { label: t("Profit & Loss", "লাভ ও ক্ষতি"), path: "/profit-loss-report" },
  { label: t("Activity Log", "অ্যাক্টিভিটি লগ"), path: "/activityLog" },
  { label: t("Account Statement", "অ্যাকাউন্ট স্টেটমেন্ট"), path: "/account-statement" },
  { label: t("Account Settings", "অ্যাকাউন্ট সেটিংস"), path: "/change-password" },
];

  const exposure = Number(userData?.exposure || 0);

  const availableBalance = Number((userData?.availableBalance || 0) - exposure);

  const Pl = Number(
    (userData?.availableBalance || 0) - (userData?.creditReference || 0),
  );

const balanceList = [
  {
    label: t("Available Balance", "উপলব্ধ ব্যালেন্স"),
    value: availableBalance.toFixed(2),
    color: "text-black",
  },
  {
    label: t("Wallet Balance", "ওয়ালেট ব্যালেন্স"),
    value: Number(userData?.bonusBalance || 0).toFixed(2),
    color: "text-black",
  },
  {
    label: t("Profit/Loss", "লাভ/ক্ষতি"),
    value: Pl.toFixed(2),
    color: getPlColor(),
  },
  {
    label: t("Exposure", "এক্সপোজার"),
    value: exposure.toFixed(2),
    color: "text-red-600",
  },
];

  const handleLogout = (e) => {
    e.preventDefault();

    try {
      const uid = userData?._id || userData?.userId || userData?.id;
      if (uid && uid !== "Demo") {
        setUserOffline(uid);
      }
    } catch {
      // ignore
    }

    dispatch(logout());
    dispatch(revertUser());
    dispatch(revertAccount());
    dispatch(resetApp());
    dispatch(resetBetSettings());

    try {
      localStorage.removeItem("isLoggedIn");
      localStorage.removeItem("token");
      localStorage.removeItem("userId");
      localStorage.removeItem("userData");
      localStorage.removeItem("userdata");
      localStorage.removeItem("loginExpiryAt");
      localStorage.removeItem("loggedInType");
      sessionStorage.clear();
      persistor?.purge?.();
    } catch {
      // ignore
    }

    navigate("/");

    setTimeout(() => {
      window.location.reload();
    }, 100);
  };

  return (
    <div className="min-h-screen bg-[white] mb-[80px]">
      {/* HEADER */}
      <div className="bg-[#00723B] text-white flex items-center justify-between px-2 py-2.5">
        <div
          onClick={() => navigate(-1)}
          className="flex items-center gap-1 font-bold text-[14px]"
        >
          <IoChevronBack size={20} />
          {t("Back", "ফিরে যান")}
        </div>

        <IoNotifications size={17} />
      </div>

      <div className="max-w-[900px] mx-auto w-full pb-6">
        {/* USER CARD */}
        <div className="bg-[#00723B] m-4 text-white flex items-center justify-between p-2 px-2.5 rounded-md mb-4">
          <h2 className="font-bold text-[16px] notranslate" translate="yes">{userData?.userName}</h2>

          <FaCircleUser size={28} />
        </div>

        {/* BALANCE LIST */}
        <div className="bg-white  overflow-hidden  border-t border-[#00000033]">
          {balanceList.map((item, index) => (
            <div
              key={index}
              className={`flex text-black text-[14px] justify-between px-7 py-2 
               border-b border-[#00000033]
              `}
            >
              <span className="font-semibold text-[#212529]">{item.label}</span>
              <span className={`font-bold text-[16px] ${item.color}`}>
                {item.value}
              </span>
            </div>
          ))}
        </div>

        {/* MENU BUTTONS */}
        <div className="space-y-2.5 mx-4">
          {menuItems.map((item, index) => (
            <button
              key={index}
              onClick={() => navigate(item.path)}
              className="w-full text-[14px] border border-[#000] bg-white py-2 rounded-xl font-bold"
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* LOGOUT BUTTON */}
        <div className="mt-4 flex justify-center px-4">
          <button
            onClick={handleLogout}
            className="bg-[#ff0000] text-[16px] text-white font-bold py-2.5 rounded-[8px] w-full sm:w-[75%] max-w-md"
          >
            {t("Logout", "লগআউট")}
          </button>
        </div>
      </div>
    </div>
  );
};

export default AccountPage;
