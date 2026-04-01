import React from "react";
import { useTheme } from "next-themes";

const LOGO_LIGHT = "https://sowandreap-chara.s3.ap-south-2.amazonaws.com/CLIMAT_B.png";
const LOGO_DARK = "https://sowandreap-chara.s3.ap-south-2.amazonaws.com/CLIMAT_W.png";

const BrandLogo = ({ className = "", alt = "Sow & Reap logo" }) => {
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = mounted && resolvedTheme === "dark";
  const src = isDark ? LOGO_DARK : LOGO_LIGHT;

  return (
    <img
      src={src}
      alt={alt}
      className={`h-[4.75rem] w-auto object-contain ${className}`}
      loading="eager"
      decoding="async"
      referrerPolicy="no-referrer"
    />
  );
};

export default BrandLogo;
