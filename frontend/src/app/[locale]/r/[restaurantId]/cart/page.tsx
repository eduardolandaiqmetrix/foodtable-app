"use client";

import { useParams, useRouter } from "next/navigation";
import { useCartStore } from "@/store/cartStore";
import { useSessionStore } from "@/store/sessionStore";
import api from "@/lib/api";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import LanguagePicker from "@/components/LanguagePicker";
import {
  Box,
  Container,
  Typography,
  Button,
  Card,
  CardContent,
  Alert,
  Stack,
  Divider,
  IconButton,
  Paper,
} from "@mui/material";
import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";
import DeleteIcon from "@mui/icons-material/Delete";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";

export default function CartPage() {
  const t = useTranslations("cart");
  const params = useParams();
  const router = useRouter();
  const locale = params.locale as string;
  const restaurantId = params.restaurantId as string;
  const items = useCartStore((state) => state.items);
  const removeItem = useCartStore((state) => state.removeItem);
  const clearCart = useCartStore((state) => state.clearCart);
  const getSubtotal = useCartStore((state) => state.getSubtotal);
  const orderId = useSessionStore((state) => state.orderId);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const { data: estimate } = useQuery({
    queryKey: ["queue-estimate", restaurantId],
    queryFn: async () => {
      const response = await api.get(`/menu/${restaurantId}/queue-estimate`);
      return response.data;
    },
    refetchInterval: 15000, // Refresh every 15 seconds
    enabled: items.length > 0,
  });

  const handlePlaceOrder = async () => {
    setLoading(true);
    setError("");

    try {
      let currentOrderId = orderId;

      // If no order session exists, this means we're not at a table
      // Show error - users must scan QR code at table
      if (!orderId) {
        setError(t("noTableSession"));
        setLoading(false);
        return;
      }

      // Add all cart items to the order
      for (const item of items) {
        await api.post(`/order/${currentOrderId}/items`, {
          menuItemId: item.menuItemId,
          quantity: item.quantity,
          notes: item.notes,
          allergies: item.allergies,
        });
      }

      // Clear cart and redirect to payment
      clearCart();
      router.push(`/${locale}/r/${restaurantId}/order/${currentOrderId}`);
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to place order");
      setLoading(false);
    }
  };

  if (items.length === 0) {
    return (
      <Box
        display="flex"
        justifyContent="center"
        alignItems="center"
        minHeight="100vh"
        bgcolor="grey.50"
        px={2}
      >
        <Stack
          spacing={3}
          alignItems="center"
        >
          <ShoppingCartIcon sx={{ fontSize: 64, color: "text.secondary" }} />
          <Typography
            variant="body1"
            color="text.secondary"
            textAlign="center"
          >
            {t("empty")}
          </Typography>
          <Button
            variant="contained"
            size="large"
            onClick={() => router.push(`/${locale}/r/${restaurantId}/menu`)}
          >
            {t("browseMenu")}
          </Button>
        </Stack>
      </Box>
    );
  }

  const subtotal = getSubtotal();
  const tax = subtotal * 0.085; // 8.5% tax
  const total = subtotal + tax;

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "grey.50", pb: 4 }}>
      <Container
        maxWidth="sm"
        sx={{ py: { xs: 2, sm: 3 } }}
      >
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          mb={{ xs: 2, sm: 3 }}
        >
          <Typography
            variant="h5"
            component="h1"
            fontWeight="bold"
            sx={{ fontSize: { xs: "1.25rem", sm: "1.5rem" } }}
          >
            {t("title")}
          </Typography>
          <LanguagePicker />
        </Stack>

        {error && (
          <Alert
            severity="error"
            sx={{ mb: 2 }}
          >
            {error}
          </Alert>
        )}

        <Card>
          {items.map((item, index) => (
            <Box key={item.menuItemId}>
              {index > 0 && <Divider />}
              <CardContent sx={{ p: { xs: 2, sm: 2.5 } }}>
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="flex-start"
                  spacing={2}
                >
                  <Box
                    flex={1}
                    minWidth={0}
                  >
                    <Typography
                      variant="subtitle1"
                      fontWeight={600}
                      sx={{ fontSize: { xs: "0.875rem", sm: "1rem" } }}
                    >
                      {item.name}
                    </Typography>
                    <Typography
                      variant="body2"
                      color="text.secondary"
                      sx={{ fontSize: { xs: "0.75rem", sm: "0.875rem" } }}
                    >
                      Quantity: {item.quantity}
                    </Typography>
                    {item.notes && (
                      <Typography
                        variant="body2"
                        color="text.secondary"
                        sx={{
                          fontSize: { xs: "0.75rem", sm: "0.875rem" },
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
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
                  <Stack
                    alignItems="flex-end"
                    spacing={0.5}
                  >
                    <Typography
                      variant="subtitle1"
                      fontWeight="bold"
                      sx={{ fontSize: { xs: "0.875rem", sm: "1rem" } }}
                    >
                      ${(item.price * item.quantity).toFixed(2)}
                    </Typography>
                    <Button
                      size="small"
                      color="error"
                      startIcon={<DeleteIcon />}
                      onClick={() => removeItem(item.menuItemId)}
                      sx={{ fontSize: { xs: "0.75rem", sm: "0.875rem" } }}
                    >
                      {t("remove")}
                    </Button>
                  </Stack>
                </Stack>
              </CardContent>
            </Box>
          ))}
        </Card>

        <Card sx={{ mt: { xs: 1.5, sm: 2 } }}>
          <CardContent sx={{ p: { xs: 2, sm: 2.5 } }}>
            <Stack spacing={1.5}>
              <Stack
                direction="row"
                justifyContent="space-between"
                sx={{ fontSize: { xs: "0.875rem", sm: "1rem" } }}
              >
                <Typography variant="body1">{t("subtotal")}</Typography>
                <Typography variant="body1">${subtotal.toFixed(2)}</Typography>
              </Stack>
              <Stack
                direction="row"
                justifyContent="space-between"
                sx={{ fontSize: { xs: "0.75rem", sm: "0.875rem" } }}
              >
                <Typography
                  variant="body2"
                  color="text.secondary"
                >
                  {t("tax")} (8.5%)
                </Typography>
                <Typography
                  variant="body2"
                  color="text.secondary"
                >
                  ${tax.toFixed(2)}
                </Typography>
              </Stack>
              <Divider />
              <Stack
                direction="row"
                justifyContent="space-between"
                sx={{ fontSize: { xs: "1rem", sm: "1.125rem" } }}
              >
                <Typography
                  variant="h6"
                  fontWeight="bold"
                >
                  {t("total")}
                </Typography>
                <Typography
                  variant="h6"
                  fontWeight="bold"
                >
                  ${total.toFixed(2)}
                </Typography>
              </Stack>
            </Stack>
          </CardContent>
        </Card>

        {estimate && (
          <Alert
            severity="info"
            icon={<AccessTimeIcon />}
            sx={{ mt: { xs: 1.5, sm: 2 } }}
          >
            <Typography
              variant="subtitle2"
              fontWeight={600}
              mb={0.5}
            >
              {t("estimatedWaitTime")}
            </Typography>
            <Typography
              variant="h6"
              fontWeight="bold"
              color="info.dark"
            >
              ~{estimate.estimatedMinutes} {t("minutes")}
            </Typography>
            <Typography
              variant="body2"
              sx={{ mt: 0.5 }}
            >
              {estimate.message}
            </Typography>
          </Alert>
        )}

        <Stack
          spacing={1.5}
          mt={3}
        >
          <Button
            variant="contained"
            size="large"
            fullWidth
            onClick={handlePlaceOrder}
            disabled={loading}
            sx={{ py: 1.5 }}
          >
            {loading ? t("preparingOrder") : t("placeOrder")}
          </Button>

          <Button
            variant="outlined"
            size="large"
            fullWidth
            onClick={() => router.push(`/r/${restaurantId}/menu`)}
            startIcon={<ArrowBackIcon />}
            sx={{ py: 1.5 }}
          >
            {t("continueShopping")}
          </Button>
        </Stack>
      </Container>
    </Box>
  );
}
