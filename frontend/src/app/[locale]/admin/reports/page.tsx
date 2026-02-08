"use client";

import { useState, useEffect } from "react";
import { useAuthStore } from "@/store/authStore";
import { useTranslations } from "next-intl";
import {
  Box,
  Typography,
  Button,
  Card,
  CardContent,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  CircularProgress,
  Alert,
  Stack,
  Chip,
} from "@mui/material";
import DownloadIcon from "@mui/icons-material/Download";
import AttachMoneyIcon from "@mui/icons-material/AttachMoney";
import ReceiptIcon from "@mui/icons-material/Receipt";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import { LineChart } from "@mui/x-charts/LineChart";
import { BarChart } from "@mui/x-charts/BarChart";
import { PieChart } from "@mui/x-charts/PieChart";
import { useTheme } from "@mui/material/styles";

interface OverviewData {
  totalOrders: number;
  totalRevenue: number;
  ordersByStatus: Array<{ status: string; count: number }>;
}

interface SalesData {
  date: string;
  revenue: number;
  orders: number;
  subtotal: number;
  tax: number;
}

interface PaymentMethodData {
  method: string;
  count: number;
  total: number;
}

interface TopItem {
  menuItemId: string;
  name: string;
  category: string;
  price: number;
  totalQuantity: number;
  orderCount: number;
}

interface InventoryData {
  items: Array<{
    id: string;
    name: string;
    stockQuantity: number;
    isAvailable: boolean;
    category: { name: string };
  }>;
  lowStock: any[];
  outOfStock: any[];
  total: number;
}

export default function ReportsPage() {
  const t = useTranslations("admin");
  const tCommon = useTranslations("common");
  const user = useAuthStore((state) => state.user);
  const token = useAuthStore((state) => state.token);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const theme = useTheme();

  // Chart colors from theme
  const COLORS = [
    theme.palette.info.main,
    theme.palette.success.main,
    theme.palette.warning.main,
    theme.palette.error.main,
    theme.palette.secondary.main,
    theme.palette.primary.light,
  ];

  // Filters - Set default to last 30 days
  const getDefaultDates = () => {
    const end = new Date();
    const start = new Date();
    start.setDate(start.getDate() - 30);

    return {
      startDate: start.toISOString().split("T")[0],
      endDate: end.toISOString().split("T")[0],
    };
  };

  const defaults = getDefaultDates();
  const [startDate, setStartDate] = useState(defaults.startDate);
  const [endDate, setEndDate] = useState(defaults.endDate);
  const [groupBy, setGroupBy] = useState<"day" | "week" | "month">("day");

  // Data
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [salesData, setSalesData] = useState<SalesData[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodData[]>([]);
  const [orderStatus, setOrderStatus] = useState<
    Array<{ status: string; count: number }>
  >([]);
  const [topItems, setTopItems] = useState<TopItem[]>([]);
  const [inventory, setInventory] = useState<InventoryData | null>(null);

  const fetchAnalytics = async () => {
    if (!token) return;

    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (startDate) params.append("startDate", startDate);
      if (endDate) params.append("endDate", endDate);

      const headers = { Authorization: `Bearer ${token}` };
      const baseUrl = "http://localhost:4000/admin/analytics";

      const [
        overviewRes,
        salesRes,
        paymentsRes,
        statusRes,
        topItemsRes,
        inventoryRes,
      ] = await Promise.all([
        fetch(`${baseUrl}/overview?${params}`, { headers }),
        fetch(`${baseUrl}/sales?${params}&groupBy=${groupBy}`, { headers }),
        fetch(`${baseUrl}/payment-methods?${params}`, { headers }),
        fetch(`${baseUrl}/order-status?${params}`, { headers }),
        fetch(`${baseUrl}/top-items?${params}&limit=10`, { headers }),
        fetch(`${baseUrl}/inventory`, { headers }),
      ]);

      if (!overviewRes.ok) throw new Error("Failed to fetch analytics");

      const [
        overviewData,
        salesDataRes,
        paymentsData,
        statusData,
        topItemsData,
        inventoryData,
      ] = await Promise.all([
        overviewRes.json(),
        salesRes.json(),
        paymentsRes.json(),
        statusRes.json(),
        topItemsRes.json(),
        inventoryRes.json(),
      ]);

      setOverview({
        ...overviewData,
        totalRevenue: Number(overviewData.totalRevenue),
      });

      setSalesData(
        salesDataRes.map((item: any) => ({
          ...item,
          revenue: Number(item.revenue),
          subtotal: Number(item.subtotal),
          tax: Number(item.tax),
        })),
      );

      setPaymentMethods(
        paymentsData.map((item: any) => ({
          ...item,
          total: Number(item.total),
        })),
      );

      setOrderStatus(statusData);
      setTopItems(topItemsData);
      setInventory(inventoryData);
      setError("");
    } catch (err) {
      setError("Failed to load analytics");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchAnalytics();
    }
  }, [user]);

  const handleApplyFilters = () => {
    fetchAnalytics();
  };

  const handleClearFilters = () => {
    setStartDate("");
    setEndDate("");
    setGroupBy("day");
    setTimeout(() => fetchAnalytics(), 0);
  };

  const handleExportCSV = async () => {
    if (!token) return;

    try {
      const params = new URLSearchParams();
      if (startDate) params.append("startDate", startDate);
      if (endDate) params.append("endDate", endDate);

      const response = await fetch(
        `http://localhost:4000/admin/analytics/export-sales?${params}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      if (!response.ok) {
        throw new Error("Failed to export sales data");
      }

      const data = await response.json();

      // Create and download CSV file
      const blob = new Blob([data.csv], { type: "text/csv;charset=utf-8;" });
      const link = document.createElement("a");
      const url = URL.createObjectURL(blob);
      link.setAttribute("href", url);
      link.setAttribute("download", data.filename);
      link.style.visibility = "hidden";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error("Export error:", err);
      alert("Failed to export sales data");
    }
  };

  if (loading) {
    return (
      <Box
        display="flex"
        justifyContent="center"
        alignItems="center"
        minHeight="100vh"
      >
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ py: 4 }}>
        <Alert severity="error">{error}</Alert>
      </Box>
    );
  }

  return (
    <Box>
      <Stack spacing={3}>
        <Box>
          <Typography
            variant="h4"
            component="h1"
            fontWeight="bold"
            gutterBottom
          >
            Reports & Analytics
          </Typography>
          <Typography
            variant="body1"
            color="text.secondary"
          >
            View sales, orders, and inventory insights
          </Typography>
        </Box>

        {/* Filters */}
        <Card elevation={2}>
          <CardContent>
            <Typography
              variant="h6"
              fontWeight="semibold"
              gutterBottom
              sx={{ mb: 3 }}
            >
              Filters
            </Typography>
            <Stack spacing={2}>
              <Stack
                direction={{ xs: "column", md: "row" }}
                spacing={2}
              >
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
                <FormControl sx={{ flex: 1 }}>
                  <InputLabel>Group By</InputLabel>
                  <Select
                    value={groupBy}
                    label="Group By"
                    onChange={(e) =>
                      setGroupBy(e.target.value as "day" | "week" | "month")
                    }
                  >
                    <MenuItem value="day">Day</MenuItem>
                    <MenuItem value="week">Week</MenuItem>
                    <MenuItem value="month">Month</MenuItem>
                  </Select>
                </FormControl>
              </Stack>
              <Stack
                direction={{ xs: "column", sm: "row" }}
                spacing={2}
              >
                <Button
                  variant="contained"
                  onClick={handleApplyFilters}
                  sx={{ flex: { sm: 1 } }}
                >
                  APPLY
                </Button>
                <Button
                  variant="outlined"
                  onClick={handleClearFilters}
                  sx={{ flex: { sm: 1 } }}
                >
                  CLEAR
                </Button>
                <Button
                  variant="contained"
                  color="success"
                  startIcon={<DownloadIcon />}
                  onClick={handleExportCSV}
                  sx={{ flex: { sm: 2 } }}
                >
                  EXPORT SALES TO CSV
                </Button>
              </Stack>
            </Stack>
          </CardContent>
        </Card>

        {/* Overview Cards */}
        {overview && (
          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={2}
          >
            <Card
              elevation={3}
              sx={{ flex: 1 }}
            >
              <CardContent>
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="flex-start"
                >
                  <Box>
                    <Typography
                      variant="body2"
                      color="text.secondary"
                      gutterBottom
                    >
                      Total Revenue
                    </Typography>
                    <Typography
                      variant="h3"
                      fontWeight="bold"
                      color="success.main"
                    >
                      ${overview.totalRevenue.toFixed(2)}
                    </Typography>
                  </Box>
                  <Box
                    sx={{
                      width: 56,
                      height: 56,
                      borderRadius: 2,
                      bgcolor: "success.light",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <AttachMoneyIcon
                      sx={{ fontSize: 32, color: "success.dark" }}
                    />
                  </Box>
                </Stack>
              </CardContent>
            </Card>

            <Card
              elevation={3}
              sx={{ flex: 1 }}
            >
              <CardContent>
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="flex-start"
                >
                  <Box>
                    <Typography
                      variant="body2"
                      color="text.secondary"
                      gutterBottom
                    >
                      Total Orders
                    </Typography>
                    <Typography
                      variant="h3"
                      fontWeight="bold"
                      color="primary.main"
                    >
                      {overview.totalOrders}
                    </Typography>
                  </Box>
                  <Box
                    sx={{
                      width: 56,
                      height: 56,
                      borderRadius: 2,
                      bgcolor: "primary.light",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <ReceiptIcon sx={{ fontSize: 32, color: "primary.dark" }} />
                  </Box>
                </Stack>
              </CardContent>
            </Card>

            <Card
              elevation={3}
              sx={{ flex: 1 }}
            >
              <CardContent>
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="flex-start"
                >
                  <Box>
                    <Typography
                      variant="body2"
                      color="text.secondary"
                      gutterBottom
                    >
                      Avg Order Value
                    </Typography>
                    <Typography
                      variant="h3"
                      fontWeight="bold"
                      color="secondary.main"
                    >
                      $
                      {overview.totalOrders > 0
                        ? (
                            overview.totalRevenue / overview.totalOrders
                          ).toFixed(2)
                        : "0.00"}
                    </Typography>
                  </Box>
                  <Box
                    sx={{
                      width: 56,
                      height: 56,
                      borderRadius: 2,
                      bgcolor: "secondary.light",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <TrendingUpIcon
                      sx={{ fontSize: 32, color: "secondary.dark" }}
                    />
                  </Box>
                </Stack>
              </CardContent>
            </Card>
          </Stack>
        )}

        {/* Sales Chart */}
        {salesData.length > 0 && (
          <Card elevation={2}>
            <CardContent>
              <Typography
                variant="h6"
                fontWeight="semibold"
                gutterBottom
                sx={{ mb: 3 }}
              >
                Sales Over Time
              </Typography>
              <Box sx={{ width: "100%", height: 350 }}>
                <LineChart
                  xAxis={[
                    {
                      scaleType: "point",
                      data: salesData.map((item) => item.date),
                    },
                  ]}
                  series={[
                    {
                      data: salesData.map((item) => item.revenue),
                      label: "Revenue",
                      color: theme.palette.info.main,
                      curve: "catmullRom",
                    },
                    {
                      data: salesData.map((item) => item.orders),
                      label: "Orders",
                      color: theme.palette.success.main,
                      curve: "catmullRom",
                    },
                  ]}
                  height={350}
                  margin={{ top: 10, bottom: 30, left: 50, right: 10 }}
                  slotProps={{
                    legend: {
                      direction: "row",
                      position: { vertical: "top", horizontal: "right" },
                    },
                  }}
                />
              </Box>
            </CardContent>
          </Card>
        )}

        {/* Payment Methods & Order Status */}
        <Stack
          direction={{ xs: "column", md: "row" }}
          spacing={2}
        >
          {paymentMethods.length > 0 && (
            <Card
              elevation={2}
              sx={{ flex: 1 }}
            >
              <CardContent>
                <Typography
                  variant="h6"
                  fontWeight="semibold"
                  gutterBottom
                  sx={{ mb: 3 }}
                >
                  Payment Methods
                </Typography>
                <Box sx={{ width: "100%", height: 350 }}>
                  <PieChart
                    series={[
                      {
                        data: paymentMethods.map((item, index) => ({
                          id: index,
                          value: item.count,
                          label: item.method,
                          color: COLORS[index % COLORS.length],
                        })),
                        highlightScope: {
                          faded: "global",
                          highlighted: "item",
                        },
                        faded: {
                          innerRadius: 30,
                          additionalRadius: -30,
                          color: "gray",
                        },
                      },
                    ]}
                    height={350}
                    slotProps={{
                      legend: {
                        direction: "column",
                        position: { vertical: "middle", horizontal: "right" },
                      },
                    }}
                  />
                </Box>
              </CardContent>
            </Card>
          )}

          {orderStatus.length > 0 && (
            <Card
              elevation={2}
              sx={{ flex: 1 }}
            >
              <CardContent>
                <Typography
                  variant="h6"
                  fontWeight="semibold"
                  gutterBottom
                  sx={{ mb: 3 }}
                >
                  Order Status
                </Typography>
                <Box sx={{ width: "100%", height: 350 }}>
                  <BarChart
                    xAxis={[
                      {
                        scaleType: "band",
                        data: orderStatus.map((item) => item.status),
                      },
                    ]}
                    series={[
                      {
                        data: orderStatus.map((item) => item.count),
                        color: theme.palette.info.main,
                      },
                    ]}
                    height={350}
                    margin={{ top: 10, bottom: 30, left: 50, right: 10 }}
                  />
                </Box>
              </CardContent>
            </Card>
          )}
        </Stack>

        {/* Top Items */}
        {topItems.length > 0 && (
          <Card elevation={2}>
            <CardContent>
              <Typography
                variant="h6"
                fontWeight="semibold"
                gutterBottom
                sx={{ mb: 2 }}
              >
                Top 10 Most Sold Items
              </Typography>
              <TableContainer>
                <Table>
                  <TableHead>
                    <TableRow sx={{ bgcolor: "action.hover" }}>
                      <TableCell sx={{ fontWeight: "bold" }}>Rank</TableCell>
                      <TableCell sx={{ fontWeight: "bold" }}>
                        Item Name
                      </TableCell>
                      <TableCell sx={{ fontWeight: "bold" }}>
                        Category
                      </TableCell>
                      <TableCell sx={{ fontWeight: "bold" }}>
                        Total Sold
                      </TableCell>
                      <TableCell sx={{ fontWeight: "bold" }}>Orders</TableCell>
                      <TableCell sx={{ fontWeight: "bold" }}>Price</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {topItems.map((item, index) => (
                      <TableRow
                        key={item.menuItemId}
                        sx={{
                          "&:hover": { bgcolor: "action.hover" },
                          bgcolor: index < 3 ? "action.selected" : "inherit",
                        }}
                      >
                        <TableCell>
                          <Chip
                            label={`#${index + 1}`}
                            size="small"
                            color={
                              index === 0
                                ? "warning"
                                : index === 1
                                  ? "default"
                                  : "default"
                            }
                            sx={{
                              fontWeight: "bold",
                              bgcolor:
                                index === 0
                                  ? "warning.main"
                                  : index === 1
                                    ? "grey.400"
                                    : "grey.300",
                            }}
                          />
                        </TableCell>
                        <TableCell sx={{ fontWeight: "medium" }}>
                          {item.name}
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={item.category}
                            size="small"
                            variant="outlined"
                          />
                        </TableCell>
                        <TableCell>
                          <Typography
                            fontWeight="semibold"
                            color="primary"
                          >
                            {item.totalQuantity}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography color="text.secondary">
                            {item.orderCount}
                          </Typography>
                        </TableCell>
                        <TableCell sx={{ fontWeight: "medium" }}>
                          ${Number(item.price).toFixed(2)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </CardContent>
          </Card>
        )}

        {/* Inventory Status */}
        {inventory && (
          <Card>
            <CardContent>
              <Typography
                variant="h6"
                gutterBottom
              >
                Inventory Status
              </Typography>
              <Stack
                direction={{ xs: "column", sm: "row" }}
                spacing={2}
                sx={{ mb: 3 }}
              >
                <Card
                  variant="outlined"
                  sx={{
                    flex: 1,
                    bgcolor: "info.light",
                    borderColor: "info.main",
                  }}
                >
                  <CardContent>
                    <Typography
                      variant="body2"
                      color="info.dark"
                      gutterBottom
                      fontWeight="semibold"
                    >
                      Total Items
                    </Typography>
                    <Typography
                      variant="h4"
                      fontWeight="bold"
                      color="info.dark"
                    >
                      {inventory.total}
                    </Typography>
                  </CardContent>
                </Card>
                <Card
                  variant="outlined"
                  sx={{
                    flex: 1,
                    bgcolor: "warning.light",
                    borderColor: "warning.main",
                  }}
                >
                  <CardContent>
                    <Typography
                      variant="body2"
                      color="warning.dark"
                      gutterBottom
                      fontWeight="semibold"
                    >
                      Low Stock
                    </Typography>
                    <Typography
                      variant="h4"
                      fontWeight="bold"
                      color="warning.dark"
                    >
                      {inventory.lowStock.length}
                    </Typography>
                  </CardContent>
                </Card>
                <Card
                  variant="outlined"
                  sx={{
                    flex: 1,
                    bgcolor: "error.light",
                    borderColor: "error.main",
                  }}
                >
                  <CardContent>
                    <Typography
                      variant="body2"
                      color="error.dark"
                      gutterBottom
                      fontWeight="semibold"
                    >
                      Out of Stock
                    </Typography>
                    <Typography
                      variant="h4"
                      fontWeight="bold"
                      color="error.dark"
                    >
                      {inventory.outOfStock.length}
                    </Typography>
                  </CardContent>
                </Card>
              </Stack>

              {(inventory.lowStock.length > 0 ||
                inventory.outOfStock.length > 0) && (
                <Stack spacing={3}>
                  {inventory.outOfStock.length > 0 && (
                    <Box>
                      <Typography
                        variant="subtitle2"
                        color="error.main"
                        gutterBottom
                      >
                        Out of Stock Items
                      </Typography>
                      <Stack spacing={1}>
                        {inventory.outOfStock.map((item) => (
                          <Card
                            key={item.id}
                            variant="outlined"
                            sx={{ bgcolor: "error.light" }}
                          >
                            <CardContent sx={{ py: 1.5 }}>
                              <Stack
                                direction="row"
                                justifyContent="space-between"
                                alignItems="center"
                              >
                                <Box>
                                  <Typography fontWeight="medium">
                                    {item.name}
                                  </Typography>
                                  <Typography
                                    variant="body2"
                                    color="text.secondary"
                                  >
                                    {item.category.name}
                                  </Typography>
                                </Box>
                                <Chip
                                  label="Stock: 0"
                                  color="error"
                                  size="small"
                                />
                              </Stack>
                            </CardContent>
                          </Card>
                        ))}
                      </Stack>
                    </Box>
                  )}

                  {inventory.lowStock.length > 0 && (
                    <Box>
                      <Typography
                        variant="subtitle2"
                        color="warning.main"
                        gutterBottom
                      >
                        Low Stock Items (&lt; 10)
                      </Typography>
                      <Stack spacing={1}>
                        {inventory.lowStock.slice(0, 5).map((item) => (
                          <Card
                            key={item.id}
                            variant="outlined"
                            sx={{ bgcolor: "warning.light" }}
                          >
                            <CardContent sx={{ py: 1.5 }}>
                              <Stack
                                direction="row"
                                justifyContent="space-between"
                                alignItems="center"
                              >
                                <Box>
                                  <Typography fontWeight="medium">
                                    {item.name}
                                  </Typography>
                                  <Typography
                                    variant="body2"
                                    color="text.secondary"
                                  >
                                    {item.category.name}
                                  </Typography>
                                </Box>
                                <Chip
                                  label={`Stock: ${item.stockQuantity}`}
                                  color="warning"
                                  size="small"
                                />
                              </Stack>
                            </CardContent>
                          </Card>
                        ))}
                      </Stack>
                    </Box>
                  )}
                </Stack>
              )}
            </CardContent>
          </Card>
        )}
      </Stack>
    </Box>
  );
}
