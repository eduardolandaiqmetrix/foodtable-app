"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import api from "@/lib/api";
import { Box, CircularProgress } from "@mui/material";

export default function CartRedirect() {
  const params = useParams();
  const router = useRouter();
  const { restaurantId, qrToken } = params;

  useEffect(() => {
    const fetchDefaultLanguage = async () => {
      try {
        const res = await api.get(`/menu/${restaurantId}/theme`);
        const defaultLanguage = res.data.defaultLanguage || "en";
        router.replace(
          `/${defaultLanguage}/r/${restaurantId}/t/${qrToken}/cart`,
        );
      } catch (error) {
        console.error("Error fetching default language:", error);
        router.replace(`/en/r/${restaurantId}/t/${qrToken}/cart`);
      }
    };

    fetchDefaultLanguage();
  }, [restaurantId, qrToken, router]);

  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <CircularProgress size={64} />
    </Box>
  );
}
