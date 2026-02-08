"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import api from "@/lib/api";
import {
  Box,
  Container,
  Card,
  CardContent,
  Typography,
  Button,
  Alert,
  Stack,
} from "@mui/material";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";

export default function PaymentSuccessPage() {
  const t = useTranslations("order");
  const params = useParams();
  const router = useRouter();
  const locale = params.locale as string;
  const orderId = params.orderId as string;
  const [loading, setLoading] = useState(true);
  const [restaurantId, setRestaurantId] = useState<string | null>(null);
  const [hasConfirmed, setHasConfirmed] = useState(false);

  useEffect(() => {
    // Prevent duplicate payment confirmations
    if (hasConfirmed) return;
    setHasConfirmed(true);

    // Fetch order to get restaurant ID and mark as paid
    const fetchOrder = async () => {
      try {
        const response = await api.get(`/order/${orderId}`);
        const order = response.data;
        setRestaurantId(order.restaurantId);

        // Mark order as paid if not already
        if (!order.paid) {
          try {
            await api.post(`/payment/confirm/${orderId}`);
          } catch (error) {
            console.error("Error confirming payment:", error);
          }
        }

        setLoading(false);

        // Redirect after 3 seconds
        setTimeout(() => {
          router.push(`/${locale}/r/${order.restaurantId}/order/${orderId}`);
        }, 3000);
      } catch (error) {
        console.error("Error fetching order:", error);
        setLoading(false);
        // Fallback: redirect to login
        setTimeout(() => {
          router.push(`/${locale}/login`);
        }, 3000);
      }
    };

    fetchOrder();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Run only once on mount

  const handleViewOrder = () => {
    if (restaurantId) {
      router.push(`/${locale}/r/${restaurantId}/order/${orderId}`);
    }
  };

  return (
    <Box
      sx={{
        minHeight: "100vh",
        bgcolor: "grey.50",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        p: 2,
      }}
    >
      <Container maxWidth="sm">
        <Card sx={{ boxShadow: 3 }}>
          <CardContent sx={{ p: 4, textAlign: "center" }}>
            <Stack
              alignItems="center"
              spacing={3}
            >
              <Box
                sx={{
                  width: 80,
                  height: 80,
                  borderRadius: "50%",
                  bgcolor: "success.light",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <CheckCircleIcon sx={{ fontSize: 48, color: "success.main" }} />
              </Box>
              <Box>
                <Typography
                  variant="h4"
                  fontWeight="bold"
                  gutterBottom
                >
                  Payment Successful!
                </Typography>
                <Typography color="text.secondary">
                  Thank you for your payment. Your order has been confirmed.
                </Typography>
              </Box>

              <Alert
                severity="success"
                sx={{ width: "100%" }}
              >
                <Typography variant="body2">
                  {loading
                    ? "Loading your order..."
                    : "You will be redirected to your order shortly..."}
                </Typography>
              </Alert>

              <Button
                onClick={handleViewOrder}
                disabled={loading || !restaurantId}
                variant="contained"
                fullWidth
                size="large"
                sx={{ py: 1.5, fontWeight: "semibold" }}
              >
                View Order Now
              </Button>
            </Stack>
          </CardContent>
        </Card>
      </Container>
    </Box>
  );
}
