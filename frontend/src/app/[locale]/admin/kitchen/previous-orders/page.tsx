"use client";

import { useState, useEffect } from "react";
import { useAuthStore } from "@/store/authStore";
import { useTranslations } from "next-intl";
import {
  Box,
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  Chip,
  Stack,
  Collapse,
  IconButton,
  CircularProgress,
  Alert,
  Pagination,
  Divider,
} from "@mui/material";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";

interface OrderItem {
  id: string;
  menuItem: {
    name: string;
    price: number;
  };
  quantity: number;
  subMenuItems?: Array<{
    quantity: number;
    subMenuItem: {
      name: string;
      price: number;
    };
  }>;
}

interface Order {
  id: string;
  customerName?: string;
  createdAt: string;
  paid: boolean;
  status: string;
  paymentMethod?: "CASH" | "CARD" | "STRIPE";
  subtotal: number;
  taxTotal: number;
  total: number;
  table: {
    tableNumber: string;
  };
  orderItems: OrderItem[];
}

interface PaginationData {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export default function KitchenPreviousOrdersPage() {
  const tCommon = useTranslations("common");
  const user = useAuthStore((state) => state.user);
  const token = useAuthStore((state) => state.token);

  const [orders, setOrders] = useState<Order[]>([]);
  const [pagination, setPagination] = useState<PaginationData>({
    total: 0,
    page: 1,
    limit: 20,
    totalPages: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Filters
  const [tableNumber, setTableNumber] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [expandedOrders, setExpandedOrders] = useState<Set<string>>(new Set());

  const fetchOrders = async (page: number = 1) => {
    try {
      setLoading(true);

      const params = new URLSearchParams({
        page: page.toString(),
        limit: pagination.limit.toString(),
      });

      if (tableNumber) params.append("tableNumber", tableNumber);
      if (startDate) params.append("startDate", startDate);
      if (endDate) params.append("endDate", endDate);

      const response = await fetch(
        `http://localhost:4000/order/previous?${params}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      if (!response.ok) {
        throw new Error("Failed to fetch orders");
      }

      const data = await response.json();

      // Convert Decimal values to numbers
      const processedOrders = data.orders.map((order: any) => ({
        ...order,
        subtotal: Number(order.subtotal),
        taxTotal: Number(order.taxTotal),
        total: Number(order.total),
        orderItems: order.orderItems.map((item: any) => ({
          ...item,
          menuItem: {
            ...item.menuItem,
            price: Number(item.menuItem.price),
          },
          subMenuItems:
            item.subMenuItems?.map((sub: any) => ({
              ...sub,
              subMenuItem: {
                ...sub.subMenuItem,
                price: Number(sub.subMenuItem.price),
              },
            })) || [],
        })),
      }));

      setOrders(processedOrders);
      setPagination(data.pagination);
      setError("");
    } catch (err) {
      setError("Failed to load orders");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchOrders();
    }
  }, [user]);

  const handleFilter = () => {
    fetchOrders(1);
  };

  const handleClearFilters = () => {
    setTableNumber("");
    setStartDate("");
    setEndDate("");
    setTimeout(() => fetchOrders(1), 0);
  };

  const toggleOrderExpand = (orderId: string) => {
    const newExpanded = new Set(expandedOrders);
    if (newExpanded.has(orderId)) {
      newExpanded.delete(orderId);
    } else {
      newExpanded.add(orderId);
    }
    setExpandedOrders(newExpanded);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const getStatusColor = (paid: boolean) => {
    return paid ? "success" : "warning";
  };

  const getPaymentLabel = (method?: "CASH" | "CARD" | "STRIPE") => {
    if (!method) return "N/A";
    return method === "STRIPE" ? "Card (Stripe)" : method;
  };

  return (
    <Box sx={{ p: { xs: 2, sm: 3 } }}>
      <Stack spacing={3}>
        {/* Header */}
        <Box>
          <Typography
            variant="h4"
            fontWeight="bold"
            gutterBottom
          >
            Previous Orders
          </Typography>
          <Typography
            variant="body1"
            color="text.secondary"
          >
            View and search order history
          </Typography>
        </Box>

        {/* Filters */}
        <Card elevation={2}>
          <CardContent>
            <Typography
              variant="h6"
              fontWeight="semibold"
              gutterBottom
              sx={{ mb: 2 }}
            >
              Filters
            </Typography>
            <Stack spacing={2}>
              <Stack
                direction={{ xs: "column", md: "row" }}
                spacing={2}
              >
                <TextField
                  label="Table Number"
                  value={tableNumber}
                  onChange={(e) => setTableNumber(e.target.value)}
                  placeholder="e.g., 5"
                  sx={{ flex: 1 }}
                />
                <TextField
                  type="date"
                  label="Start Date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  InputLabelProps={{ shrink: true }}
                  sx={{ flex: 1 }}
                />
                <TextField
                  type="date"
                  label="End Date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  InputLabelProps={{ shrink: true }}
                  sx={{ flex: 1 }}
                />
              </Stack>
              <Stack
                direction="row"
                spacing={2}
              >
                <Button
                  variant="contained"
                  onClick={handleFilter}
                  sx={{ flex: 1 }}
                >
                  APPLY
                </Button>
                <Button
                  variant="outlined"
                  onClick={handleClearFilters}
                  sx={{ flex: 1 }}
                >
                  CLEAR
                </Button>
              </Stack>
            </Stack>
          </CardContent>
        </Card>

        {/* Orders List */}
        {loading ? (
          <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
            <CircularProgress />
          </Box>
        ) : error ? (
          <Alert severity="error">{error}</Alert>
        ) : orders.length === 0 ? (
          <Card elevation={1}>
            <CardContent>
              <Typography
                variant="body1"
                color="text.secondary"
                textAlign="center"
              >
                No orders found
              </Typography>
            </CardContent>
          </Card>
        ) : (
          <>
            <Stack spacing={2}>
              {orders.map((order) => (
                <Card
                  key={order.id}
                  elevation={2}
                >
                  <CardContent sx={{ p: 0 }}>
                    <Box
                      sx={{
                        p: 2,
                        cursor: "pointer",
                        "&:hover": { bgcolor: "action.hover" },
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                      }}
                      onClick={() => toggleOrderExpand(order.id)}
                    >
                      <Stack
                        direction={{ xs: "column", md: "row" }}
                        spacing={2}
                        sx={{ flex: 1 }}
                        divider={
                          <Divider
                            orientation="vertical"
                            flexItem
                          />
                        }
                      >
                        <Box sx={{ flex: 1 }}>
                          <Typography
                            variant="caption"
                            color="text.secondary"
                          >
                            Table
                          </Typography>
                          <Typography
                            variant="body1"
                            fontWeight="bold"
                          >
                            {order.table.tableNumber}
                          </Typography>
                        </Box>
                        <Box sx={{ flex: 1 }}>
                          <Typography
                            variant="caption"
                            color="text.secondary"
                          >
                            Customer
                          </Typography>
                          <Typography variant="body1">
                            {order.customerName || "N/A"}
                          </Typography>
                        </Box>
                        <Box sx={{ flex: 1 }}>
                          <Typography
                            variant="caption"
                            color="text.secondary"
                          >
                            Date
                          </Typography>
                          <Typography variant="body2">
                            {formatDate(order.createdAt)}
                          </Typography>
                        </Box>
                        <Box sx={{ flex: 1 }}>
                          <Typography
                            variant="caption"
                            color="text.secondary"
                          >
                            Status
                          </Typography>
                          <Box>
                            <Chip
                              label={order.paid ? "Paid" : "Unpaid"}
                              color={getStatusColor(order.paid)}
                              size="small"
                            />
                          </Box>
                        </Box>
                        <Box sx={{ flex: 1 }}>
                          <Typography
                            variant="caption"
                            color="text.secondary"
                          >
                            Payment
                          </Typography>
                          <Box>
                            <Chip
                              label={getPaymentLabel(order.paymentMethod)}
                              color="info"
                              size="small"
                              variant="outlined"
                            />
                          </Box>
                        </Box>
                        <Box sx={{ flex: 1 }}>
                          <Typography
                            variant="caption"
                            color="text.secondary"
                          >
                            Total
                          </Typography>
                          <Typography
                            variant="h6"
                            fontWeight="bold"
                            color="primary"
                          >
                            ${order.total.toFixed(2)}
                          </Typography>
                        </Box>
                      </Stack>
                      <IconButton size="small">
                        {expandedOrders.has(order.id) ? (
                          <ExpandLessIcon />
                        ) : (
                          <ExpandMoreIcon />
                        )}
                      </IconButton>
                    </Box>

                    <Collapse in={expandedOrders.has(order.id)}>
                      <Divider />
                      <Box sx={{ p: 2, bgcolor: "background.default" }}>
                        <Typography
                          variant="subtitle2"
                          fontWeight="bold"
                          gutterBottom
                        >
                          Order Items ({order.orderItems.length})
                        </Typography>
                        <Stack spacing={1.5}>
                          {order.orderItems.map((item) => (
                            <Box key={item.id}>
                              <Stack
                                direction="row"
                                justifyContent="space-between"
                              >
                                <Box>
                                  <Typography variant="body2">
                                    <strong>{item.quantity}x</strong>{" "}
                                    {item.menuItem.name}
                                  </Typography>
                                  {item.subMenuItems &&
                                    item.subMenuItems.length > 0 && (
                                      <Box sx={{ ml: 2, mt: 0.5 }}>
                                        {item.subMenuItems.map((sub, idx) => (
                                          <Typography
                                            key={idx}
                                            variant="caption"
                                            color="text.secondary"
                                            display="block"
                                          >
                                            + {sub.quantity}x{" "}
                                            {sub.subMenuItem.name}
                                          </Typography>
                                        ))}
                                      </Box>
                                    )}
                                </Box>
                                <Typography
                                  variant="body2"
                                  fontWeight="medium"
                                >
                                  $
                                  {(
                                    item.menuItem.price * item.quantity
                                  ).toFixed(2)}
                                </Typography>
                              </Stack>
                            </Box>
                          ))}
                        </Stack>
                        <Divider sx={{ my: 2 }} />
                        <Divider sx={{ my: 2 }} />
                        <Stack spacing={0.5}>
                          <Stack
                            direction="row"
                            justifyContent="space-between"
                          >
                            <Typography
                              variant="body2"
                              color="text.secondary"
                            >
                              Subtotal
                            </Typography>
                            <Typography variant="body2">
                              ${order.subtotal.toFixed(2)}
                            </Typography>
                          </Stack>
                          <Stack
                            direction="row"
                            justifyContent="space-between"
                          >
                            <Typography
                              variant="body2"
                              color="text.secondary"
                            >
                              Tax
                            </Typography>
                            <Typography variant="body2">
                              ${order.taxTotal.toFixed(2)}
                            </Typography>
                          </Stack>
                          <Stack
                            direction="row"
                            justifyContent="space-between"
                          >
                            <Typography
                              variant="subtitle1"
                              fontWeight="bold"
                            >
                              Total
                            </Typography>
                            <Typography
                              variant="subtitle1"
                              fontWeight="bold"
                            >
                              ${order.total.toFixed(2)}
                            </Typography>
                          </Stack>
                        </Stack>
                      </Box>
                    </Collapse>
                  </CardContent>
                </Card>
              ))}
            </Stack>

            {/* Pagination */}
            {pagination.totalPages > 1 && (
              <Card elevation={2}>
                <CardContent>
                  <Stack
                    direction={{ xs: "column", sm: "row" }}
                    justifyContent="space-between"
                    alignItems="center"
                    spacing={2}
                  >
                    <Typography
                      variant="body2"
                      color="text.secondary"
                    >
                      Showing {orders.length} of {pagination.total} orders
                    </Typography>
                    <Pagination
                      count={pagination.totalPages}
                      page={pagination.page}
                      onChange={(_, page) => fetchOrders(page)}
                      color="primary"
                      showFirstButton
                      showLastButton
                    />
                  </Stack>
                </CardContent>
              </Card>
            )}
          </>
        )}
      </Stack>
    </Box>
  );
}
