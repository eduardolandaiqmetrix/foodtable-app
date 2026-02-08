"use client";

import { usePathname } from "next/navigation";
import { locales, localeNames, type Locale } from "@/i18n/config";
import { useState, useRef, useEffect } from "react";
import { Button, Menu, MenuItem, Box } from "@mui/material";
import LanguageIcon from "@mui/icons-material/Language";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";

export default function LanguagePicker() {
  const pathname = usePathname();
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const isOpen = Boolean(anchorEl);

  // Extract current locale from pathname
  const currentLocale = (locales.find((locale) =>
    pathname.startsWith(`/${locale}`),
  ) || "en") as Locale;

  const switchLanguage = (newLocale: Locale) => {
    // Remove current locale from path
    const pathWithoutLocale = pathname.replace(/^\/[a-z]{2}(\/|$)/, "/");
    // Always add the new locale prefix
    const newPath = `/${newLocale}${pathWithoutLocale === "/" ? "" : pathWithoutLocale}`;

    window.location.href = newPath;
  };

  const handleClick = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleSelectLocale = (locale: Locale) => {
    switchLanguage(locale);
    handleClose();
  };

  return (
    <Box>
      <Button
        variant="outlined"
        size="small"
        startIcon={<LanguageIcon />}
        endIcon={<ExpandMoreIcon />}
        onClick={handleClick}
        sx={{ textTransform: "none" }}
      >
        {localeNames[currentLocale]}
      </Button>
      <Menu
        anchorEl={anchorEl}
        open={isOpen}
        onClose={handleClose}
        anchorOrigin={{
          vertical: "bottom",
          horizontal: "right",
        }}
        transformOrigin={{
          vertical: "top",
          horizontal: "right",
        }}
      >
        {locales.map((locale) => (
          <MenuItem
            key={locale}
            onClick={() => handleSelectLocale(locale)}
            selected={locale === currentLocale}
          >
            {localeNames[locale]}
          </MenuItem>
        ))}
      </Menu>
    </Box>
  );
}
