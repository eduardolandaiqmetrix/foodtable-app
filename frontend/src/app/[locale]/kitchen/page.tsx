"use client";

import { useQuery } from "@tanstack/react-query";
import { useAuthStore } from "@/store/authStore";
import api from "@/lib/api";
import { useEffect, useState } from "react";
import { io, Socket } from "socket.io-client";
import { useTranslations } from "next-intl";
import LanguagePicker from "@/components/LanguagePicker";
import { PermissionGate } from "@/components/PermissionGate";
import { Permission } from "@/lib/permissions";
import {
  Box,
  Container,
  Typography,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  Stack,
  Grid,
  Divider,
  Alert,
  Snackbar,
  CircularProgress,
} from "@mui/material";
import DeleteIcon from "@mui/icons-material/Delete";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import FlashOnIcon from "@mui/icons-material/FlashOn";
import ScheduleIcon from "@mui/icons-material/Schedule";
import PersonIcon from "@mui/icons-material/Person";
import AssignmentIcon from "@mui/icons-material/Assignment";
import CloseIcon from "@mui/icons-material/Close";
import NotificationsActiveIcon from "@mui/icons-material/NotificationsActive";

export default function KitchenPage() {
  const t = useTranslations("kitchen");
  const tCommon = useTranslations("common");
  const user = useAuthStore((state) => state.user);
  const [socket, setSocket] = useState<Socket | null>(null);
  const [itemToRemove, setItemToRemove] = useState<{
    id: string;
    name: string;
    quantity: number;
  } | null>(null);
  const [selectedQuantity, setSelectedQuantity] = useState(1);
  const [showError, setShowError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [staffCallNotifications, setStaffCallNotifications] = useState<
    Array<{
      id: string;
      tableNumber: number | string;
      timestamp: Date;
    }>
  >([]);

  const {
    data: orders,
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ["kitchen-orders"],
    queryFn: async () => {
      const response = await api.get("/kitchen/orders");
      return response.data;
    },
    refetchInterval: 10000, // Poll every 10 seconds as backup
  });

  const { data: restaurantSettings } = useQuery({
    queryKey: ["restaurant-settings"],
    queryFn: async () => {
      const response = await api.get("/admin/theme");
      return response.data;
    },
  });

  useEffect(() => {
    if (!user) return;

    // Request notification permission
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }

    // Connect to Socket.IO
    const newSocket = io(`${process.env.NEXT_PUBLIC_API_URL}/kitchen`, {
      transports: ["websocket"],
    });

    newSocket.on("connect", () => {
      console.log("Connected to kitchen socket");
      newSocket.emit("join", `restaurant:${user.restaurantId}`);
    });

    newSocket.on("order.created", () => {
      console.log("New order received");
      refetch();

      // Show browser notification
      if ("Notification" in window && Notification.permission === "granted") {
        new Notification("🔔 New Order!", {
          body: "A new order has been placed in the kitchen.",
          icon: "/favicon.ico",
          badge: "/favicon.ico",
          tag: "new-order",
          requireInteraction: false,
        });
      }
    });

    newSocket.on("order.updated", () => {
      console.log("Order updated");
      refetch();
    });

    newSocket.on(
      "staff.called",
      (data: { tableNumber: number | string; timestamp: Date }) => {
        console.log("Staff called for table:", data.tableNumber);
        const notificationId = `${data.tableNumber}-${Date.now()}`;
        const newNotification = {
          id: notificationId,
          tableNumber: data.tableNumber,
          timestamp: data.timestamp,
        };

        setStaffCallNotifications((prev) => [...prev, newNotification]);

        // Show browser notification
        if ("Notification" in window && Notification.permission === "granted") {
          new Notification("🔔 Table Needs Help!", {
            body: `Table ${data.tableNumber} is requesting assistance`,
            icon: "/favicon.ico",
            badge: "/favicon.ico",
            tag: `staff-call-${notificationId}`,
            requireInteraction: true,
          });
        }

        // Play notification sound if available
        if (typeof Audio !== "undefined") {
          const audio = new Audio("/notification.mp3");
          audio.play().catch((e) => console.log("Audio play failed:", e));
        }

        // Auto-dismiss after 10 seconds
        setTimeout(() => {
          setStaffCallNotifications((prev) =>
            prev.filter((n) => n.id !== notificationId),
          );
        }, 10000);
      },
    );

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
    };
  }, [user, refetch]);

  // Update current time every second for timer
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const handleUpdateStatus = async (orderId: string, status: string) => {
    try {
      await api.patch(`/order/${orderId}/status`, { status });
      refetch();
    } catch (error) {
      console.error("Failed to update status:", error);
    }
  };

  const handleRemoveItem = async (
    orderItemId: string,
    itemName: string,
    quantity: number,
  ) => {
    setItemToRemove({ id: orderItemId, name: itemName, quantity });
    setSelectedQuantity(quantity); // Default to removing all
  };

  const confirmRemoveItem = async () => {
    if (!itemToRemove) return;

    try {
      await api.delete(`/order/items/${itemToRemove.id}`, {
        data: { quantity: selectedQuantity },
      });
      setItemToRemove(null);
      setSelectedQuantity(1);
      refetch();
    } catch (error: any) {
      setShowError(error.response?.data?.message || t("removeItemError"));
      setItemToRemove(null);
      setSelectedQuantity(1);
      console.error("Failed to remove item:", error);
    }
  };

  const handleCancelOrder = async (orderId: string) => {
    try {
      await api.patch(`/order/${orderId}/cancel`);
      refetch();
    } catch (error: any) {
      setShowError(
        error.response?.data?.message ||
          t("cancelOrderError") ||
          "Failed to cancel order",
      );
      console.error("Failed to cancel order:", error);
    }
  };

  const getElapsedMinutes = (createdAt: string) => {
    return Math.floor(
      (currentTime.getTime() - new Date(createdAt).getTime()) / 1000 / 60,
    );
  };

  const getOrderStatus = (elapsedMinutes: number) => {
    const threshold1 = restaurantSettings?.warningThreshold1 ?? 5;
    const threshold2 = restaurantSettings?.warningThreshold2 ?? 10;
    const threshold3 = restaurantSettings?.warningThreshold3 ?? 15;

    if (elapsedMinutes >= threshold3) {
      return {
        label: `🔴 ${t("statusCritical")}`,
        color: "bg-red-100 text-red-800 border-red-300",
      };
    } else if (elapsedMinutes >= threshold2) {
      return {
        label: `🟠 ${t("statusUrgent")}`,
        color: "bg-orange-100 text-orange-800 border-orange-300",
      };
    } else if (elapsedMinutes >= threshold1) {
      return {
        label: `🟡 ${t("statusAttention")}`,
        color: "bg-yellow-100 text-yellow-800 border-yellow-300",
      };
    } else {
      return {
        label: `🟢 ${t("statusFresh")}`,
        color: "bg-green-100 text-green-800 border-green-300",
      };
    }
  };

  const formatTimer = (minutes: number) => {
    const hrs = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hrs > 0) {
      return `${hrs}h ${mins}m`;
    }
    return `${mins}m`;
  };

  if (isLoading) {
    return (
      <Box
        display="flex"
        justifyContent="center"
        alignItems="center"
        minHeight="100vh"
      >
        <CircularProgress size={48} />
      </Box>
    );
  }

  return (
    <Container
      maxWidth="xl"
      sx={{ py: 3 }}
    >
      <Stack spacing={3}>
        <Box>
          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="flex-start"
            mb={1}
          >
            <Typography
              variant="h4"
              component="h1"
              fontWeight="bold"
            >
              {t("title")}
            </Typography>
            <LanguagePicker />
          </Stack>
          <Typography
            variant="body2"
            color="text.secondary"
          >
            {orders?.length || 0}{" "}
            {orders?.length !== 1 ? t("activeOrdersPlural") : t("activeOrders")}
          </Typography>
        </Box>

        {orders?.length === 0 ? (
          <Card>
            <CardContent sx={{ py: 8, textAlign: "center" }}>
              <Typography
                variant="body1"
                color="text.secondary"
              >
                {t("noOrders")}
              </Typography>
            </CardContent>
          </Card>
        ) : (
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "1fr",
                md: "repeat(2, 1fr)",
                xl: "repeat(3, 1fr)",
              },
              gap: 3,
            }}
          >
            {orders?.map((order: any) => {
              const elapsedMinutes = getElapsedMinutes(order.createdAt);
              const threshold3 = restaurantSettings?.warningThreshold3 ?? 15;
              const isCritical = elapsedMinutes >= threshold3;
              const statusInfo = getOrderStatus(elapsedMinutes);

              return (
                <Box key={order.id}>
                  <Card
                    sx={{
                      borderTop: 4,
                      borderColor: isCritical ? "error.main" : "primary.main",
                      height: "100%",
                    }}
                  >
                    <CardContent>
                      <Stack
                        direction="row"
                        justifyContent="space-between"
                        alignItems="flex-start"
                        mb={2}
                      >
                        <Box flex={1}>
                          <Typography
                            variant="h6"
                            fontWeight="bold"
                            gutterBottom
                          >
                            {t("table")} {order.table?.tableNumber}
                          </Typography>
                          {order.customerName && (
                            <Stack
                              direction="row"
                              alignItems="center"
                              spacing={0.5}
                              mb={0.5}
                            >
                              <PersonIcon fontSize="small" />
                              <Typography
                                variant="body2"
                                fontWeight="medium"
                              >
                                {order.customerName}
                              </Typography>
                            </Stack>
                          )}
                          {order.assignedToUser && (
                            <Stack
                              direction="row"
                              alignItems="center"
                              spacing={0.5}
                              mb={0.5}
                            >
                              <AssignmentIcon
                                fontSize="small"
                                color="primary"
                              />
                              <Typography
                                variant="caption"
                                color="primary"
                              >
                                Assigned to: {order.assignedToUser.name}
                              </Typography>
                            </Stack>
                          )}
                          <Typography
                            variant="caption"
                            color="text.secondary"
                          >
                            {new Date(order.createdAt).toLocaleTimeString()}
                          </Typography>
                          <Stack
                            direction="row"
                            alignItems="center"
                            spacing={1}
                            mt={1}
                          >
                            <Stack
                              direction="row"
                              alignItems="center"
                              spacing={0.5}
                            >
                              <AccessTimeIcon fontSize="small" />
                              <Typography
                                variant="body1"
                                fontWeight="bold"
                              >
                                {formatTimer(
                                  getElapsedMinutes(order.createdAt),
                                )}
                              </Typography>
                            </Stack>
                            <Typography
                              variant="caption"
                              sx={{
                                px: 1,
                                py: 0.5,
                                borderRadius: 2,
                                border: 1,
                              }}
                            >
                              {
                                getOrderStatus(
                                  getElapsedMinutes(order.createdAt),
                                ).label
                              }
                            </Typography>
                          </Stack>
                          {order.preparedAt && order.status === "PREPARING" && (
                            <Typography
                              variant="caption"
                              color="primary"
                              sx={{ display: "block", mt: 0.5 }}
                            >
                              🔥 {t("inPrepFor")}{" "}
                              {Math.round(
                                (new Date().getTime() -
                                  new Date(order.preparedAt).getTime()) /
                                  1000 /
                                  60,
                              )}{" "}
                              min
                            </Typography>
                          )}
                        </Box>
                        <Chip
                          label={
                            order.status === "PENDING"
                              ? t("statusPending")
                              : order.status === "PREPARING"
                                ? t("statusPreparing")
                                : order.status === "READY"
                                  ? t("statusReady")
                                  : order.status === "CANCELLED"
                                    ? t("statusCancelled")
                                    : t("statusServed")
                          }
                          color={
                            order.status === "PENDING"
                              ? "warning"
                              : order.status === "PREPARING"
                                ? "info"
                                : order.status === "CANCELLED"
                                  ? "error"
                                  : "success"
                          }
                          size="small"
                        />
                      </Stack>

                      <Stack
                        spacing={2}
                        mb={3}
                      >
                        {order.orderItems?.map((item: any) => (
                          <Box
                            key={item.id}
                            sx={{
                              borderBottom: 1,
                              borderColor: "divider",
                              pb: 1.5,
                            }}
                          >
                            <Stack
                              direction="row"
                              justifyContent="space-between"
                              alignItems="flex-start"
                              spacing={1}
                            >
                              <Box
                                flex={1}
                                minWidth={0}
                              >
                                <Stack
                                  direction="row"
                                  alignItems="center"
                                  spacing={1}
                                  flexWrap="wrap"
                                >
                                  <Typography
                                    variant="body2"
                                    fontWeight="semibold"
                                  >
                                    {item.menuItem.name}
                                  </Typography>
                                  {item.menuItem.preparationSpeed && (
                                    <Chip
                                      icon={
                                        item.menuItem.preparationSpeed ===
                                        "FAST" ? (
                                          <FlashOnIcon />
                                        ) : item.menuItem.preparationSpeed ===
                                          "MEDIUM" ? (
                                          <AccessTimeIcon />
                                        ) : (
                                          <ScheduleIcon />
                                        )
                                      }
                                      label={item.menuItem.preparationSpeed}
                                      size="small"
                                      color={
                                        item.menuItem.preparationSpeed ===
                                        "FAST"
                                          ? "success"
                                          : item.menuItem.preparationSpeed ===
                                              "MEDIUM"
                                            ? "warning"
                                            : "default"
                                      }
                                      sx={{ height: 20 }}
                                    />
                                  )}
                                </Stack>
                                <Typography
                                  variant="caption"
                                  color="text.secondary"
                                >
                                  Qty: {item.quantity}
                                </Typography>
                                {item.subMenuItems &&
                                  item.subMenuItems.length > 0 && (
                                    <Box
                                      ml={2}
                                      mt={0.5}
                                    >
                                      {item.subMenuItems.map((si: any) => (
                                        <Typography
                                          key={si.id}
                                          variant="caption"
                                          color="text.secondary"
                                          display="block"
                                        >
                                          + {si.subMenuItemName} (×{si.quantity}
                                          ) +$
                                          {(si.price * si.quantity).toFixed(2)}
                                        </Typography>
                                      ))}
                                    </Box>
                                  )}
                                {item.notes && (
                                  <Typography
                                    variant="caption"
                                    color="primary"
                                    sx={{ display: "block", mt: 0.5 }}
                                  >
                                    📝 {item.notes}
                                  </Typography>
                                )}
                                {item.allergies && (
                                  <Typography
                                    variant="caption"
                                    color="error"
                                    sx={{ display: "block", mt: 0.5 }}
                                  >
                                    ⚠️ Allergies: {item.allergies}
                                  </Typography>
                                )}
                              </Box>
                              {!order.paid && (
                                <IconButton
                                  onClick={() =>
                                    handleRemoveItem(
                                      item.id,
                                      item.menuItem.name,
                                      item.quantity,
                                    )
                                  }
                                  color="error"
                                  size="small"
                                  title={t("removeItem")}
                                >
                                  <DeleteIcon fontSize="small" />
                                </IconButton>
                              )}
                            </Stack>
                          </Box>
                        ))}
                      </Stack>

                      <Stack spacing={1.5}>
                        <PermissionGate
                          permission={Permission.UPDATE_KITCHEN_STATUS}
                        >
                          {order.status === "PENDING" && (
                            <Button
                              variant="contained"
                              color="primary"
                              fullWidth
                              onClick={() =>
                                handleUpdateStatus(order.id, "PREPARING")
                              }
                            >
                              {t("startPreparing")}
                            </Button>
                          )}
                          {order.status === "PREPARING" && (
                            <Button
                              variant="contained"
                              color="success"
                              fullWidth
                              onClick={() =>
                                handleUpdateStatus(order.id, "READY")
                              }
                            >
                              {t("markReady")}
                            </Button>
                          )}
                          {order.status === "READY" && (
                            <Button
                              variant="contained"
                              sx={{
                                bgcolor: "grey.600",
                                "&:hover": { bgcolor: "grey.700" },
                              }}
                              fullWidth
                              onClick={() =>
                                handleUpdateStatus(order.id, "SERVED")
                              }
                            >
                              {t("markServed")}
                            </Button>
                          )}
                        </PermissionGate>
                        <PermissionGate permission={Permission.CANCEL_ORDER}>
                          {!order.isPaid && order.status !== "CANCELLED" && (
                            <Button
                              variant="contained"
                              color="error"
                              fullWidth
                              onClick={() => handleCancelOrder(order.id)}
                            >
                              {t("cancelOrder") || "Cancel Order"}
                            </Button>
                          )}
                        </PermissionGate>
                      </Stack>
                    </CardContent>
                  </Card>
                </Box>
              );
            })}
          </Box>
        )}
      </Stack>

      {/* Confirmation Dialog */}
      <Dialog
        open={!!itemToRemove}
        onClose={() => {
          setItemToRemove(null);
          setSelectedQuantity(1);
        }}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>{t("confirmRemoveItem")}</DialogTitle>
        <DialogContent>
          <Typography gutterBottom>&quot;{itemToRemove?.name}&quot;</Typography>

          {itemToRemove?.quantity && itemToRemove.quantity > 1 && (
            <Box mt={2}>
              <Typography
                variant="body2"
                fontWeight="medium"
                gutterBottom
              >
                {t("quantityToRemove") || "Quantity to remove"}
              </Typography>
              <Stack
                direction="row"
                alignItems="center"
                spacing={2}
                mt={1}
              >
                <IconButton
                  onClick={() =>
                    setSelectedQuantity(Math.max(1, selectedQuantity - 1))
                  }
                  sx={{ border: 1, borderColor: "divider" }}
                >
                  -
                </IconButton>
                <Box
                  flex={1}
                  textAlign="center"
                >
                  <Typography
                    variant="h5"
                    component="span"
                    fontWeight="semibold"
                  >
                    {selectedQuantity}
                  </Typography>
                  <Typography
                    variant="body2"
                    component="span"
                    color="text.secondary"
                    ml={1}
                  >
                    / {itemToRemove.quantity}
                  </Typography>
                </Box>
                <IconButton
                  onClick={() =>
                    setSelectedQuantity(
                      Math.min(itemToRemove.quantity, selectedQuantity + 1),
                    )
                  }
                  sx={{ border: 1, borderColor: "divider" }}
                >
                  +
                </IconButton>
              </Stack>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => {
              setItemToRemove(null);
              setSelectedQuantity(1);
            }}
          >
            {tCommon("cancel")}
          </Button>
          <Button
            onClick={confirmRemoveItem}
            variant="contained"
            color="error"
          >
            {tCommon("confirm") || "Remove"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Error Dialog */}
      <Dialog
        open={!!showError}
        onClose={() => setShowError(null)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle color="error">{tCommon("error") || "Error"}</DialogTitle>
        <DialogContent>
          <Typography>{showError}</Typography>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => setShowError(null)}
            variant="contained"
            color="inherit"
          >
            {tCommon("close") || "Close"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Staff Called Notification Snackbars - Stacked */}
      <Box sx={{ position: "fixed", top: 16, right: 16, zIndex: 1400 }}>
        <Stack spacing={2}>
          {staffCallNotifications.map((notification) => (
            <Snackbar
              key={notification.id}
              open={true}
              anchorOrigin={{ vertical: "top", horizontal: "right" }}
              sx={{ position: "relative" }}
            >
              <Alert
                severity="warning"
                icon={<NotificationsActiveIcon fontSize="large" />}
                onClose={() =>
                  setStaffCallNotifications((prev) =>
                    prev.filter((n) => n.id !== notification.id),
                  )
                }
                sx={{
                  width: "100%",
                  maxWidth: 400,
                  borderLeft: 4,
                  borderColor: "warning.dark",
                }}
              >
                <Typography
                  variant="subtitle1"
                  fontWeight="bold"
                >
                  Table {notification.tableNumber} Needs Help!
                </Typography>
                <Typography variant="body2">
                  Customer is requesting assistance
                </Typography>
                <Typography
                  variant="caption"
                  color="text.secondary"
                >
                  {new Date(notification.timestamp).toLocaleTimeString()}
                </Typography>
              </Alert>
            </Snackbar>
          ))}
        </Stack>
      </Box>
    </Container>
  );
}
