"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import Link from "next/link";
import { useState, useEffect } from "react";
import { io, Socket } from "socket.io-client";
import { useAuthStore } from "@/store/authStore";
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
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Stack,
  CircularProgress,
  Alert,
  Snackbar,
  Divider,
  IconButton,
  Collapse,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Radio,
  RadioGroup,
  FormControlLabel,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import QrCodeIcon from "@mui/icons-material/QrCode";
import VisibilityIcon from "@mui/icons-material/Visibility";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import CloseIcon from "@mui/icons-material/Close";
import React from "react";

export default function AdminTablesPage() {
  const [expandedTableId, setExpandedTableId] = useState<string | null>(null);
  const [markPaidModalOpen, setMarkPaidModalOpen] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<
    "CASH" | "CARD" | "STRIPE"
  >("CASH");
  const [cardIdentifier, setCardIdentifier] = useState("");
  const [staffCallNotification, setStaffCallNotification] = useState<{
    tableNumber: number | string;
    timestamp: Date;
  } | null>(null);
  const [socket, setSocket] = useState<Socket | null>(null);
  const user = useAuthStore((state) => state.user);
  const queryClient = useQueryClient();

  const { data: tables, isLoading } = useQuery({
    queryKey: ["admin-tables"],
    queryFn: async () => {
      const response = await api.get("/admin/tables");
      return response.data;
    },
  });

  const { data: tableOrders } = useQuery({
    queryKey: ["table-orders", expandedTableId],
    queryFn: async () => {
      if (!expandedTableId) return null;
      const response = await api.get(`/admin/tables/${expandedTableId}/orders`);
      return response.data;
    },
    enabled: !!expandedTableId,
  });

  const markPaidMutation = useMutation({
    mutationFn: async ({
      orderId,
      paymentMethod,
      cardIdentifier,
    }: {
      orderId: string;
      paymentMethod: "CASH" | "CARD" | "STRIPE";
      cardIdentifier?: string;
    }) => {
      return api.patch(`/admin/orders/${orderId}/mark-paid`, {
        paymentMethod,
        cardIdentifier,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["table-orders"] });
      setMarkPaidModalOpen(false);
      setSelectedOrderId(null);
      setCardIdentifier("");
    },
  });

  const handleOpenMarkPaidModal = (orderId: string) => {
    setSelectedOrderId(orderId);
    setPaymentMethod("CASH");
    setCardIdentifier("");
    setMarkPaidModalOpen(true);
  };

  const handleMarkAsPaid = () => {
    if (!selectedOrderId) return;
    markPaidMutation.mutate({
      orderId: selectedOrderId,
      paymentMethod,
      cardIdentifier: paymentMethod === "CARD" ? cardIdentifier : undefined,
    });
  };

  const handleUpdateStatus = async (orderId: string, status: string) => {
    try {
      await api.patch(`/order/${orderId}/status`, { status });
      queryClient.invalidateQueries({ queryKey: ["table-orders"] });
    } catch (error) {
      console.error("Failed to update status:", error);
    }
  };

  const handleViewQR = async (tableId: string) => {
    try {
      const response = await api.get(`/admin/tables/${tableId}/qr`);
      const { qrCodeDataUrl, qrUrl } = response.data;

      // Open QR code in new window
      const win = window.open("", "_blank");
      if (win) {
        win.document.write(`
          <html>
            <head><title>QR Code</title></head>
            <body style="display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100vh;font-family:sans-serif;">
              <h2>Table ${response.data.table.tableNumber} QR Code</h2>
              <img src="${qrCodeDataUrl}" alt="QR Code" style="max-width:400px;"/>
              <a href="${qrUrl}" target="_blank" style="font-size:12px;margin-top:20px;text-decoration:none;word-break:break-all;text-align:center;max-width:600px;">${qrUrl}</a>
            </body>
          </html>
        `);
      }
    } catch (error) {
      console.error("Failed to generate QR code:", error);
    }
  };

  useEffect(() => {
    if (!user) {
      console.log("Admin tables: No user found, skipping socket connection");
      return;
    }

    console.log(
      "Admin tables: Setting up socket connection for restaurant:",
      user.restaurantId,
    );

    // Connect to Socket.IO for real-time notifications
    const newSocket = io(`${process.env.NEXT_PUBLIC_API_URL}/kitchen`, {
      transports: ["websocket"],
    });

    // Set up event listeners BEFORE connecting
    newSocket.on(
      "staff.called",
      (data: { tableNumber: number | string; timestamp: Date }) => {
        console.log(
          "Admin tables: Staff called event received for table:",
          data.tableNumber,
          data,
        );
        console.log("Admin tables: Setting notification state");
        setStaffCallNotification(data);

        // Play notification sound if available
        if (typeof Audio !== "undefined") {
          const audio = new Audio("/notification.mp3");
          audio.play().catch((e) => console.log("Audio play failed:", e));
        }

        // Auto-dismiss after 10 seconds
        setTimeout(() => {
          console.log("Admin tables: Auto-dismissing notification");
          setStaffCallNotification(null);
        }, 10000);
      },
    );

    // Add test listener for ALL events
    newSocket.onAny((eventName, ...args) => {
      console.log("Admin tables: Received event:", eventName, args);
    });

    newSocket.on("connect", () => {
      console.log(
        "Admin tables: Connected to kitchen socket with ID:",
        newSocket.id,
      );
      const room = `restaurant:${user.restaurantId}`;
      console.log("Admin tables: Joining room:", room);
      newSocket.emit("join", room);
    });

    newSocket.on("joined", (data) => {
      console.log("Admin tables: Successfully joined room:", data);
    });

    setSocket(newSocket);

    return () => {
      console.log("Admin tables: Disconnecting socket");
      newSocket.disconnect();
    };
  }, [user]);

  if (isLoading) {
    return (
      <Box
        display="flex"
        justifyContent="center"
        alignItems="center"
        minHeight="400px"
      >
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Container
      maxWidth="xl"
      sx={{ py: { xs: 2, sm: 3 } }}
    >
      {/* Staff Call Notification */}
      <Snackbar
        open={!!staffCallNotification}
        anchorOrigin={{ vertical: "top", horizontal: "center" }}
        sx={{ top: { xs: 70, sm: 80 } }}
      >
        <Alert
          severity="warning"
          variant="filled"
          action={
            <IconButton
              size="small"
              color="inherit"
              onClick={() => setStaffCallNotification(null)}
            >
              <CloseIcon fontSize="small" />
            </IconButton>
          }
          icon={false}
          sx={{ fontSize: { xs: "0.875rem", sm: "1rem" } }}
        >
          🔔 Table {staffCallNotification?.tableNumber} needs staff assistance!
        </Alert>
      </Snackbar>

      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="center"
        mb={{ xs: 2, sm: 3 }}
      >
        <Typography
          variant="h4"
          component="h1"
          fontWeight="bold"
        >
          Tables
        </Typography>
      </Stack>

      {/* Mobile Card View */}
      <Box sx={{ display: { xs: "block", sm: "none" } }}>
        <Stack spacing={1.5}>
          {tables?.map((table: any) => (
            <Card key={table.id}>
              <CardContent>
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="center"
                  mb={1.5}
                >
                  <Typography
                    variant="h6"
                    fontWeight={600}
                  >
                    Table {table.tableNumber}
                  </Typography>
                  <Chip
                    label={table.activeOrderId ? "Occupied" : "Available"}
                    color={table.activeOrderId ? "success" : "default"}
                    size="small"
                  />
                </Stack>
                <Stack spacing={1}>
                  <Button
                    component={Link}
                    href={`/admin/tables/${table.id}/create-order`}
                    variant="contained"
                    fullWidth
                    size="small"
                    startIcon={<AddIcon />}
                  >
                    Create Order
                  </Button>
                  <Button
                    onClick={() => handleViewQR(table.id)}
                    variant="outlined"
                    fullWidth
                    size="small"
                    startIcon={<QrCodeIcon />}
                  >
                    View QR Code
                  </Button>
                  <Button
                    onClick={() =>
                      setExpandedTableId(
                        expandedTableId === table.id ? null : table.id,
                      )
                    }
                    variant="outlined"
                    fullWidth
                    size="small"
                    endIcon={
                      expandedTableId === table.id ? (
                        <ExpandLessIcon />
                      ) : (
                        <ExpandMoreIcon />
                      )
                    }
                  >
                    {expandedTableId === table.id ? "Hide" : "View"} Orders
                  </Button>
                </Stack>
                <Collapse
                  in={expandedTableId === table.id}
                  timeout="auto"
                >
                  {tableOrders && (
                    <Box
                      mt={2}
                      pt={2}
                      borderTop={1}
                      borderColor="divider"
                    >
                      {tableOrders.length > 0 ? (
                        <Stack spacing={2}>
                          <Typography
                            variant="subtitle2"
                            fontWeight={600}
                          >
                            Order History ({tableOrders.length})
                          </Typography>
                          {tableOrders.map((order: any) => (
                            <Card
                              key={order.id}
                              variant="outlined"
                            >
                              <CardContent sx={{ p: 1.5 }}>
                                <Stack
                                  direction="row"
                                  justifyContent="space-between"
                                  alignItems="flex-start"
                                  mb={1}
                                >
                                  <Box>
                                    <Typography
                                      variant="caption"
                                      color="text.secondary"
                                    >
                                      Order #{order.id.slice(0, 8)}
                                    </Typography>
                                    {order.customerName && (
                                      <Typography
                                        variant="body2"
                                        fontWeight={500}
                                      >
                                        👤 {order.customerName}
                                      </Typography>
                                    )}
                                    <Typography
                                      variant="caption"
                                      color="text.secondary"
                                    >
                                      {new Date(
                                        order.createdAt,
                                      ).toLocaleString()}
                                    </Typography>
                                  </Box>
                                  <Chip
                                    label={order.status}
                                    size="small"
                                    color={
                                      order.status === "PENDING"
                                        ? "warning"
                                        : order.status === "PREPARING"
                                          ? "info"
                                          : order.status === "READY"
                                            ? "success"
                                            : order.status === "SERVED"
                                              ? "secondary"
                                              : "default"
                                    }
                                  />
                                </Stack>
                                <Stack
                                  spacing={0.5}
                                  mb={1}
                                >
                                  {order.orderItems
                                    ?.slice(0, 3)
                                    .map((item: any) => (
                                      <Box key={item.id}>
                                        <Stack
                                          direction="row"
                                          justifyContent="space-between"
                                          sx={{ fontSize: "0.75rem" }}
                                        >
                                          <Typography variant="caption">
                                            {item.quantity}x{" "}
                                            {item.menuItem.name}
                                          </Typography>
                                          <Typography variant="caption">
                                            ${Number(item.itemPrice).toFixed(2)}
                                          </Typography>
                                        </Stack>
                                        {item.subMenuItems &&
                                          item.subMenuItems.length > 0 &&
                                          item.subMenuItems.map((si: any) => (
                                            <Typography
                                              key={si.id}
                                              variant="caption"
                                              color="text.secondary"
                                              sx={{ ml: 2, display: "block" }}
                                            >
                                              + {si.subMenuItemName} (×
                                              {si.quantity}) +$
                                              {(si.price * si.quantity).toFixed(
                                                2,
                                              )}
                                            </Typography>
                                          ))}
                                      </Box>
                                    ))}
                                  {order.orderItems?.length > 3 && (
                                    <Typography
                                      variant="caption"
                                      color="text.secondary"
                                    >
                                      +{order.orderItems.length - 3} more items
                                    </Typography>
                                  )}
                                </Stack>
                                <Divider sx={{ my: 1 }} />
                                <Stack
                                  direction="row"
                                  justifyContent="space-between"
                                  alignItems="center"
                                >
                                  <Box>
                                    <Typography
                                      variant="caption"
                                      color={
                                        order.paid
                                          ? "success.main"
                                          : "warning.main"
                                      }
                                      fontWeight={600}
                                    >
                                      {order.paid ? "✓ Paid" : "Unpaid"}
                                    </Typography>
                                    {order.paid && order.paymentMethod && (
                                      <Typography
                                        variant="caption"
                                        color="text.secondary"
                                        display="block"
                                      >
                                        {order.paymentMethod === "CASH"
                                          ? "💵 Cash"
                                          : "💳 Card"}
                                      </Typography>
                                    )}
                                  </Box>
                                  <Stack
                                    alignItems="flex-end"
                                    spacing={0.5}
                                  >
                                    <Typography
                                      variant="caption"
                                      fontWeight="bold"
                                    >
                                      ${Number(order.total).toFixed(2)}
                                    </Typography>
                                    {!order.paid && (
                                      <Button
                                        size="small"
                                        variant="contained"
                                        color="success"
                                        onClick={() =>
                                          handleOpenMarkPaidModal(order.id)
                                        }
                                        sx={{ fontSize: "0.625rem", py: 0.25 }}
                                      >
                                        Mark Paid
                                      </Button>
                                    )}
                                  </Stack>
                                </Stack>
                                {!order.paid && (
                                  <Box
                                    mt={1}
                                    pt={1}
                                    borderTop={1}
                                    borderColor="divider"
                                  >
                                    <Stack spacing={0.5}>
                                      {order.status === "PENDING" && (
                                        <Button
                                          size="small"
                                          variant="contained"
                                          fullWidth
                                          onClick={() =>
                                            handleUpdateStatus(
                                              order.id,
                                              "PREPARING",
                                            )
                                          }
                                        >
                                          Start Preparing
                                        </Button>
                                      )}
                                      {order.status === "PREPARING" && (
                                        <Button
                                          size="small"
                                          variant="contained"
                                          color="success"
                                          fullWidth
                                          onClick={() =>
                                            handleUpdateStatus(
                                              order.id,
                                              "READY",
                                            )
                                          }
                                        >
                                          Mark Ready
                                        </Button>
                                      )}
                                      {order.status === "READY" && (
                                        <Button
                                          size="small"
                                          variant="contained"
                                          color="secondary"
                                          fullWidth
                                          onClick={() =>
                                            handleUpdateStatus(
                                              order.id,
                                              "SERVED",
                                            )
                                          }
                                        >
                                          Mark Served
                                        </Button>
                                      )}
                                    </Stack>
                                  </Box>
                                )}
                              </CardContent>
                            </Card>
                          ))}
                        </Stack>
                      ) : (
                        <Typography
                          variant="body2"
                          color="text.secondary"
                          textAlign="center"
                          py={1}
                        >
                          No orders for this table yet
                        </Typography>
                      )}
                    </Box>
                  )}
                </Collapse>
              </CardContent>
            </Card>
          ))}
        </Stack>
      </Box>

      {/* Desktop Table View */}
      <TableContainer
        component={Paper}
        sx={{ display: { xs: "none", sm: "block" } }}
      >
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Table Number</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {tables?.map((table: any) => (
              <React.Fragment key={table.id}>
                <TableRow hover>
                  <TableCell>
                    <Typography fontWeight="600">
                      Table {table.tableNumber}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={table.activeOrderId ? "Occupied" : "Available"}
                      color={table.activeOrderId ? "success" : "default"}
                      size="small"
                    />
                  </TableCell>
                  <TableCell>
                    <Stack
                      direction="row"
                      spacing={1}
                    >
                      <Button
                        component={Link}
                        href={`/admin/tables/${table.id}/create-order`}
                        size="small"
                        startIcon={<AddIcon />}
                      >
                        Create Order
                      </Button>
                      <Button
                        onClick={() => handleViewQR(table.id)}
                        size="small"
                      >
                        View QR Code
                      </Button>
                      <Button
                        onClick={() =>
                          setExpandedTableId(
                            expandedTableId === table.id ? null : table.id,
                          )
                        }
                        size="small"
                      >
                        {expandedTableId === table.id ? "Hide" : "View"} Orders
                      </Button>
                    </Stack>
                  </TableCell>
                </TableRow>
                {expandedTableId === table.id && (
                  <TableRow>
                    <TableCell
                      colSpan={3}
                      sx={{ bgcolor: "grey.50", p: 3 }}
                    >
                      {tableOrders && tableOrders.length > 0 ? (
                        <Stack spacing={2}>
                          <Typography
                            variant="h6"
                            fontWeight="600"
                            color="text.secondary"
                          >
                            Order History ({tableOrders.length})
                          </Typography>
                          {tableOrders.map((order: any) => (
                            <Card
                              key={order.id}
                              variant="outlined"
                            >
                              <CardContent>
                                <Stack
                                  direction="row"
                                  justifyContent="space-between"
                                  alignItems="flex-start"
                                  sx={{ mb: 2 }}
                                >
                                  <Box>
                                    <Typography
                                      variant="body2"
                                      color="text.secondary"
                                    >
                                      Order #{order.id.slice(0, 8)}
                                    </Typography>
                                    {order.customerName && (
                                      <Typography
                                        variant="body2"
                                        fontWeight="500"
                                      >
                                        👤 {order.customerName}
                                      </Typography>
                                    )}
                                    <Typography
                                      variant="caption"
                                      color="text.secondary"
                                    >
                                      {new Date(
                                        order.createdAt,
                                      ).toLocaleString()}
                                    </Typography>
                                  </Box>
                                  <Chip
                                    label={order.status}
                                    color={
                                      order.status === "PENDING"
                                        ? "warning"
                                        : order.status === "PREPARING"
                                          ? "info"
                                          : order.status === "READY"
                                            ? "success"
                                            : order.status === "SERVED"
                                              ? "secondary"
                                              : "default"
                                    }
                                    size="small"
                                  />
                                </Stack>
                                <Stack
                                  spacing={1}
                                  divider={<Divider />}
                                >
                                  {order.orderItems?.map((item: any) => (
                                    <Stack
                                      key={item.id}
                                      direction="row"
                                      justifyContent="space-between"
                                      alignItems="flex-start"
                                    >
                                      <Box sx={{ flex: 1 }}>
                                        <Stack
                                          direction="row"
                                          spacing={1}
                                          alignItems="center"
                                        >
                                          <Typography
                                            variant="body2"
                                            fontWeight="500"
                                          >
                                            {item.menuItem.name}
                                          </Typography>
                                          {item.menuItem.preparationSpeed && (
                                            <Chip
                                              label={
                                                item.menuItem
                                                  .preparationSpeed === "FAST"
                                                  ? "⚡"
                                                  : item.menuItem
                                                        .preparationSpeed ===
                                                      "MEDIUM"
                                                    ? "⏱️"
                                                    : "🕐"
                                              }
                                              size="small"
                                              color={
                                                item.menuItem
                                                  .preparationSpeed === "FAST"
                                                  ? "success"
                                                  : item.menuItem
                                                        .preparationSpeed ===
                                                      "MEDIUM"
                                                    ? "warning"
                                                    : "default"
                                              }
                                              sx={{ height: 20 }}
                                            />
                                          )}
                                        </Stack>
                                        <Typography
                                          variant="body2"
                                          color="text.secondary"
                                        >
                                          Qty: {item.quantity}
                                        </Typography>
                                        {item.subMenuItems &&
                                          item.subMenuItems.length > 0 && (
                                            <Box sx={{ ml: 2, mt: 0.5 }}>
                                              {item.subMenuItems.map(
                                                (si: any) => (
                                                  <Typography
                                                    key={si.id}
                                                    variant="caption"
                                                    color="text.secondary"
                                                    display="block"
                                                  >
                                                    + {si.subMenuItemName} (×
                                                    {si.quantity}) +$
                                                    {(
                                                      si.price * si.quantity
                                                    ).toFixed(2)}
                                                  </Typography>
                                                ),
                                              )}
                                            </Box>
                                          )}
                                        {item.notes && (
                                          <Typography
                                            variant="caption"
                                            color="info.main"
                                            sx={{ mt: 0.5, display: "block" }}
                                          >
                                            📝 {item.notes}
                                          </Typography>
                                        )}
                                        {item.allergies && (
                                          <Typography
                                            variant="caption"
                                            color="error"
                                            sx={{ mt: 0.5, display: "block" }}
                                          >
                                            ⚠️ {item.allergies}
                                          </Typography>
                                        )}
                                      </Box>
                                      <Typography
                                        variant="body2"
                                        fontWeight="500"
                                      >
                                        ${Number(item.itemPrice).toFixed(2)}
                                      </Typography>
                                    </Stack>
                                  ))}
                                </Stack>
                                <Divider sx={{ my: 2 }} />
                                <Stack
                                  direction="row"
                                  justifyContent="space-between"
                                  alignItems="center"
                                >
                                  <Box>
                                    {order.paid ? (
                                      <Stack spacing={0.5}>
                                        <Typography
                                          variant="body2"
                                          color="success.main"
                                          fontWeight="600"
                                        >
                                          ✓ Paid
                                        </Typography>
                                        {order.paymentMethod && (
                                          <Typography
                                            variant="caption"
                                            color="text.secondary"
                                          >
                                            {order.paymentMethod === "CASH"
                                              ? "💵 Cash"
                                              : order.paymentMethod === "CARD"
                                                ? "💳 Card"
                                                : "💳 Stripe"}
                                            {order.paymentMethod === "CARD" &&
                                              order.stripePaymentIntentId && (
                                                <Typography
                                                  variant="caption"
                                                  display="block"
                                                  color="text.disabled"
                                                >
                                                  Ref:{" "}
                                                  {order.stripePaymentIntentId}
                                                </Typography>
                                              )}
                                          </Typography>
                                        )}
                                      </Stack>
                                    ) : (
                                      <Stack
                                        direction="row"
                                        spacing={1}
                                        alignItems="center"
                                      >
                                        <Typography
                                          variant="body2"
                                          color="warning.main"
                                          fontWeight="600"
                                        >
                                          Unpaid
                                        </Typography>
                                        <Button
                                          size="small"
                                          variant="contained"
                                          color="success"
                                          onClick={() =>
                                            handleOpenMarkPaidModal(order.id)
                                          }
                                        >
                                          Mark as Paid
                                        </Button>
                                      </Stack>
                                    )}
                                  </Box>
                                  <Stack
                                    alignItems="flex-end"
                                    spacing={0.5}
                                  >
                                    <Typography
                                      variant="body2"
                                      color="text.secondary"
                                    >
                                      Subtotal: $
                                      {Number(order.subtotal).toFixed(2)}
                                    </Typography>
                                    <Typography
                                      variant="body2"
                                      color="text.secondary"
                                    >
                                      Tax: ${Number(order.taxTotal).toFixed(2)}
                                    </Typography>
                                    <Typography
                                      variant="body2"
                                      fontWeight="bold"
                                    >
                                      Total: ${Number(order.total).toFixed(2)}
                                    </Typography>
                                  </Stack>
                                </Stack>
                                {/* Status Update Buttons */}
                                {!order.paid && (
                                  <Box
                                    sx={{
                                      mt: 2,
                                      pt: 2,
                                      borderTop: 1,
                                      borderColor: "divider",
                                    }}
                                  >
                                    <Stack
                                      direction="row"
                                      spacing={1}
                                    >
                                      {order.status === "PENDING" && (
                                        <Button
                                          fullWidth
                                          variant="contained"
                                          size="small"
                                          onClick={() =>
                                            handleUpdateStatus(
                                              order.id,
                                              "PREPARING",
                                            )
                                          }
                                        >
                                          Start Preparing
                                        </Button>
                                      )}
                                      {order.status === "PREPARING" && (
                                        <Button
                                          fullWidth
                                          variant="contained"
                                          color="success"
                                          size="small"
                                          onClick={() =>
                                            handleUpdateStatus(
                                              order.id,
                                              "READY",
                                            )
                                          }
                                        >
                                          Mark Ready
                                        </Button>
                                      )}
                                      {order.status === "READY" && (
                                        <Button
                                          fullWidth
                                          variant="contained"
                                          color="secondary"
                                          size="small"
                                          onClick={() =>
                                            handleUpdateStatus(
                                              order.id,
                                              "SERVED",
                                            )
                                          }
                                        >
                                          Mark Served
                                        </Button>
                                      )}
                                    </Stack>
                                  </Box>
                                )}
                              </CardContent>
                            </Card>
                          ))}
                        </Stack>
                      ) : (
                        <Typography
                          variant="body2"
                          color="text.secondary"
                          textAlign="center"
                          py={2}
                        >
                          No orders for this table yet
                        </Typography>
                      )}
                    </TableCell>
                  </TableRow>
                )}
              </React.Fragment>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Mark as Paid Modal */}
      <Dialog
        open={markPaidModalOpen}
        onClose={() => {
          setMarkPaidModalOpen(false);
          setSelectedOrderId(null);
          setCardIdentifier("");
        }}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Mark Order as Paid</DialogTitle>
        <DialogContent>
          <Stack
            spacing={3}
            sx={{ mt: 1 }}
          >
            <FormControl component="fieldset">
              <Typography
                variant="body2"
                fontWeight="500"
                gutterBottom
              >
                Payment Method
              </Typography>
              <RadioGroup
                value={paymentMethod}
                onChange={(e) =>
                  setPaymentMethod(e.target.value as "CASH" | "CARD")
                }
              >
                <FormControlLabel
                  value="CASH"
                  control={<Radio />}
                  label="💵 Cash"
                />
                <FormControlLabel
                  value="CARD"
                  control={<Radio />}
                  label="💳 Card"
                />
              </RadioGroup>
            </FormControl>

            {paymentMethod === "CARD" && (
              <TextField
                label="Card Terminal Transaction ID"
                placeholder="Enter terminal transaction reference"
                fullWidth
                value={cardIdentifier}
                onChange={(e) => setCardIdentifier(e.target.value)}
              />
            )}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => {
              setMarkPaidModalOpen(false);
              setSelectedOrderId(null);
              setCardIdentifier("");
            }}
            disabled={markPaidMutation.isPending}
          >
            Cancel
          </Button>
          <Button
            onClick={handleMarkAsPaid}
            disabled={markPaidMutation.isPending}
            variant="contained"
            color="success"
          >
            {markPaidMutation.isPending ? "Processing..." : "Mark as Paid"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Staff Called Notification Toast */}
      <Snackbar
        open={!!staffCallNotification}
        anchorOrigin={{ vertical: "top", horizontal: "right" }}
        sx={{ mt: 2 }}
      >
        <Alert
          severity="warning"
          onClose={() => setStaffCallNotification(null)}
          icon={<span style={{ fontSize: 24 }}>🔔</span>}
          sx={{
            borderLeft: 4,
            borderColor: "warning.dark",
            "& .MuiAlert-message": { width: "100%" },
          }}
        >
          <Typography
            variant="subtitle1"
            fontWeight="bold"
          >
            Table {staffCallNotification?.tableNumber} Needs Help!
          </Typography>
          <Typography variant="body2">
            Customer is requesting assistance
          </Typography>
          <Typography
            variant="caption"
            color="text.secondary"
          >
            {staffCallNotification &&
              new Date(staffCallNotification.timestamp).toLocaleTimeString()}
          </Typography>
        </Alert>
      </Snackbar>
    </Container>
  );
}
