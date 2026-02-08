"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import api from "@/lib/api";
import { Box, CircularProgress } from "@mui/material";

export default function OrdersRedirect() {
  const params = useParams();
  const router = useRouter();
  const { restaurantId, qrToken } = params;

  useEffect(() => {
    const fetchDefaultLanguage = async () => {
      try {
        const res = await api.get(`/menu/${restaurantId}/theme`);
        const defaultLanguage = res.data.defaultLanguage || "en";
        router.replace(
          `/${defaultLanguage}/r/${restaurantId}/t/${qrToken}/orders`,
        );
      } catch (error) {
        console.error("Error fetching default language:", error);
        router.replace(`/en/r/${restaurantId}/t/${qrToken}/orders`);
      }
    };

    fetchDefaultLanguage();
  }, [restaurantId, qrToken, router]);

  return (
    <Box
      display="flex"
      justifyContent="center"
      alignItems="center"
      minHeight="100vh"
    >
      <CircularProgress size={60} />
    </Box>
  );
}
