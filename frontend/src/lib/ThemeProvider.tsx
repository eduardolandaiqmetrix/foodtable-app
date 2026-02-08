"use client";

import {
  ThemeProvider as MuiThemeProvider,
  createTheme,
} from "@mui/material/styles";
import CssBaseline from "@mui/material/CssBaseline";
import { theme as defaultTheme } from "./theme";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import api from "./api";
import { useMemo } from "react";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const params = useParams();
  const restaurantId = params?.restaurantId as string | undefined;

  // Fetch restaurant theme only if we're on a customer-facing page (has restaurantId)
  const { data: restaurantTheme } = useQuery({
    queryKey: ["restaurant-theme-public", restaurantId],
    queryFn: async () => {
      if (!restaurantId) return null;
      const response = await api.get(`/menu/${restaurantId}/theme`);
      return response.data;
    },
    enabled: !!restaurantId,
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
  });

  // Create dynamic theme based on restaurant settings or use default
  const activeTheme = useMemo(() => {
    if (!restaurantTheme) {
      return defaultTheme;
    }

    return createTheme({
      palette: {
        primary: {
          main: restaurantTheme.primaryColor || "#2563eb",
        },
        secondary: {
          main: restaurantTheme.secondaryColor || "#7c3aed",
        },
        success: {
          main: restaurantTheme.successColor || "#10b981",
        },
        error: {
          main: restaurantTheme.errorColor || "#ef4444",
        },
        warning: {
          main: restaurantTheme.warningColor || "#f59e0b",
        },
        info: {
          main: restaurantTheme.infoColor || "#3b82f6",
        },
        background: {
          default: restaurantTheme.backgroundColor || "#ffffff",
          paper: restaurantTheme.surfaceColor || "#f9fafb",
        },
      },
      typography: {
        fontFamily: restaurantTheme.fontFamily || "Roboto, Arial, sans-serif",
        fontSize: restaurantTheme.fontSize || 14,
        h1: {
          fontSize: restaurantTheme.h1Size
            ? `${restaurantTheme.h1Size}px`
            : "2rem",
        },
        h2: {
          fontSize: restaurantTheme.h2Size
            ? `${restaurantTheme.h2Size}px`
            : "1.75rem",
        },
        h3: {
          fontSize: restaurantTheme.h3Size
            ? `${restaurantTheme.h3Size}px`
            : "1.5rem",
        },
      },
      shape: {
        borderRadius: restaurantTheme.borderRadius || 8,
      },
      components: {
        MuiCard: {
          styleOverrides: {
            root: {
              borderWidth: restaurantTheme.borderWidth || 1,
              borderColor: restaurantTheme.borderColor || "#e5e7eb",
              borderStyle: "solid",
            },
          },
        },
        MuiPaper: {
          defaultProps: {
            elevation: restaurantTheme.elevation || 2,
          },
        },
      },
    });
  }, [restaurantTheme]);

  return (
    <MuiThemeProvider theme={activeTheme}>
      <CssBaseline />
      {children}
    </MuiThemeProvider>
  );
}
