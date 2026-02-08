"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { useSessionStore } from "@/store/sessionStore";
import { useCartStore } from "@/store/cartStore";
import api from "@/lib/api";
import ThemeProvider from "@/components/ThemeProvider";
import DarkModeToggle from "@/components/DarkModeToggle";
import {
  Box,
  Container,
  Card,
  CardContent,
  Typography,
  Button,
  CircularProgress,
  Alert,
  Stack,
} from "@mui/material";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import MenuBookIcon from "@mui/icons-material/MenuBook";
import ReceiptIcon from "@mui/icons-material/Receipt";

export default function QRPage() {
  const params = useParams();
  const router = useRouter();
  const locale = params.locale as string;
  const restaurantId = params.restaurantId as string;
  const qrToken = params.qrToken as string;
  const setSession = useSessionStore((state) => state.setSession);
  const clearCart = useCartStore((state) => state.clearCart);

  const { data, isLoading, error } = useQuery({
    queryKey: ["qr-validate", restaurantId, qrToken],
    queryFn: async () => {
      const response = await api.get(`/menu/qr/${restaurantId}/${qrToken}`);
      return response.data;
    },
  });

  useEffect(() => {
    if (data) {
      // Set session and redirect to menu
      setSession(restaurantId, data.id, "", qrToken);
      clearCart();
      // Redirect to menu page immediately
      router.push(`/${locale}/r/${restaurantId}/t/${qrToken}/menu`);
    }
  }, [data, restaurantId, locale, qrToken, setSession, clearCart, router]);

  if (isLoading) {
    return (
      <ThemeProvider restaurantId={restaurantId}>
        <Box
          sx={{
            minHeight: "100vh",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            bgcolor: "background.default",
          }}
        >
          <Stack alignItems="center" spacing={2}>
            <CircularProgress size={64} />
            <Typography color="text.secondary">Validating QR code...</Typography>
          </Stack>
        </Box>
      </ThemeProvider>
    );
  }

  if (error) {
    return (
      <ThemeProvider restaurantId={restaurantId}>
        <Box
          sx={{
            minHeight: "100vh",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            bgcolor: "background.default",
          }}
        >
          <Alert severity="error">
            <Typography fontWeight="bold">Invalid QR Code</Typography>
            <Typography variant="body2">Please scan a valid table QR code</Typography>
          </Alert>
        </Box>
      </ThemeProvider>
    );
  }

  if (!data) {
    return (
      <ThemeProvider restaurantId={restaurantId}>
        <Box
          sx={{
            minHeight: "100vh",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            bgcolor: "background.default",
          }}
        >
          <CircularProgress size={64} />
        </Box>
      </ThemeProvider>
    );
  }

  return (
    <ThemeProvider restaurantId={restaurantId}>
      <Box sx={{ minHeight: "100vh", bgcolor: "background.default" }}>
        <Container maxWidth="md" sx={{ py: 2 }}>
          <Box sx={{ display: "flex", justifyContent: "flex-end", mb: 2 }}>
            <DarkModeToggle />
          </Box>
          <Card sx={{ mt: 4, boxShadow: 3 }}>
            <CardContent sx={{ p: 4, textAlign: "center" }}>
              <Stack alignItems="center" spacing={3}>
                <Box
                  sx={{
                    width: 80,
                    height: 80,
                    borderRadius: "50%",
                    bgcolor: "primary.light",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <CheckCircleIcon sx={{ fontSize: 40, color: "primary.main" }} />
                </Box>
                <Box>
                  <Typography variant="h3" fontWeight="bold" gutterBottom>
                    Welcome to Table {data.number}!
                  </Typography>
                  <Typography color="text.secondary">
                    What would you like to do?
                  </Typography>
                </Box>

                <Stack spacing={2} sx={{ width: "100%", maxWidth: 400 }}>
                  <Button
                    variant="contained"
                    size="large"
                    onClick={() =>
                      router.push(`/r/${restaurantId}/t/${qrToken}/menu`)
                    }
                    startIcon={<MenuBookIcon />}
                    sx={{
                      py: 2,
                      fontSize: "1.125rem",
                      fontWeight: "semibold",
                    }}
                  >
                    View Menu
                  </Button>

                  <Button
                    variant="outlined"
                    size="large"
                    onClick={() =>
                      router.push(`/r/${restaurantId}/t/${qrToken}/orders`)
                    }
                    startIcon={<ReceiptIcon />}
                    sx={{
                      py: 2,
                      fontSize: "1.125rem",
                      fontWeight: "semibold",
                      borderWidth: 2,
                      "&:hover": {
                        borderWidth: 2,
                      },
                    }}
                  >
                    View All Orders
                  </Button>
                </Stack>

                <Typography variant="body2" color="text.secondary" sx={{ mt: 4 }}>
                  You can place multiple orders and pay them all together when
                  you're ready!
                </Typography>
              </Stack>
            </CardContent>
          </Card>
        </Container>
      </Box>
    </ThemeProvider>
  );
}
