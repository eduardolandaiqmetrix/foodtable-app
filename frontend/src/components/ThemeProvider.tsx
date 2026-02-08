"use client";

import { useEffect, useState } from "react";
import api from "@/lib/api";

interface ThemeProviderProps {
  restaurantId: string;
  children: React.ReactNode;
}

export default function ThemeProvider({
  restaurantId,
  children,
}: ThemeProviderProps) {
  const [themeLoaded, setThemeLoaded] = useState(false);

  useEffect(() => {
    const loadTheme = async () => {
      try {
        const response = await api.get(`/menu/${restaurantId}/theme`);
        const theme = response.data;

        // Apply CSS custom properties to the document root
        document.documentElement.style.setProperty(
          "--color-primary",
          theme.primaryColor,
        );
        document.documentElement.style.setProperty(
          "--color-secondary",
          theme.secondaryColor,
        );
        document.documentElement.style.setProperty(
          "--color-accent",
          theme.accentColor,
        );

        setThemeLoaded(true);
      } catch (error) {
        console.error("Failed to load theme:", error);
        setThemeLoaded(true); // Still render with default theme
      }
    };

    if (restaurantId) {
      loadTheme();
    }
  }, [restaurantId]);

  return <>{children}</>;
}
