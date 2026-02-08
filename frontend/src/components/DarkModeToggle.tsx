"use client";

import { useEffect } from "react";
import { useThemeStore } from "@/store/themeStore";
import { IconButton } from "@mui/material";
import LightModeIcon from "@mui/icons-material/LightMode";
import DarkModeIcon from "@mui/icons-material/DarkMode";

export default function DarkModeToggle() {
  const { isDarkMode, toggleDarkMode, setDarkMode } = useThemeStore();

  useEffect(() => {
    // Apply dark mode class on mount based on stored preference
    setDarkMode(isDarkMode);
  }, []);

  return (
    <IconButton
      onClick={toggleDarkMode}
      aria-label="Toggle dark mode"
      size="small"
      sx={{
        transition: "all 0.2s",
        "&:hover": {
          bgcolor: "action.hover",
        },
      }}
    >
      {isDarkMode ? <LightModeIcon /> : <DarkModeIcon />}
    </IconButton>
  );
}
