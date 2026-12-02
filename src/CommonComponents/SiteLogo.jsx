/* eslint-disable react/prop-types */
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import { selectSiteName } from "../utils/helper/commonSelectors";

const SiteLogo = ({
  className = "sm:h-16 h-14",
  to = "/",
  alt = typeof window !== "undefined" ? window.location.hostname : "Jalwa",
}) => {
  const siteName = useSelector(selectSiteName());

  return (
    <Link to={to}>
      <img
        src="/jalwa-logo.png"
        alt={alt || siteName || "Jalwa"}
        className={`${className} xs:max-w-[115px] sm:max-w-[140px] md:max-w-[155px] xl:max-w-[165px] object-contain`}
        loading="lazy"
      />
    </Link>
  );
};

export default SiteLogo;
