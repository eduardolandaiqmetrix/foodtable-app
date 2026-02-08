"use client";

import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import api from "@/lib/api";
import { loadStripe } from "@stripe/stripe-js";
import { useState } from "react";
import { useTranslations } from "next-intl";
import LanguagePicker from "@/components/LanguagePicker";
import { Link } from "@/i18n/navigation";
import { useSessionStore } from "@/store/sessionStore";
import {
  Box,
  Container,
  Card,
  CardContent,
  Typography,
  Button,
  Chip,
  Divider,
  Stack,
  Alert,
  CircularProgress,
} from "@mui/material";

const stripePromise = loadStripe(
  process.env.NEXT_PUBLIC_STRIPE_PUBLIC_KEY || "",
);

export default function OrderPage() {
  const t = useTranslations("order");
  const params = useParams();
  const orderId = params.orderId as string;
  const locale = params.locale as string;
  const [paying, setPaying] = useState(false);
  const { qrToken, restaurantId: sessionRestaurantId } = useSessionStore();

  const { data: order, isLoading } = useQuery({
    queryKey: ["order", orderId],
    queryFn: async () => {
      const response = await api.get(`/order/${orderId}`);
      return response.data;
    },
    refetchInterval: 5000, // Poll every 5 seconds
  });

  const { data: estimate } = useQuery({
    queryKey: ["order-estimate", orderId],
    queryFn: async () => {
      const response = await api.get(`/order/${orderId}/estimate`);
      return response.data;
    },
    refetchInterval: 10000, // Poll every 10 seconds
    enabled: !!order && !order.paid,
  });

  const handlePayment = async () => {
    setPaying(true);
    try {
      const response = await api.post(`/payment/checkout/${orderId}`);
      const stripe = await stripePromise;

      if (stripe && response.data.sessionId) {
        await stripe.redirectToCheckout({
          sessionId: response.data.sessionId,
        });
      }
    } catch (error) {
      console.error("Payment error:", error);
      setPaying(false);
    }
  };

  if (isLoading) {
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

  if (!order) {
    return (
      <Box
        sx={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Typography color="text.secondary">Order not found</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "grey.50" }}>
      <Container
        maxWidth="md"
        sx={{ px: { xs: 1.5, sm: 2 }, py: { xs: 2, sm: 3 } }}
      >
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="center"
          sx={{ mb: { xs: 2, sm: 3 } }}
        >
          <Typography
            variant="h5"
            fontWeight="bold"
            sx={{ fontSize: { xs: "1.25rem", sm: "1.5rem" } }}
          >
            {t("title")}
          </Typography>
          <LanguagePicker />
        </Stack>

        <Card sx={{ mb: { xs: 1.5, sm: 2 } }}>
          <CardContent sx={{ p: { xs: 1.5, sm: 2 } }}>
            <Stack spacing={1}>
              <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="center"
              >
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ fontSize: { xs: "0.875rem", sm: "1rem" } }}
                >
                  Table:
                </Typography>
                <Typography
                  fontWeight="semibold"
                  sx={{ fontSize: { xs: "0.875rem", sm: "1rem" } }}
                >
                  {order.table?.tableNumber}
                </Typography>
              </Stack>
              <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="center"
              >
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ fontSize: { xs: "0.875rem", sm: "1rem" } }}
                >
                  Status:
                </Typography>
                <Chip
                  label={t(`status.${order.status.toLowerCase()}`)}
                  color={
                    order.status === "PENDING"
                      ? "warning"
                      : order.status === "PREPARING"
                        ? "info"
                        : order.status === "READY"
                          ? "success"
                          : "default"
                  }
                  size="small"
                  sx={{ fontWeight: "semibold" }}
                />
              </Stack>
              {estimate && estimate.estimatedMinutes > 0 && (
                <Alert
                  severity="info"
                  sx={{ mt: 1.5 }}
                >
                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                  >
                    <Typography
                      variant="body2"
                      fontWeight="medium"
                    >
                      ⏱️ Estimated Wait:
                    </Typography>
                    <Typography
                      variant="body2"
                      fontWeight="bold"
                    >
                      {estimate.estimatedMinutes} min
                    </Typography>
                  </Stack>
                </Alert>
              )}
              {estimate &&
                estimate.estimatedMinutes === 0 &&
                order.status === "READY" && (
                  <Alert
                    severity="success"
                    sx={{ mt: 1.5 }}
                  >
                    <Typography
                      variant="body2"
                      fontWeight="medium"
                    >
                      ✓ Your order is ready!
                    </Typography>
                  </Alert>
                )}
              {estimate &&
                estimate.ordersAhead > 0 &&
                order.status === "PENDING" && (
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    textAlign="center"
                    sx={{ mt: 1 }}
                  >
                    {estimate.ordersAhead} order
                    {estimate.ordersAhead > 1 ? "s" : ""} ahead
                  </Typography>
                )}
              <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="center"
              >
                <Typography
                  variant="body2"
                  color="text.secondary"
                >
                  Paid:
                </Typography>
                <Typography
                  fontWeight="semibold"
                  fontSize="1.25rem"
                  color={order.paid ? "success.main" : "error.main"}
                >
                  {order.paid ? "✓" : "✗"}
                </Typography>
              </Stack>
              {order.paid && order.paymentMethod && (
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="center"
                >
                  <Typography
                    variant="body2"
                    color="text.secondary"
                  >
                    Payment Method:
                  </Typography>
                  <Typography fontWeight="semibold">
                    {order.paymentMethod === "CASH"
                      ? "💵 Cash"
                      : order.paymentMethod === "CARD"
                        ? "💳 Card"
                        : "💳 Stripe"}
                  </Typography>
                </Stack>
              )}
            </Stack>
          </CardContent>
        </Card>

        <Card sx={{ mb: { xs: 1.5, sm: 2 } }}>
          <Stack divider={<Divider />}>
            {order.orderItems?.map((item: any) => (
              <CardContent
                key={item.id}
                sx={{ p: { xs: 1.5, sm: 2 } }}
              >
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="flex-start"
                  spacing={1.5}
                >
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography
                      fontWeight="semibold"
                      sx={{ fontSize: { xs: "0.875rem", sm: "1rem" } }}
                    >
                      {item.menuItem.name}
                    </Typography>
                    <Typography
                      variant="body2"
                      color="text.secondary"
                      sx={{ fontSize: { xs: "0.75rem", sm: "0.875rem" } }}
                    >
                      Quantity: {item.quantity}
                    </Typography>
                    {item.subMenuItems && item.subMenuItems.length > 0 && (
                      <Stack
                        spacing={0.5}
                        sx={{ mt: 1, ml: 1.5 }}
                      >
                        {item.subMenuItems.map((si: any) => (
                          <Typography
                            key={si.id}
                            variant="body2"
                            color="text.secondary"
                            sx={{ fontSize: { xs: "0.75rem", sm: "0.875rem" } }}
                          >
                            + {si.subMenuItemName} (×{si.quantity}) - $
                            {(Number(si.price) * si.quantity).toFixed(2)}
                          </Typography>
                        ))}
                      </Stack>
                    )}
                    {item.notes && (
                      <Typography
                        variant="body2"
                        color="text.secondary"
                        sx={{
                          fontSize: { xs: "0.75rem", sm: "0.875rem" },
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {t("specialRequests")}: {item.notes}
                      </Typography>
                    )}
                    {item.allergies && (
                      <Typography
                        variant="body2"
                        color="error"
                        sx={{ fontSize: { xs: "0.75rem", sm: "0.875rem" } }}
                      >
                        {t("allergies")}: {item.allergies}
                      </Typography>
                    )}
                  </Box>
                  <Typography
                    fontWeight="bold"
                    sx={{
                      fontSize: { xs: "0.875rem", sm: "1rem" },
                      flexShrink: 0,
                    }}
                  >
                    ${Number(item.total).toFixed(2)}
                  </Typography>
                </Stack>
              </CardContent>
            ))}
          </Stack>
        </Card>

        <Card sx={{ mb: { xs: 2, sm: 3 } }}>
          <CardContent sx={{ p: { xs: 1.5, sm: 2 } }}>
            <Stack spacing={1}>
              <Stack
                direction="row"
                justifyContent="space-between"
                sx={{ fontSize: { xs: "0.875rem", sm: "1rem" } }}
              >
                <Typography>{t("subtotal")}</Typography>
                <Typography>${Number(order.subtotal).toFixed(2)}</Typography>
              </Stack>
              <Stack
                direction="row"
                justifyContent="space-between"
              >
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ fontSize: { xs: "0.75rem", sm: "0.875rem" } }}
                >
                  {t("tax")}
                </Typography>
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ fontSize: { xs: "0.75rem", sm: "0.875rem" } }}
                >
                  ${Number(order.taxTotal).toFixed(2)}
                </Typography>
              </Stack>
              <Divider sx={{ my: 1 }} />
              <Stack
                direction="row"
                justifyContent="space-between"
              >
                <Typography
                  fontWeight="bold"
                  sx={{ fontSize: { xs: "1rem", sm: "1.125rem" } }}
                >
                  {t("total")}
                </Typography>
                <Typography
                  fontWeight="bold"
                  sx={{ fontSize: { xs: "1rem", sm: "1.125rem" } }}
                >
                  ${Number(order.total).toFixed(2)}
                </Typography>
              </Stack>
            </Stack>
          </CardContent>
        </Card>

        {qrToken && sessionRestaurantId && (
          <Button
            component={Link}
            href={`/r/${sessionRestaurantId}/t/${qrToken}/menu`}
            variant="outlined"
            fullWidth
            size="large"
            sx={{
              py: { xs: 1.5, sm: 1.75 },
              fontWeight: "semibold",
              fontSize: { xs: "0.875rem", sm: "1rem" },
              mb: 1.5,
              borderWidth: 2,
              "&:hover": { borderWidth: 2 },
            }}
          >
            {t("orderMore")}
          </Button>
        )}

        {!order.paid && (
          <Button
            onClick={handlePayment}
            disabled={paying || order.status !== "SERVED"}
            variant="contained"
            fullWidth
            size="large"
            sx={{
              py: { xs: 1.5, sm: 1.75 },
              fontWeight: "semibold",
              fontSize: { xs: "0.875rem", sm: "1rem" },
            }}
          >
            {paying
              ? t("processing")
              : order.status !== "SERVED"
                ? t("waitingForServed")
                : t("payNow")}
          </Button>
        )}

        {!order.paid && order.status !== "SERVED" && (
          <Typography
            variant="body2"
            color="text.secondary"
            textAlign="center"
            sx={{ mt: 1 }}
          >
            {t("servedRequired")}
          </Typography>
        )}

        {order.paid && (
          <Alert severity="success">
            <Typography
              fontWeight="bold"
              sx={{ fontSize: { xs: "0.875rem", sm: "1rem" } }}
            >
              Payment Successful!
            </Typography>
            <Typography
              variant="body2"
              sx={{ fontSize: { xs: "0.75rem", sm: "0.875rem" } }}
            >
              Thank you for your order
            </Typography>
          </Alert>
        )}
      </Container>
    </Box>
  );
}
