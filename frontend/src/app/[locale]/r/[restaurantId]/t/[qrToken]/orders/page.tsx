"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import api from "@/lib/api";
import { io, Socket } from "socket.io-client";
import { useTranslations } from "next-intl";
import TipModal from "@/components/TipModal";
import {
  Box,
  Container,
  Typography,
  Button,
  Card,
  CardContent,
  Checkbox,
  Chip,
  CircularProgress,
  Stack,
  Divider,
  Alert,
  IconButton,
  Snackbar,
} from "@mui/material";
import NotificationsActiveIcon from "@mui/icons-material/NotificationsActive";
import AddIcon from "@mui/icons-material/Add";

interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
}

interface OrderItem {
  id: string;
  quantity: number;
  itemPrice: number;
  subtotal: number;
  taxTotal: number;
  total: number;
  menuItem: MenuItem;
  subMenuItems?: Array<{
    id: string;
    subMenuItemName: string;
    quantity: number;
    price: number;
  }>;
  taxes: Array<{
    taxName: string;
    taxRate: number;
    isInclusive: boolean;
    taxAmount: number;
  }>;
}

interface Order {
  id: string;
  status: string;
  paid: boolean;
  total: number;
  subtotal: number;
  taxTotal: number;
  createdAt: string;
  customerName?: string;
  orderItems: OrderItem[];
}

interface Fee {
  id: string;
  title: string;
  amount: number;
  isActive: boolean;
  feeTaxes: Array<{
    tax: {
      name: string;
      rate: number;
    };
  }>;
}

export default function OrdersPage() {
  const params = useParams();
  const router = useRouter();
  const locale = params.locale as string;
  const { restaurantId, qrToken } = params;
  const t = useTranslations("order");

  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedOrders, setSelectedOrders] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [tableId, setTableId] = useState<string>("");
  const [tableNumber, setTableNumber] = useState<number | null>(null);
  const [socket, setSocket] = useState<Socket | null>(null);
  const [hasStripeConfigured, setHasStripeConfigured] = useState(false);
  const [defaultLanguage, setDefaultLanguage] = useState<string | null>(null);
  const [callingStaff, setCallingStaff] = useState(false);
  const [showStaffCalledMessage, setShowStaffCalledMessage] = useState(false);
  const [showTipModal, setShowTipModal] = useState(false);
  const [tipsEnabled, setTipsEnabled] = useState(true);
  const [fees, setFees] = useState<Fee[]>([]);

  const loadOrders = async (isInitialLoad = false) => {
    try {
      const sessionRes = await api.get(`/menu/qr/${restaurantId}/${qrToken}`);
      setTableId(sessionRes.data.id);
      setTableNumber(sessionRes.data.tableNumber);

      const ordersRes = await api.get(`/order/table/${sessionRes.data.id}/all`);
      const activeOrders = ordersRes.data.filter(
        (o: Order) => !o.paid && o.status !== "CANCELLED",
      );
      setOrders(activeOrders);

      // Only auto-select served orders on initial load
      if (isInitialLoad) {
        const servedOrders = activeOrders.filter(
          (o: Order) => o.status === "SERVED",
        );
        setSelectedOrders(servedOrders.map((o: Order) => o.id));
      } else {
        // On refresh, preserve user selection but filter out paid and cancelled orders
        setSelectedOrders((prev) => {
          const activeOrderIds = activeOrders.map((o: Order) => o.id);
          return prev.filter((id) => activeOrderIds.includes(id));
        });
      }
    } catch (error) {
      console.error("Error loading orders:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Check if restaurant has Stripe configured
    const checkStripeConfig = async () => {
      try {
        const res = await api.get(`/payment/restaurant/${restaurantId}/config`);
        setHasStripeConfigured(res.data.hasStripeConfigured);
        setTipsEnabled(res.data.tipsEnabled ?? true);
      } catch (error) {
        console.error("Error checking Stripe config:", error);
        setHasStripeConfigured(false);
      }
    };

    // Fetch active fees
    const fetchFees = async () => {
      try {
        const res = await api.get(`/admin/fees`);
        const activeFees = res.data.filter((fee: Fee) => fee.isActive);
        setFees(activeFees);
      } catch (error) {
        console.error("Error fetching fees:", error);
        setFees([]);
      }
    };

    // Check restaurant's default language
    const checkDefaultLanguage = async () => {
      try {
        const res = await api.get(`/menu/${restaurantId}/theme`);
        setDefaultLanguage(res.data.defaultLanguage || "en");
      } catch (error) {
        console.error("Error checking default language:", error);
      }
    };

    checkStripeConfig();
    checkDefaultLanguage();
    fetchFees();
    loadOrders(true); // Initial load - auto-select served orders

    // Poll every 5 seconds as backup
    const interval = setInterval(() => {
      loadOrders(false); // Refresh - preserve user selection
    }, 5000);

    return () => clearInterval(interval);
  }, [qrToken, restaurantId]);

  // Redirect to restaurant's default language if different from current locale
  useEffect(() => {
    if (defaultLanguage && defaultLanguage !== locale) {
      router.replace(
        `/${defaultLanguage}/r/${restaurantId}/t/${qrToken}/orders`,
      );
    }
  }, [defaultLanguage, locale, router, restaurantId, qrToken]);

  useEffect(() => {
    if (!restaurantId) return;

    // Connect to Socket.IO for real-time updates
    const newSocket = io(`${process.env.NEXT_PUBLIC_API_URL}/kitchen`, {
      transports: ["websocket"],
    });

    newSocket.on("connect", () => {
      console.log("Connected to order updates socket");
      newSocket.emit("join", `restaurant:${restaurantId}`);
    });

    newSocket.on("order.updated", () => {
      console.log("Order updated, refreshing...");
      loadOrders(false); // Preserve user selection
    });

    newSocket.on("order.created", () => {
      console.log("New order created, refreshing...");
      loadOrders(false); // Preserve user selection
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
    };
  }, [restaurantId]);

  const toggleOrderSelection = (orderId: string) => {
    const order = orders.find((o) => o.id === orderId);
    if (!order || order.status !== "SERVED") {
      return; // Only allow served orders to be selected
    }
    setSelectedOrders((prev) =>
      prev.includes(orderId)
        ? prev.filter((id) => id !== orderId)
        : [...prev, orderId],
    );
  };

  const calculateTotal = () => {
    return orders
      .filter((order) => selectedOrders.includes(order.id))
      .reduce((sum, order) => sum + Number(order.total), 0);
  };

  const calculateFeesTotal = () => {
    let total = 0;
    fees.forEach((fee) => {
      const feeAmount = Number(fee.amount);
      let feeTaxAmount = 0;

      // Calculate taxes on this fee
      fee.feeTaxes.forEach((feeTax) => {
        feeTaxAmount += (feeAmount * Number(feeTax.tax.rate)) / 100;
      });

      total += feeAmount + feeTaxAmount;
    });
    return total;
  };

  const calculateGrandTotal = () => {
    const selectedOrdersTotal = calculateTotal();
    const feesTotal = calculateFeesTotal();
    return selectedOrdersTotal + feesTotal;
  };

  const handlePaySelected = async () => {
    if (selectedOrders.length === 0) {
      alert("Please select at least one order to pay");
      return;
    }

    // Verify all selected orders are served
    const selectedOrderObjects = orders.filter((o) =>
      selectedOrders.includes(o.id),
    );
    const allServed = selectedOrderObjects.every((o) => o.status === "SERVED");
    if (!allServed) {
      alert(
        "Only served orders can be paid. Please wait for your order to be served.",
      );
      return;
    }
    // Show tip modal if tips are enabled
    if (tipsEnabled) {
      setShowTipModal(true);
    } else {
      // Proceed directly to payment without tip
      proceedToPayment(0);
    }
  };

  const proceedToPayment = async (tipAmount: number) => {
    setShowTipModal(false);
    setPaying(true);
    try {
      if (selectedOrders.length === 1) {
        // Single order payment
        const res = await api.post(`/payment/checkout/${selectedOrders[0]}`, {
          tipAmount,
        });
        window.location.href = res.data.url;
      } else {
        // Bulk payment
        const res = await api.post("/payment/checkout/bulk", {
          orderIds: selectedOrders,
          tipAmount,
        });
        window.location.href = res.data.url;
      }
    } catch (error) {
      console.error("Error creating checkout session:", error);
      alert("Failed to create payment session");
      setPaying(false);
    }
  };

  const handleCreateNewOrder = async () => {
    // Just navigate to menu - order will be created when first item is added
    router.push(`/${locale}/r/${restaurantId}/t/${qrToken}/menu`);
  };

  const handleCallStaff = async () => {
    if (callingStaff || !tableId) return;

    setCallingStaff(true);
    try {
      await api.post(`/order/table/${tableId}/call-staff`);
      setShowStaffCalledMessage(true);
      setTimeout(() => {
        setShowStaffCalledMessage(false);
      }, 5000);
    } catch (error) {
      console.error("Error calling staff:", error);
      alert("Failed to call staff. Please try again.");
    } finally {
      setCallingStaff(false);
    }
  };

  if (loading) {
    return (
      <Box
        display="flex"
        justifyContent="center"
        alignItems="center"
        minHeight="100vh"
        bgcolor="grey.100"
      >
        <CircularProgress size={48} />
      </Box>
    );
  }

  if (orders.length === 0) {
    return (
      <Box
        display="flex"
        justifyContent="center"
        alignItems="center"
        minHeight="100vh"
        bgcolor="grey.100"
        p={2}
      >
        <Card sx={{ maxWidth: 400, textAlign: "center" }}>
          <CardContent sx={{ p: 4 }}>
            <Typography
              variant="h5"
              fontWeight="bold"
              gutterBottom
            >
              No Unpaid Orders
            </Typography>
            <Typography
              color="text.secondary"
              paragraph
            >
              You don't have any unpaid orders at the moment.
            </Typography>
            <Button
              variant="contained"
              fullWidth
              size="large"
              onClick={() =>
                router.push(`/${locale}/r/${restaurantId}/t/${qrToken}/menu`)
              }
            >
              {t("backToMenu")}
            </Button>
          </CardContent>
        </Card>
      </Box>
    );
  }

  return (
    <Box
      minHeight="100vh"
      bgcolor="grey.100"
    >
      <Container
        maxWidth="md"
        sx={{ py: 2 }}
      >
        <Card sx={{ mb: 2 }}>
          <CardContent>
            <Typography
              variant="h5"
              fontWeight="bold"
            >
              {t("yourOrders")}
            </Typography>
            {tableNumber !== null && (
              <Typography
                variant="body2"
                color="text.secondary"
              >
                {t("table")} {tableNumber}
              </Typography>
            )}
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ mt: 1 }}
            >
              {t("selectToPayNote")}
            </Typography>
          </CardContent>

          <Divider />
          <Divider />

          <Box>
            {orders.map((order, index) => {
              const isServed = order.status === "SERVED";
              const canPay = isServed;

              return (
                <Box key={order.id}>
                  <CardContent
                    sx={{
                      bgcolor: canPay ? "white" : "grey.100",
                      opacity: canPay ? 1 : 0.75,
                      "&:hover": canPay ? { bgcolor: "grey.50" } : {},
                    }}
                  >
                    <Stack
                      direction="row"
                      spacing={2}
                    >
                      <Checkbox
                        checked={selectedOrders.includes(order.id)}
                        onChange={() => toggleOrderSelection(order.id)}
                        disabled={!canPay}
                      />

                      <Box flex={1}>
                        <Stack
                          direction="row"
                          justifyContent="space-between"
                          mb={2}
                        >
                          <Box>
                            <Typography
                              variant="h6"
                              fontWeight="semibold"
                            >
                              {t("orderHash")} #{index + 1}
                            </Typography>
                            {order.customerName && (
                              <Typography
                                variant="body2"
                                fontWeight="medium"
                              >
                                👤 {order.customerName}
                              </Typography>
                            )}
                            <Typography
                              variant="body2"
                              color="text.secondary"
                            >
                              {new Date(order.createdAt).toLocaleString()}
                            </Typography>
                            <Typography
                              variant="caption"
                              color="text.disabled"
                              fontFamily="monospace"
                            >
                              ID: {order.id.slice(0, 8)}
                            </Typography>
                          </Box>
                          <Box textAlign="right">
                            <Typography
                              variant="h6"
                              fontWeight="bold"
                            >
                              ${Number(order.total).toFixed(2)}
                            </Typography>
                            <Typography variant="body2">
                              Status:{" "}
                              <Chip
                                label={t(
                                  `status.${order.status.toLowerCase()}` as any,
                                ).toUpperCase()}
                                size="small"
                                color={
                                  order.status === "SERVED"
                                    ? "success"
                                    : order.status === "READY"
                                      ? "primary"
                                      : order.status === "PREPARING"
                                        ? "warning"
                                        : "default"
                                }
                              />
                            </Typography>
                            {!canPay && (
                              <Typography
                                variant="caption"
                                color="text.secondary"
                              >
                                {t("paymentAvailableWhenServed")}
                              </Typography>
                            )}
                          </Box>
                        </Stack>

                        <Stack spacing={1}>
                          {order.orderItems.map((item) => (
                            <Box key={item.id}>
                              <Stack
                                direction="row"
                                justifyContent="space-between"
                              >
                                <Typography variant="body2">
                                  <strong>{item.quantity}x</strong>{" "}
                                  {item.menuItem.name}
                                </Typography>
                                <Typography
                                  variant="body2"
                                  color="text.secondary"
                                >
                                  $
                                  {(
                                    Number(item.itemPrice) * item.quantity
                                  ).toFixed(2)}
                                </Typography>
                              </Stack>
                              {item.subMenuItems &&
                                item.subMenuItems.length > 0 && (
                                  <Box ml={3}>
                                    {item.subMenuItems.map((si: any) => (
                                      <Stack
                                        key={si.id}
                                        direction="row"
                                        justifyContent="space-between"
                                      >
                                        <Typography
                                          variant="caption"
                                          color="text.secondary"
                                        >
                                          + {si.subMenuItemName} (×{si.quantity}
                                          )
                                        </Typography>
                                        <Typography
                                          variant="caption"
                                          color="text.secondary"
                                        >
                                          $
                                          {(
                                            Number(si.price) * si.quantity
                                          ).toFixed(2)}
                                        </Typography>
                                      </Stack>
                                    ))}
                                  </Box>
                                )}
                            </Box>
                          ))}
                        </Stack>

                        <Box
                          mt={2}
                          pt={2}
                          borderTop={1}
                          borderColor="divider"
                        >
                          <Stack spacing={0.5}>
                            <Stack
                              direction="row"
                              justifyContent="space-between"
                            >
                              <Typography
                                variant="body2"
                                color="text.secondary"
                              >
                                {t("subtotal")}
                              </Typography>
                              <Typography variant="body2">
                                ${Number(order.subtotal).toFixed(2)}
                              </Typography>
                            </Stack>
                            {/* Group taxes by type */}
                            {(() => {
                              const taxMap = new Map<
                                string,
                                {
                                  amount: number;
                                  rate: number;
                                  isInclusive: boolean;
                                }
                              >();
                              order.orderItems.forEach((item) => {
                                item.taxes?.forEach((tax) => {
                                  const existing = taxMap.get(tax.taxName);
                                  if (existing) {
                                    existing.amount += Number(tax.taxAmount);
                                  } else {
                                    taxMap.set(tax.taxName, {
                                      amount: Number(tax.taxAmount),
                                      rate: Number(tax.taxRate),
                                      isInclusive: tax.isInclusive,
                                    });
                                  }
                                });
                              });

                              return Array.from(taxMap.entries()).map(
                                ([name, data]) => (
                                  <Stack
                                    key={name}
                                    direction="row"
                                    justifyContent="space-between"
                                  >
                                    <Typography
                                      variant="body2"
                                      color="text.secondary"
                                    >
                                      {data.isInclusive
                                        ? `${t("included")}: `
                                        : ""}
                                      {name} ({data.rate}%)
                                    </Typography>
                                    <Typography variant="body2">
                                      ${data.amount.toFixed(2)}
                                    </Typography>
                                  </Stack>
                                ),
                              );
                            })()}
                            {/* Show fees only for served orders */}
                            {isServed &&
                              fees.length > 0 &&
                              fees.map((fee) => {
                                const feeAmount = Number(fee.amount);
                                let feeTaxAmount = 0;
                                fee.feeTaxes.forEach((feeTax) => {
                                  feeTaxAmount +=
                                    (feeAmount * Number(feeTax.tax.rate)) / 100;
                                });
                                const feeWithTax = feeAmount + feeTaxAmount;

                                return (
                                  <Stack
                                    key={fee.id}
                                    direction="row"
                                    justifyContent="space-between"
                                  >
                                    <Typography
                                      variant="body2"
                                      color="text.secondary"
                                    >
                                      {fee.title}
                                      {fee.feeTaxes.length > 0 && (
                                        <Typography
                                          component="span"
                                          variant="caption"
                                          color="text.disabled"
                                        >
                                          {" "}
                                          (incl.{" "}
                                          {fee.feeTaxes
                                            .map(
                                              (ft) =>
                                                `${ft.tax.name} ${ft.tax.rate}%`,
                                            )
                                            .join(", ")}
                                          )
                                        </Typography>
                                      )}
                                    </Typography>
                                    <Typography variant="body2">
                                      ${feeWithTax.toFixed(2)}
                                    </Typography>
                                  </Stack>
                                );
                              })}
                          </Stack>
                        </Box>
                      </Box>
                    </Stack>
                  </CardContent>
                  {index < orders.length - 1 && <Divider />}
                </Box>
              );
            })}
          </Box>
        </Card>

        <Card sx={{ position: "sticky", bottom: 16 }}>
          <CardContent>
            <Stack
              direction="row"
              justifyContent="space-between"
              alignItems="center"
              mb={2}
            >
              <Box>
                <Typography
                  variant="body2"
                  color="text.secondary"
                >
                  {selectedOrders.length} {t("ordersSelected")}
                </Typography>
                {fees.length > 0 && selectedOrders.length > 0 && (
                  <Stack
                    spacing={0.5}
                    mt={1}
                  >
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      gap={2}
                    >
                      <Typography
                        variant="caption"
                        color="text.secondary"
                      >
                        Orders:
                      </Typography>
                      <Typography variant="caption">
                        ${calculateTotal().toFixed(2)}
                      </Typography>
                    </Stack>
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      gap={2}
                    >
                      <Typography
                        variant="caption"
                        color="text.secondary"
                      >
                        Fees:
                      </Typography>
                      <Typography variant="caption">
                        ${calculateFeesTotal().toFixed(2)}
                      </Typography>
                    </Stack>
                  </Stack>
                )}
                <Typography
                  variant="h5"
                  fontWeight="bold"
                >
                  {t("total")}: ${calculateGrandTotal().toFixed(2)}
                </Typography>
              </Box>
              <Stack
                direction="row"
                spacing={1}
              >
                <IconButton
                  onClick={handleCallStaff}
                  disabled={callingStaff}
                  color="warning"
                  size="large"
                  sx={{
                    "&:disabled": { opacity: 0.5 },
                  }}
                >
                  <NotificationsActiveIcon fontSize="large" />
                </IconButton>
                <Button
                  startIcon={<AddIcon />}
                  onClick={handleCreateNewOrder}
                >
                  {t("newOrder")}
                </Button>
              </Stack>
            </Stack>

            <Button
              variant="contained"
              color="primary"
              fullWidth
              size="large"
              onClick={handlePaySelected}
              disabled={
                selectedOrders.length === 0 || paying || !hasStripeConfigured
              }
            >
              {paying
                ? t("processing")
                : !hasStripeConfigured
                  ? t("onlinePaymentNotAvailable")
                  : selectedOrders.length === 1
                    ? t("payNow")
                    : t("payOrdersTogether", { count: selectedOrders.length })}
            </Button>

            {!hasStripeConfigured && (
              <Alert
                severity="warning"
                sx={{ mt: 2 }}
              >
                <Typography
                  variant="body2"
                  fontWeight="bold"
                >
                  💳 {t("onlinePaymentNote")}
                </Typography>
                <Typography variant="body2">
                  {t("callStaffForPayment")}
                </Typography>
              </Alert>
            )}

            {/* Tip Modal */}
            <TipModal
              isOpen={showTipModal}
              onClose={() => setShowTipModal(false)}
              onConfirm={proceedToPayment}
              orderTotal={calculateTotal()}
            />
          </CardContent>
        </Card>
      </Container>

      {/* Staff Called Toast */}
      <Snackbar
        open={showStaffCalledMessage}
        autoHideDuration={5000}
        onClose={() => setShowStaffCalledMessage(false)}
        anchorOrigin={{ vertical: "top", horizontal: "right" }}
      >
        <Alert
          severity="success"
          variant="filled"
          sx={{ width: "100%" }}
        >
          <Typography
            variant="subtitle2"
            fontWeight="bold"
          >
            Staff Notified!
          </Typography>
          <Typography variant="body2">
            Someone will be with you shortly
          </Typography>
        </Alert>
      </Snackbar>
    </Box>
  );
}
