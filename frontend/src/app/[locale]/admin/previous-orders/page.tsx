"use client";

import { useState, useEffect } from "react";
import { useAuthStore } from "@/store/authStore";
import { useTranslations } from "next-intl";
import {
  Box,
  Container,
  Typography,
  Button,
  Card,
  CardContent,
  TextField,
  Grid,
  Chip,
  CircularProgress,
  Collapse,
  IconButton,
  Stack,
  Divider,
  Pagination,
} from "@mui/material";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";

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

export default function PreviousOrdersPage() {
  const t = useTranslations("admin");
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

  return (
    <Container
      maxWidth="xl"
      sx={{ py: 4 }}
    >
      <Stack spacing={4}>
        <Box>
          <Typography
            variant="h4"
            component="h1"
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
        <Card>
          <CardContent>
            <Typography
              variant="h6"
              gutterBottom
            >
              Filters
            </Typography>
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", md: "repeat(4, 1fr)" },
                gap: 2,
              }}
            >
              <TextField
                fullWidth
                label="Table Number"
                value={tableNumber}
                onChange={(e) => setTableNumber(e.target.value)}
                placeholder="e.g., 5"
              />
              <TextField
                fullWidth
                type="date"
                label="Start Date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                InputLabelProps={{ shrink: true }}
              />
              <TextField
                fullWidth
                type="date"
                label="End Date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                InputLabelProps={{ shrink: true }}
              />
              <Box sx={{ display: "flex", alignItems: "flex-end", gap: 1 }}>
                <Button
                  fullWidth
                  variant="contained"
                  onClick={handleFilter}
                >
                  Apply
                </Button>
                <Button
                  variant="outlined"
                  onClick={handleClearFilters}
                >
                  Clear
                </Button>
              </Box>
            </Box>
          </CardContent>
        </Card>

        {/* Orders List */}
        {loading ? (
          <Box
            display="flex"
            justifyContent="center"
            py={4}
          >
            <CircularProgress />
          </Box>
        ) : error ? (
          <Typography
            color="error"
            align="center"
            py={4}
          >
            {error}
          </Typography>
        ) : orders.length === 0 ? (
          <Typography
            color="text.secondary"
            align="center"
            py={4}
          >
            No orders found
          </Typography>
        ) : (
          <Stack spacing={2}>
            {orders.map((order) => (
              <Card key={order.id}>
                <CardContent
                  sx={{
                    cursor: "pointer",
                    "&:hover": { bgcolor: "action.hover" },
                  }}
                  onClick={() => toggleOrderExpand(order.id)}
                >
                  <Box
                    sx={{
                      display: "grid",
                      gridTemplateColumns: {
                        xs: "repeat(2, 1fr)",
                        sm: "2fr 2fr 2fr 2fr 2fr 1.5fr 0.5fr",
                      },
                      gap: 2,
                      alignItems: "center",
                    }}
                  >
                    <Box>
                      <Typography
                        variant="caption"
                        color="text.secondary"
                      >
                        Table
                      </Typography>
                      <Typography fontWeight="semibold">
                        {order.table.tableNumber}
                      </Typography>
                    </Box>
                    <Box>
                      <Typography
                        variant="caption"
                        color="text.secondary"
                      >
                        Customer
                      </Typography>
                      <Typography variant="body2">
                        {order.customerName || "N/A"}
                      </Typography>
                    </Box>
                    <Box>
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
                    <Box>
                      <Typography
                        variant="caption"
                        color="text.secondary"
                      >
                        Status
                      </Typography>
                      <Box>
                        <Chip
                          label={order.paid ? "Paid" : "Unpaid"}
                          color={order.paid ? "success" : "warning"}
                          size="small"
                        />
                      </Box>
                    </Box>
                    <Box>
                      <Typography
                        variant="caption"
                        color="text.secondary"
                      >
                        Payment
                      </Typography>
                      <Box>
                        {order.paymentMethod ? (
                          <Chip
                            label={
                              order.paymentMethod === "STRIPE"
                                ? "Card (Stripe)"
                                : order.paymentMethod
                            }
                            color="primary"
                            size="small"
                            variant="outlined"
                          />
                        ) : (
                          <Typography
                            variant="body2"
                            color="text.disabled"
                          >
                            N/A
                          </Typography>
                        )}
                      </Box>
                    </Box>
                    <Box>
                      <Typography
                        variant="caption"
                        color="text.secondary"
                      >
                        Total
                      </Typography>
                      <Typography fontWeight="bold">
                        ${order.total.toFixed(2)}
                      </Typography>
                    </Box>
                    <Box sx={{ display: "flex", justifyContent: "flex-end" }}>
                      <IconButton
                        sx={{
                          transform: expandedOrders.has(order.id)
                            ? "rotate(180deg)"
                            : "rotate(0deg)",
                          transition: "transform 0.3s",
                        }}
                      >
                        <ExpandMoreIcon />
                      </IconButton>
                    </Box>
                  </Box>
                </CardContent>

                <Collapse in={expandedOrders.has(order.id)}>
                  <Divider />
                  <CardContent sx={{ bgcolor: "grey.50" }}>
                    <Typography
                      variant="subtitle2"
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
                            <Typography variant="body2">
                              {item.quantity}x {item.menuItem.name}
                            </Typography>
                            <Typography
                              variant="body2"
                              fontWeight="medium"
                            >
                              $
                              {(item.menuItem.price * item.quantity).toFixed(2)}
                            </Typography>
                          </Stack>
                          {item.subMenuItems &&
                            item.subMenuItems.length > 0 && (
                              <Box ml={2}>
                                {item.subMenuItems.map((sub, idx) => (
                                  <Typography
                                    key={idx}
                                    variant="body2"
                                    color="text.secondary"
                                  >
                                    + {sub.quantity}x {sub.subMenuItem.name}
                                  </Typography>
                                ))}
                              </Box>
                            )}
                        </Box>
                      ))}
                    </Stack>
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
                        <Typography fontWeight="bold">Total</Typography>
                        <Typography fontWeight="bold">
                          ${order.total.toFixed(2)}
                        </Typography>
                      </Stack>
                    </Stack>
                  </CardContent>
                </Collapse>
              </Card>
            ))}
          </Stack>
        )}

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <Card>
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
                  onChange={(e, page) => fetchOrders(page)}
                  color="primary"
                  showFirstButton
                  showLastButton
                />
              </Stack>
            </CardContent>
          </Card>
        )}
      </Stack>
    </Container>
  );
}
