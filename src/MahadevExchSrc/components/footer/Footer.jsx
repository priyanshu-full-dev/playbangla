import { FaFacebookF, FaInstagram } from "react-icons/fa";
import { t } from "../../utils/language";

const Footer = () => {
  return (
    <footer className="bg-[#1a1a1a] text-center text-gray-300 mb-[64px] w-full overflow-hidden">

      {/* Disclaimer */}
      <div className="bg-[#2b2b2b] py-4 px-4 sm:px-6 text-[11px] sm:text-[12px] leading-relaxed text-[#ffffff80]">

        <p className="max-w-[900px] mx-auto">
          {t(
            "Jalwa is operated by Jalwa N.V., a limited liability company registered under the laws of Curacao. Company registration number 25678905 and is licensed and regulated by Curacao authorities.",
            "Jalwa is operated by Jalwa N.V., a limited liability company registered under the laws of Curacao. Company registration number 25678905 and is licensed and regulated by Curacao authorities."
          )}
        </p>

        <p className="max-w-[900px] mx-auto mt-2">
          {t(
            "Users are advised not to contact untrusted sources for jalwa.biz accounts, as this is an online platform and users can only register on their own. Deposit only through system-generated or official support team provided accounts.",
            "Users are advised not to contact untrusted sources for jalwa.biz accounts, as this is an online platform and users can only register on their own. Deposit only through system-generated or official support team provided accounts."
          )}
        </p>

      </div>

      {/* Social icons */}
      <div className="flex justify-center gap-4 py-4 pt-8">

        <div className="w-[35px] h-[35px] rounded-full bg-[#3b5998] flex items-center justify-center">
          <FaFacebookF className="text-white text-[22px]" />
        </div>

        <div className="w-[35px] h-[35px] rounded-full flex items-center justify-center bg-gradient-to-tr from-yellow-400 via-pink-500 to-purple-600">
          <FaInstagram className="text-white text-[22px]" />
        </div>

      </div>

      {/* Responsible text */}
      <p className="text-[#ffffff80] text-[12px] pb-2">
        {t(
          "Gambling can be addictive. Please play responsibly.",
          "Gambling can be addictive. Please play responsibly."
        )}
      </p>

      {/* Copyright */}
      <p className="text-[#ffffff80] text-[12px] pb-6">
        {t(
          "Copyright © 2019 jalwa.biz All rights reserved.",
          "Copyright © 2019 jalwa.biz All rights reserved."
        )}
      </p>

    </footer>
  );
};

export default Footer;