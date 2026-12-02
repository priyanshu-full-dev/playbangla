import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  FaEye,
  FaEyeSlash,
  FaWhatsapp,
  FaFacebookF,
  FaInstagram,
} from "react-icons/fa";
import {
  IoPaperPlane,
  IoCloseSharp,
  IoChevronBackSharp,
} from "react-icons/io5";

import { useSelector } from "react-redux";
import { selectDomainID, selectSite, selectSiteLogo } from "../../utils/helper/commonSelectors";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { getSitesByDomain, SendOtp, signUp } from "../../api";
import { generatePresignedUrl } from "../../utils/helper/generatePresignedUrl";
import { t } from "../utils/language";

const SignupModal = ({ onClose }) => {
  const navigate = useNavigate();
  const siteDetails = useSelector(selectSite());
  const siteData = useSelector(selectSite());
  const reduxDomainId = useSelector(selectDomainID());
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [params, setParams] = useState({});
  const siteLogo = useSelector(selectSiteLogo());
  const [step, setStep] = useState("signup");
  const [otp, setOtp] = useState("");

  const [formData, setFormData] = useState({
    mobile: "",
    userName: "",
    name: "",
    password: "",
    confirmPassword: "",
    x_panel_type: "user",
    commission: 0,
    openingBalance: 0,
    availableBalance: 0,
    creditReference: 0,
    partnership: 0,
    currency: "INR",
    exposureLimit: 200000,
    exposure: 0,
    createdBy: "",
    referredBy: "",
    deviceIp: "0.0.0",
    role: "",
    domain: "",
    ownerDomainId: "",
    otp: "",
    isSignupUser: true,
    layout: "asianexchange",
    siteID: "",
  });

  const [form, setForm] = useState({
    country: "BD (+880)",
    phone: "",
    username: "",
    password: "",
    confirmPassword: "",
    signupCode: "",
  });

  const [errors, setErrors] = useState({});

  // ---------------- referral ----------------

  useEffect(() => {
    const queryParams = new URLSearchParams(window.location.search);
    const referral =
      queryParams.get("reffrel") || queryParams.get("referral");

    if (referral) {
      setParams({ referral });
      document.cookie = `referral=${referral}; path=/`;
    } else {
      const match = document.cookie.match(/(^| )referral=([^;]+)/);
      if (match) {
        setParams({ referral: match[2] });
      }
    }
  }, []);

  // ---------------- site details ----------------

  useEffect(() => {
    const fetchSiteDetails = async () => {
      try {
        const envDomain = import.meta.env.VITE_SITE_DOMAIN;
        const domainName =
          envDomain ||
          (window.location.host.includes("localhost") ||
          window.location.host.includes("127.0.0.1") ||
          window.location.host.endsWith(".vercel.app")
            ? "asianexchange.club"
            : window.location.host);
        const response = await getSitesByDomain(domainName);
        const rawSite = response?.data || {};
        const fetchedDetails = rawSite?.siteDetails || rawSite;

        setFormData((prev) => ({
          ...prev,
          createdBy:
            rawSite?.createdBy?._id ||
            fetchedDetails?.createdBy?._id ||
            fetchedDetails?.createrId ||
            siteDetails?.createdBy?._id ||
            "6a8d85907a10e78fbbcd5cee",
          role:
            rawSite?.userRoleId ||
            fetchedDetails?.userRoleId ||
            siteDetails?.userRoleId ||
            "6a8553b2e180c5acfc1e3fc3",
          domain:
            fetchedDetails?.domainDetails?._id ||
            (typeof fetchedDetails?.domainDetails === "string"
              ? fetchedDetails.domainDetails
              : "") ||
            reduxDomainId ||
            "6a85553b526a2dbeb187f070",
          ownerDomainId:
            fetchedDetails?.admindomainName?._id ||
            (typeof fetchedDetails?.admindomainName === "string"
              ? fetchedDetails.admindomainName
              : "") ||
            siteDetails?.admindomainName?._id ||
            "6a85553b526a2dbeb187f071",
          siteID:
            fetchedDetails?._id ||
            rawSite?._id ||
            siteDetails?._id ||
            "6a859c4209b8c3333c187921",
          layout:
            fetchedDetails?.layout ||
            siteDetails?.layout ||
            "asianexchange",
          ...(params.referral && {
            referredBy: params.referral,
            referralKey: params.referral,
          }),
        }));
      } catch (error) {
        console.error("Failed to fetch site details:", error);
      }
    };

    fetchSiteDetails();
  }, [params.referral, reduxDomainId, siteDetails]);

  // ---------------- siteID fix ----------------

  useEffect(() => {
    if (siteDetails?._id) {
      setFormData((prev) => ({
        ...prev,
        siteID: siteDetails._id,
      }));
    }
  }, [siteDetails]);

  // ---------------- input change ----------------

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm({
      ...form,
      [name]: value,
    });

    if (name === "username") {
      setFormData((prev) => ({
        ...prev,
        userName: value,
        name: value,
      }));
    }

    if (name === "password") {
      setFormData((prev) => ({
        ...prev,
        password: value,
      }));
    }

    if (name === "confirmPassword") {
      setFormData((prev) => ({
        ...prev,
        confirmPassword: value,
      }));
    }

    setErrors({
      ...errors,
      [name]: "",
    });
  };

  // ---------------- phone ----------------

  const handlePhoneChange = (e) => {
    const value = e.target.value.replace(/\D/g, "").slice(0, 10);

    setForm({
      ...form,
      phone: value,
    });

    setFormData((prev) => ({
      ...prev,
      mobile: value,
      userName: value,
      name: value,
    }));
  };

  // ---------------- password validation ----------------

  const validatePassword = (password) => {
    const strongPasswordRegex =
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[A-Za-z\d@]{6,}$/;

    const hasInvalidSpecialChar = /[^A-Za-z\d@]/.test(password);

    if (!strongPasswordRegex.test(password) || hasInvalidSpecialChar) {
      const msg = "Use 6+ chars: uppercase, lowercase, number, '@' optional.";
      setPasswordError(msg);
      return msg;
    } else {
      setPasswordError("");
      return "";
    }
  };

  // ---------------- validation ----------------

  const validate = () => {
    const newErrors = {};

    const cleanDigits = form.phone.replace(/\D/g, "");
    if (!cleanDigits) {
      newErrors.phone = "Phone No is mandatory";
    } else if (cleanDigits.length < 10) {
      newErrors.phone = "Phone number must be 10 digits";
    }

    if (!form.username.trim()) {
      newErrors.username = "User Name is mandatory";
    }

    if (!form.password.trim()) {
      newErrors.password = "Password is mandatory";
    } else {
      const pwdErr = validatePassword(form.password);
      if (pwdErr) {
        newErrors.password = pwdErr;
      }
    }

    if (!form.confirmPassword.trim()) {
      newErrors.confirmPassword = "Confirm Password is mandatory";
    }

    if (form.password !== form.confirmPassword) {
      newErrors.confirmPassword = "Passwords do not match";
    }

    setErrors(newErrors);

    return {
      isValid: Object.keys(newErrors).length === 0,
      firstError: Object.values(newErrors)[0] || "",
    };
  };

  // ---------------- send OTP (step 1) ----------------

  const handleSubmit = async () => {
    const { isValid, firstError } = validate();
    if (!isValid) {
      if (firstError) toast.error(firstError);
      return;
    }

    const domainId = formData.domain;
    const createdBy = formData.createdBy;
    const role = formData.role;

    if (!domainId || !createdBy || !role) {
      toast.error("Site configuration is loading, please wait 2 seconds...");
      return;
    }

    setIsLoading(true);

    try {
      const cleanPhone = form.phone.replace(/\D/g, "").slice(-10);
      const res = await SendOtp({ mobile: cleanPhone });

      const otpOk =
        res?.success &&
        res?.data?.success !== false &&
        !res?.data?.error;

      if (otpOk) {
        toast.success(res?.data?.message || "OTP sent successfully");
        setOtp("");
        setStep("otp");
      } else {
        toast.error(
          res?.data?.message ||
            res?.data?.error ||
            "Failed to send OTP",
        );
      }
    } catch (err) {
      toast.error(
        err?.response?.data?.message || "Error sending OTP. Please try again.",
      );
      console.log(err);
    } finally {
      setIsLoading(false);
    }
  };

  // ---------------- confirm OTP & register (step 2) ----------------

  const handleConfirmOtp = async () => {
    const cleanOtp = String(otp || "").trim();
    if (!cleanOtp) {
      toast.error("Please enter OTP");
      return;
    }

    setIsLoading(true);

    try {
      const cleanPhone = form.phone.replace(/\D/g, "").slice(-10);
      const chosenUsername = form.username.trim() || cleanPhone;
      const referralCode = form.signupCode.trim() || params.referral || "";
      const payload = {
        ...formData,
        mobile: cleanPhone,
        userName: chosenUsername,
        name: chosenUsername,
        password: form.password.trim(),
        confirmPassword: form.confirmPassword.trim(),
        otp: cleanOtp,
        ...(referralCode ? { referralKey: referralCode, referredBy: referralCode } : {}),
      };

      const response = await signUp(payload);

      const isSignupOk =
        response?.success &&
        response?.data?.success !== false &&
        !response?.data?.error;

      if (
        isSignupOk ||
        response?.data?.message === "User created successfully"
      ) {
        toast.success(
          response?.data?.message ||
            t("Registration Successful", "নিবন্ধন সফল হয়েছে"),
        );
        onClose();
        navigate("/");
      } else {
        toast.error(
          response?.data?.message ||
            response?.data?.error ||
            response?.message ||
            "Signup failed",
        );
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || "Signup failed");
      console.log(err);
    } finally {
      setIsLoading(false);
    }
  };

  const [logoUrl, setLogoUrl] = useState(null);

  useEffect(() => {
    const fetchAssets = async () => {
      try {
        const cachedLogo = localStorage.getItem("siteLogoUrl");
        const cachedLogoKey = localStorage.getItem("siteLogoKey");

        if (cachedLogo && cachedLogoKey === siteLogo) {
          setLogoUrl(cachedLogo);
        } else if (siteLogo) {
          const logoPresigned = await generatePresignedUrl(siteLogo);
          setLogoUrl(logoPresigned);
          localStorage.setItem("siteLogoUrl", logoPresigned);
          localStorage.setItem("siteLogoKey", siteLogo);
        }
      } catch (error) {
        console.error("Error fetching site assets:", error);
      }
    };

    if (siteLogo) {
      fetchAssets();
    }
  }, [siteLogo]);

  const modal = (
    <div className="fixed inset-0 z-[999999] flex items-center justify-center px-2">
      {/* Overlay */}
      <div onClick={onClose} className="absolute inset-0 bg-black/80 z-[1]" />

      <div className="relative z-[2] w-full md:w-[420px] modal-open">
        {step === "otp" && (
          <button
            onClick={() => setStep("signup")}
            className="absolute font-bold h-[50px] left-0 top-[-29px] bg-[#2c2c2c] text-white text-[12px] px-2 rounded-[10px]"
          >
            <div className="flex items-center gap-2 -mt-5">
              <IoChevronBackSharp size={18} />
            </div>
          </button>
        )}

        {/* Close */}
        <button
          onClick={onClose}
          className="absolute font-bold h-[50px] right-0 top-[-29px] bg-[#2c2c2c] text-white text-[12px] px-4 rounded-[10px]"
        >
          <div className="flex items-center gap-2 -mt-5">
            <span>{t("Close", "বন্ধ করুন")}</span>
            <IoCloseSharp size={18} />
          </div>
        </button>

        <div className="relative bg-[#1a1a1a] w-full md:w-[420px] rounded-[10px] p-4 px-6 shadow-xl">
          {/* Logo */}
          <div className="flex justify-center mb-6">
            <img src={logoUrl} className="h-[26px]" alt="logo" />
          </div>

          {step === "signup" && (
            <>
              {/* Phone */}
              <div className="flex gap-3 mb-1">
                <input
                  name="country"
                  value={form.country}
                  onChange={handleChange}
                  className="w-[120px] bg-transparent border border-white rounded-[8px] px-3 py-1.5 text-[12px] text-white"
                />

                <input
                  name="phone"
                  value={form.phone}
                  onChange={handlePhoneChange}
                  placeholder={t("Phone Number", "ফোন নম্বর")}
                  className="flex-1 bg-transparent border border-white rounded-[8px] px-3 py-1.5 text-[12px] text-white"
                />
              </div>

              <div className="text-[red] text-[11px] min-h-[13px]">
                <p className="!mb-1">{errors.phone}</p>
              </div>

              {/* Username */}
              <input
                name="username"
                value={form.username}
                onChange={handleChange}
                placeholder={t("Username", "ইউজারনেম")}
                className="w-full mb-1 bg-transparent border border-white rounded-[8px] px-3 py-1.5 text-[12px] text-white"
              />

              <div className="text-[red] text-[11px] min-h-[13px]">
                <p className="!mb-1">{errors.username}</p>
              </div>

              {/* Password */}
              <div className="relative mb-1">
                <input
                  type={showPass ? "text" : "password"}
                  name="password"
                  value={form.password}
                  onChange={(e) => {
                    handleChange(e);
                    validatePassword(e.target.value);
                  }}
                  placeholder={t("Password", "পাসওয়ার্ড")}
                  className="w-full bg-transparent border border-white rounded-[8px] px-3 py-1.5 text-[12px] text-white"
                />

                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-[6px] text-white"
                >
                  {showPass ? <FaEyeSlash /> : <FaEye />}
                </button>
              </div>

              <div className="text-[red] text-[11px] min-h-[13px]">
                <p className="!mb-1">{errors.password || passwordError}</p>
              </div>

              {/* Confirm Password */}
              <div className="relative mb-1">
                <input
                  type={showConfirm ? "text" : "password"}
                  name="confirmPassword"
                  value={form.confirmPassword}
                  onChange={handleChange}
                  placeholder={t("Confirm Password", "পাসওয়ার্ড নিশ্চিত করুন")}
                  className="w-full bg-transparent border border-white rounded-[8px] px-3 py-1.5 text-[12px] text-white"
                />

                <button
                  type="button"
                  onClick={() => setShowConfirm(!showConfirm)}
                  className="absolute right-3 top-[6px] text-white"
                >
                  {showConfirm ? <FaEyeSlash /> : <FaEye />}
                </button>
              </div>

              <div className="text-[red] text-[11px] min-h-[13px]">
                <p className="!mb-1">{errors.confirmPassword}</p>
              </div>

              {/* Signup Code */}
              <input
                name="signupCode"
                value={form.signupCode}
                onChange={handleChange}
                placeholder={t("Enter Signup Code (Optional)", "সাইনআপ কোড লিখুন (ঐচ্ছিক)")}
                className="w-full mb-4 bg-transparent border border-white rounded-[8px] px-3 py-1.5 text-[12px] text-white"
              />

              {/* Terms */}
              <p className="text-white text-[10px] mb-2">
                {t(
                  "'By clicking 'Sign Up', you confirm that you are of legal age in your country and accept the terms of playbangla777.com.",
                  "'সাইন আপ' বোতামে ক্লিক করে আপনি নিশ্চিত করছেন যে আপনি আপনার দেশের প্রাপ্তবয়স্ক বয়সে পৌঁছেছেন এবং playbangla777.com-এর শর্তাবলী মেনে নিচ্ছেন।"
                )}
              </p>

              {/* Signup */}
              <button
                type="button"
                onClick={handleSubmit}
                disabled={isLoading}
                className="w-full bg-white text-black font-extrabold py-2 text-[14px] rounded-[8px] mb-1 disabled:opacity-60"
              >
                {isLoading ? t("Sending OTP...", "ওটিপি পাঠানো হচ্ছে...") : t("Sign Up", "সাইন আপ")}
              </button>

              <p className="text-center text-[14px] font-extrabold text-white mb-1">
                {t("OR", "অথবা")}
              </p>

              {/* WhatsApp */}
              <a
                href={`https://wa.me/${siteData?.whatsappSupport}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center justify-center gap-3 bg-green-500 py-2 text-[14px] rounded-[8px] text-white font-extrabold mb-6"
              >
                <FaWhatsapp size={22} />
                {t("Get ID on WhatsApp", "হোয়াটসঅ্যাপে আইডি নিন")}
              </a>

              {/* Features */}
              <div className="flex justify-between text-white text-[11px] mb-4">
                <div className="flex items-center gap-1">
                  <img src="/upgrade-plan.png" height={32} width={32} alt="" />
                  <div className="flex flex-col text-[10px] items-start">
                    <p className="-mb-1">playbangla777.com</p>
                    <p>{t("Upgrade Benefits", "আপগ্রেড সুবিধা")}</p>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <img src="/user-sign-up.png" height={32} width={32} alt="" />
                  <div className="flex flex-col text-[10px] items-start">
                    <p className="-mb-1">{t("Personal Support", "ব্যক্তিগত সাপোর্ট")}</p>
                    <p>{t("24/7 Assistance", "২৪/৭ সহায়তা")}</p>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <img src="/support-24.png" height={32} width={32} alt="" />
                  <div className="flex flex-col text-[10px] items-start">
                    <p className="-mb-1">{t("24/7 Instant", "২৪/৭ দ্রুত")}</p>
                    <p>{t("Withdrawal", "উত্তোলন")}</p>
                  </div>
                </div>
              </div>

              {/* Social Icons */}
              <div className="flex justify-center gap-4">
                <div className="w-[38px] h-[38px] rounded-full bg-[#0088cc] flex items-center justify-center">
                  <IoPaperPlane className="text-white text-xl" />
                </div>

                <div className="w-[38px] h-[38px] rounded-full bg-gradient-to-tr from-yellow-400 via-pink-500 to-purple-600 flex items-center justify-center">
                  <FaInstagram className="text-white text-xl" />
                </div>

                <div className="w-[38px] h-[38px] rounded-full bg-[#3b5998] flex items-center justify-center">
                  <FaFacebookF className="text-white text-xl" />
                </div>
              </div>
            </>
          )}

          {step === "otp" && (
            <div className="relative   rounded-[10px] ">
              <h2 className="text-white text-center font-bold text-[28px] mb-4">
                Enter OTP
              </h2>

              <p className="text-white text-[14px] mb-2">
                Check your mobile for the OTP
              </p>

              <input
                type="tel"
                inputMode="numeric"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="Enter Otp"
                className="w-full mb-1 bg-transparent border border-white rounded-[8px] px-3 py-2 text-[12px] text-white"
              />

              <div className="flex justify-between items-center mt-4 text-white text-[14px]">
                <span>OTP is only valid for 5 minutes</span>

                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={isLoading}
                  className="border border-white px-4 py-1 rounded disabled:opacity-60"
                >
                  Resend OTP
                </button>
              </div>

              <button
                type="button"
                onClick={handleConfirmOtp}
                disabled={isLoading}
                className="w-full bg-white text-black font-extrabold py-2 text-[14px] rounded-[8px] mb-4 mt-12 disabled:opacity-60"
              >
                {isLoading ? "Processing..." : "CONFIRM"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return createPortal(modal, document.body);
};

export default SignupModal;
