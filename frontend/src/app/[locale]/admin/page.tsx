"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/store/authStore";
import api from "@/lib/api";
import Link from "next/link";
import { useTranslations } from "next-intl";
import LanguagePicker from "@/components/LanguagePicker";
import { useEffect, useState } from "react";
import { PermissionGate } from "@/components/PermissionGate";
import { Permission } from "@/lib/permissions";
import {
  Box,
  Container,
  Typography,
  Button,
  Card,
  CardContent,
  Stack,
  Chip,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Paper,
  Divider,
  Alert,
  Radio,
  RadioGroup,
  FormControlLabel,
  Checkbox,
  Collapse,
} from "@mui/material";
import {
  Restaurant as RestaurantIcon,
  TableBar as TableBarIcon,
  Category as CategoryIcon,
  Delete as DeleteIcon,
  PersonAdd as PersonAddIcon,
  ExpandMore as ExpandMoreIcon,
  QrCode2 as QrCodeIcon,
  AddCircle as AddCircleIcon,
  Receipt as ReceiptIcon,
  Palette as PaletteIcon,
  Visibility as VisibilityIcon,
} from "@mui/icons-material";
import { createTheme, ThemeProvider } from "@mui/material/styles";

// Theme Settings Component
function ThemeSettingsCard() {
  const queryClient = useQueryClient();
  const [showThemeSettings, setShowThemeSettings] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [primaryColor, setPrimaryColor] = useState("#2563eb");
  const [secondaryColor, setSecondaryColor] = useState("#7c3aed");
  const [accentColor, setAccentColor] = useState("#059669");

  const { data: theme } = useQuery({
    queryKey: ["restaurant-theme"],
    queryFn: async () => {
      const response = await api.get("/admin/restaurant/theme");
      return response.data;
    },
  });

  useEffect(() => {
    if (theme) {
      setPrimaryColor(theme.primaryColor || "#2563eb");
      setSecondaryColor(theme.secondaryColor || "#7c3aed");
      setAccentColor(theme.accentColor || "#059669");
    }
  }, [theme]);

  const updateThemeMutation = useMutation({
    mutationFn: async (colors: {
      primaryColor: string;
      secondaryColor: string;
      accentColor: string;
    }) => {
      const response = await api.patch("/admin/restaurant/theme", colors);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["restaurant-theme"] });
      queryClient.invalidateQueries({ queryKey: ["restaurant-settings"] });
    },
  });

  const handleSaveTheme = () => {
    updateThemeMutation.mutate({
      primaryColor,
      secondaryColor,
      accentColor,
    });
  };

  const handleResetToDefaults = () => {
    setPrimaryColor("#2563eb");
    setSecondaryColor("#7c3aed");
    setAccentColor("#059669");
  };

  const previewTheme = createTheme({
    palette: {
      primary: {
        main: primaryColor,
      },
      secondary: {
        main: secondaryColor,
      },
      success: {
        main: accentColor,
      },
    },
  });

  return (
    <Card sx={{ mb: 3 }}>
      <CardContent>
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="center"
          sx={{ mb: 2 }}
        >
          <Stack
            direction="row"
            alignItems="center"
            spacing={1}
          >
            <PaletteIcon />
            <Typography
              variant="h6"
              fontWeight="bold"
            >
              Theme Settings
            </Typography>
          </Stack>
          <Stack
            direction="row"
            spacing={1}
          >
            <Button
              size="small"
              variant="outlined"
              startIcon={<VisibilityIcon />}
              onClick={() => setShowPreview(!showPreview)}
            >
              {showPreview ? "Hide" : "Show"} Preview
            </Button>
            <IconButton
              size="small"
              onClick={() => setShowThemeSettings(!showThemeSettings)}
            >
              <ExpandMoreIcon
                sx={{
                  transform: showThemeSettings
                    ? "rotate(180deg)"
                    : "rotate(0deg)",
                  transition: "transform 0.3s",
                }}
              />
            </IconButton>
          </Stack>
        </Stack>

        <Collapse in={showThemeSettings}>
          <Stack spacing={3}>
            <Alert severity="info">
              Customize your restaurant's color palette. These colors will be
              used in the customer menu interface.
            </Alert>

            <Stack
              direction={{ xs: "column", md: "row" }}
              spacing={3}
            >
              <Stack
                spacing={1}
                sx={{ flex: 1 }}
              >
                <Typography
                  variant="subtitle2"
                  fontWeight="bold"
                >
                  Primary Color
                </Typography>
                <Typography
                  variant="caption"
                  color="text.secondary"
                >
                  Main brand color for buttons and headers
                </Typography>
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: 2,
                  }}
                >
                  <input
                    type="color"
                    value={primaryColor}
                    onChange={(e) => setPrimaryColor(e.target.value)}
                    style={{
                      width: 60,
                      height: 60,
                      border: "2px solid #ccc",
                      borderRadius: 8,
                      cursor: "pointer",
                    }}
                  />
                  <TextField
                    value={primaryColor}
                    onChange={(e) => setPrimaryColor(e.target.value)}
                    size="small"
                    fullWidth
                    placeholder="#2563eb"
                  />
                </Box>
              </Stack>

              <Stack
                spacing={1}
                sx={{ flex: 1 }}
              >
                <Typography
                  variant="subtitle2"
                  fontWeight="bold"
                >
                  Secondary Color
                </Typography>
                <Typography
                  variant="caption"
                  color="text.secondary"
                >
                  Accent color for secondary elements
                </Typography>
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: 2,
                  }}
                >
                  <input
                    type="color"
                    value={secondaryColor}
                    onChange={(e) => setSecondaryColor(e.target.value)}
                    style={{
                      width: 60,
                      height: 60,
                      border: "2px solid #ccc",
                      borderRadius: 8,
                      cursor: "pointer",
                    }}
                  />
                  <TextField
                    value={secondaryColor}
                    onChange={(e) => setSecondaryColor(e.target.value)}
                    size="small"
                    fullWidth
                    placeholder="#7c3aed"
                  />
                </Box>
              </Stack>

              <Stack
                spacing={1}
                sx={{ flex: 1 }}
              >
                <Typography
                  variant="subtitle2"
                  fontWeight="bold"
                >
                  Accent Color
                </Typography>
                <Typography
                  variant="caption"
                  color="text.secondary"
                >
                  Highlight color for success states
                </Typography>
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: 2,
                  }}
                >
                  <input
                    type="color"
                    value={accentColor}
                    onChange={(e) => setAccentColor(e.target.value)}
                    style={{
                      width: 60,
                      height: 60,
                      border: "2px solid #ccc",
                      borderRadius: 8,
                      cursor: "pointer",
                    }}
                  />
                  <TextField
                    value={accentColor}
                    onChange={(e) => setAccentColor(e.target.value)}
                    size="small"
                    fullWidth
                    placeholder="#059669"
                  />
                </Box>
              </Stack>
            </Stack>

            <Stack
              direction="row"
              spacing={2}
              justifyContent="flex-end"
            >
              <Button
                variant="outlined"
                onClick={handleResetToDefaults}
              >
                Reset to Defaults
              </Button>
              <Button
                variant="contained"
                onClick={handleSaveTheme}
                disabled={updateThemeMutation.isPending}
              >
                {updateThemeMutation.isPending ? "Saving..." : "Save Theme"}
              </Button>
            </Stack>

            {updateThemeMutation.isSuccess && (
              <Alert severity="success">Theme updated successfully!</Alert>
            )}
            {updateThemeMutation.isError && (
              <Alert severity="error">
                Failed to update theme. Please try again.
              </Alert>
            )}
          </Stack>
        </Collapse>

        <Collapse in={showPreview}>
          <Box sx={{ mt: 3 }}>
            <Divider sx={{ mb: 3 }} />
            <Typography
              variant="subtitle1"
              fontWeight="bold"
              sx={{ mb: 2 }}
            >
              Customer Menu Preview
            </Typography>
            <ThemeProvider theme={previewTheme}>
              <Paper
                elevation={3}
                sx={{ p: 3, bgcolor: "grey.50" }}
              >
                <Stack spacing={3}>
                  {/* Preview Header */}
                  <Box
                    sx={{
                      bgcolor: "primary.main",
                      color: "white",
                      p: 2,
                      borderRadius: 1,
                    }}
                  >
                    <Typography
                      variant="h5"
                      fontWeight="bold"
                    >
                      {theme?.name || "Restaurant Name"}
                    </Typography>
                    <Typography variant="body2">Welcome to our menu</Typography>
                  </Box>

                  {/* Preview Menu Items */}
                  <Stack
                    direction={{ xs: "column", sm: "row" }}
                    spacing={2}
                  >
                    <Box sx={{ flex: 1 }}>
                      <Card>
                        <CardContent>
                          <Typography
                            variant="h6"
                            sx={{ color: "secondary.main" }}
                          >
                            Sample Menu Item
                          </Typography>
                          <Typography
                            variant="body2"
                            color="text.secondary"
                            sx={{ mb: 2 }}
                          >
                            This is how your menu items will appear to customers
                          </Typography>
                          <Stack
                            direction="row"
                            justifyContent="space-between"
                            alignItems="center"
                          >
                            <Typography
                              variant="h6"
                              fontWeight="bold"
                              sx={{ color: "success.main" }}
                            >
                              $12.99
                            </Typography>
                            <Button
                              variant="contained"
                              size="small"
                            >
                              Add to Order
                            </Button>
                          </Stack>
                        </CardContent>
                      </Card>
                    </Box>

                    <Box sx={{ flex: 1 }}>
                      <Card>
                        <CardContent>
                          <Typography
                            variant="h6"
                            sx={{ color: "secondary.main" }}
                          >
                            Featured Item
                          </Typography>
                          <Typography
                            variant="body2"
                            color="text.secondary"
                            sx={{ mb: 2 }}
                          >
                            Special of the day with custom description
                          </Typography>
                          <Stack
                            direction="row"
                            justifyContent="space-between"
                            alignItems="center"
                          >
                            <Typography
                              variant="h6"
                              fontWeight="bold"
                              sx={{ color: "success.main" }}
                            >
                              $18.99
                            </Typography>
                            <Button
                              variant="outlined"
                              size="small"
                              color="secondary"
                            >
                              Learn More
                            </Button>
                          </Stack>
                        </CardContent>
                      </Card>
                    </Box>
                  </Stack>

                  {/* Preview Action Buttons */}
                  <Stack
                    direction="row"
                    spacing={2}
                  >
                    <Button
                      variant="contained"
                      fullWidth
                    >
                      Primary Button
                    </Button>
                    <Button
                      variant="outlined"
                      fullWidth
                      color="secondary"
                    >
                      Secondary Button
                    </Button>
                    <Button
                      variant="contained"
                      fullWidth
                      color="success"
                    >
                      Success Button
                    </Button>
                  </Stack>

                  {/* Preview Chips */}
                  <Stack
                    direction="row"
                    spacing={1}
                    flexWrap="wrap"
                  >
                    <Chip
                      label="Category 1"
                      color="primary"
                      clickable
                    />
                    <Chip
                      label="Category 2"
                      color="secondary"
                      clickable
                    />
                    <Chip
                      label="Available"
                      color="success"
                      size="small"
                    />
                  </Stack>
                </Stack>
              </Paper>
            </ThemeProvider>
          </Box>
        </Collapse>
      </CardContent>
    </Card>
  );
}

export default function AdminPage() {
  const t = useTranslations("admin");
  const user = useAuthStore((state) => state.user);
  const [markPaidModalOpen, setMarkPaidModalOpen] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [selectedTableOrders, setSelectedTableOrders] = useState<string[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<
    "CASH" | "CARD" | "STRIPE"
  >("CASH");
  const [cardIdentifier, setCardIdentifier] = useState("");
  const [groupByTable, setGroupByTable] = useState(false);
  const [selectedTableFilter, setSelectedTableFilter] = useState<string>("all");
  const [orderIdSearch, setOrderIdSearch] = useState("");
  const [showAllOrders, setShowAllOrders] = useState(false);
  const [itemToRemove, setItemToRemove] = useState<{
    id: string;
    name: string;
    quantity: number;
  } | null>(null);
  const [selectedQuantity, setSelectedQuantity] = useState(1);
  const [showError, setShowError] = useState<string | null>(null);
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [orderToAssign, setOrderToAssign] = useState<string | null>(null);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [showTableLayout, setShowTableLayout] = useState(true);
  const [selectedTable, setSelectedTable] = useState<any>(null);
  const [tableDialogOpen, setTableDialogOpen] = useState(false);
  const queryClient = useQueryClient();

  const { data: categories } = useQuery({
    queryKey: ["admin-categories"],
    queryFn: async () => {
      const response = await api.get("/admin/categories");
      return response.data;
    },
  });

  const { data: menuItems } = useQuery({
    queryKey: ["admin-menu-items"],
    queryFn: async () => {
      const response = await api.get("/admin/menu-items");
      return response.data;
    },
  });

  const { data: tables } = useQuery({
    queryKey: ["admin-tables"],
    queryFn: async () => {
      const response = await api.get("/admin/tables");
      return response.data;
    },
  });

  const { data: users } = useQuery({
    queryKey: ["admin-users"],
    queryFn: async () => {
      const response = await api.get("/admin/users");
      return response.data;
    },
  });

  const { data: layoutCells } = useQuery({
    queryKey: ["layout-cells"],
    queryFn: async () => {
      const response = await api.get("/admin/layout-cells");
      return response.data;
    },
  });

  const { data: restaurant } = useQuery({
    queryKey: ["restaurant-settings"],
    queryFn: async () => {
      const response = await api.get("/admin/restaurant");
      return response.data;
    },
  });

  const { data: recentOrders, refetch: refetchOrders } = useQuery({
    queryKey: ["admin-recent-orders"],
    queryFn: async () => {
      const response = await api.get("/admin/orders/recent");
      return response.data;
    },
    refetchInterval: 10000,
  });

  const markPaidMutation = useMutation({
    retry: false,
    mutationFn: async ({
      orderId,
      orderIds,
      paymentMethod,
      cardIdentifier,
    }: {
      orderId?: string;
      orderIds?: string[];
      paymentMethod: "CASH" | "CARD" | "STRIPE";
      cardIdentifier?: string;
    }) => {
      console.log("[markPaidMutation] mutationFn called:", {
        orderId,
        orderIds,
        paymentMethod,
        timestamp: new Date().toISOString(),
      });

      if (orderIds && orderIds.length > 0) {
        // Bulk payment for multiple orders
        return Promise.all(
          orderIds.map((id) =>
            api.patch(`/admin/orders/${id}/mark-paid`, {
              paymentMethod,
              cardIdentifier,
            }),
          ),
        );
      }
      return api.patch(`/admin/orders/${orderId}/mark-paid`, {
        paymentMethod,
        cardIdentifier,
      });
    },
    onSuccess: () => {
      console.log("[markPaidMutation] onSuccess called");
      refetchOrders();
      setMarkPaidModalOpen(false);
      setSelectedOrderId(null);
      setCardIdentifier("");
    },
  });

  const handleOpenMarkPaidModal = (orderId: string) => {
    setSelectedOrderId(orderId);
    setSelectedTableOrders([]);
    setPaymentMethod("CASH");
    setCardIdentifier("");
    setMarkPaidModalOpen(true);
  };

  const handleOpenBulkMarkPaidModal = (orderIds: string[]) => {
    setSelectedTableOrders(orderIds);
    setSelectedOrderId(null);
    setPaymentMethod("CASH");
    setCardIdentifier("");
    setMarkPaidModalOpen(true);
  };

  const handleMarkPaid = () => {
    console.log("[AdminPage] handleMarkPaid called:", {
      selectedOrderId,
      selectedTableOrders,
      paymentMethod,
      timestamp: new Date().toISOString(),
      callStack: new Error().stack,
    });

    if (!selectedOrderId && selectedTableOrders.length === 0) return;

    markPaidMutation.mutate({
      orderId: selectedOrderId || undefined,
      orderIds:
        selectedTableOrders.length > 0 ? selectedTableOrders : undefined,
      paymentMethod,
      cardIdentifier: paymentMethod === "CARD" ? cardIdentifier : undefined,
    });
  };
  const assignOrderMutation = useMutation({
    mutationFn: async ({
      orderId,
      userId,
    }: {
      orderId: string;
      userId: string | null;
    }) => {
      return api.patch(`/admin/orders/${orderId}/assign`, { userId });
    },
    onSuccess: () => {
      refetchOrders();
      setAssignModalOpen(false);
      setOrderToAssign(null);
      setSelectedUserId(null);
    },
  });

  const handleOpenAssignModal = (
    orderId: string,
    currentUserId?: string | null,
  ) => {
    setOrderToAssign(orderId);
    setSelectedUserId(currentUserId || null);
    setAssignModalOpen(true);
  };

  const handleAssignOrder = () => {
    if (!orderToAssign) return;
    assignOrderMutation.mutate({
      orderId: orderToAssign,
      userId: selectedUserId,
    });
  };
  const handleUpdateStatus = async (orderId: string, status: string) => {
    try {
      await api.patch(`/order/${orderId}/status`, { status });
      refetchOrders();
    } catch (error) {
      console.error("Failed to update status:", error);
    }
  };

  const handleBulkUpdateStatus = async (orderIds: string[], status: string) => {
    try {
      await Promise.all(
        orderIds.map((id) => api.patch(`/order/${id}/status`, { status })),
      );
      refetchOrders();
    } catch (error) {
      console.error("Failed to update statuses:", error);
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
      refetchOrders();
    } catch (error: any) {
      setShowError(
        error.response?.data?.message ||
          "Failed to remove item. It may already be paid.",
      );
      setItemToRemove(null);
      setSelectedQuantity(1);
      console.error("Failed to remove item:", error);
    }
  };

  const handleCancelOrder = async (orderId: string) => {
    try {
      await api.patch(`/order/${orderId}/cancel`);
      refetchOrders();
    } catch (error: any) {
      setShowError(
        error.response?.data?.message ||
          t("cancelOrderError") ||
          "Failed to cancel order",
      );
      console.error("Failed to cancel order:", error);
    }
  };

  const handleTableClick = (table: any) => {
    setSelectedTable(table);
    setTableDialogOpen(true);
  };

  const getTableOrders = (tableId: string) => {
    if (!recentOrders) return [];
    return recentOrders.filter(
      (order: any) => order.tableId === tableId && order.status !== "COMPLETED",
    );
  };

  const getTableQRUrl = (table: any) => {
    if (!table) return "";
    const baseUrl = window.location.origin;
    return `${baseUrl}/r/${table.restaurantId}/t/${table.qrToken}/menu`;
  };

  const hasActiveOrders = (tableId: string) => {
    const orders = getTableOrders(tableId);
    return orders.length > 0;
  };

  const renderTableLayoutCell = (cell: any, x: number, y: number) => {
    if (cell.cellType === "TABLE" && cell.table) {
      const table = cell.table;
      const ordersCount = getTableOrders(table.id).length;

      return (
        <Box
          key={`${x}-${y}`}
          onClick={() => handleTableClick(table)}
          sx={{
            aspectRatio: "1",
            border: 2,
            borderColor: ordersCount > 0 ? "success.main" : "primary.main",
            borderRadius: 2,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
            bgcolor: ordersCount > 0 ? "success.light" : "primary.light",
            transition: "all 0.2s",
            position: "relative",
            "&:hover": {
              transform: "scale(1.05)",
              boxShadow: 3,
            },
          }}
        >
          <TableBarIcon
            sx={{
              fontSize: { xs: 20, sm: 24 },
              color: ordersCount > 0 ? "success.dark" : "primary.dark",
            }}
          />
          <Typography
            variant="caption"
            fontWeight="bold"
            sx={{ fontSize: { xs: "0.65rem", sm: "0.75rem" } }}
          >
            {table.tableNumber}
          </Typography>
          {ordersCount > 0 && (
            <Chip
              label={ordersCount}
              size="small"
              color="success"
              sx={{
                position: "absolute",
                top: 2,
                right: 2,
                height: 20,
                fontSize: "0.65rem",
              }}
            />
          )}
        </Box>
      );
    } else if (cell.cellType === "WALL") {
      const wallStyles: any = {
        horizontal: { height: "25%", width: "100%", bgcolor: "grey.700" },
        vertical: { width: "25%", height: "100%", bgcolor: "grey.700" },
        "corner-tl": {
          width: "100%",
          height: "100%",
          bgcolor: "grey.700",
          borderRadius: "0 0 100% 0",
        },
        "corner-tr": {
          width: "100%",
          height: "100%",
          bgcolor: "grey.700",
          borderRadius: "0 0 0 100%",
        },
        "corner-bl": {
          width: "100%",
          height: "100%",
          bgcolor: "grey.700",
          borderRadius: "0 100% 0 0",
        },
        "corner-br": {
          width: "100%",
          height: "100%",
          bgcolor: "grey.700",
          borderRadius: "100% 0 0 0",
        },
      };
      const style = wallStyles[cell.orientation] || wallStyles.horizontal;

      return (
        <Box
          key={`${x}-${y}`}
          sx={{
            aspectRatio: "1",
            border: 2,
            borderColor: "grey.700",
            borderRadius: 2,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            bgcolor: "grey.200",
          }}
        >
          <Box sx={style} />
        </Box>
      );
    } else if (cell.cellType === "DOOR") {
      return (
        <Box
          key={`${x}-${y}`}
          sx={{
            aspectRatio: "1",
            border: 2,
            borderColor: "#795548",
            borderRadius: 2,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            bgcolor: "#BCAAA4",
          }}
        >
          <Typography
            variant="caption"
            sx={{ fontSize: "0.6rem" }}
          >
            🚪
          </Typography>
        </Box>
      );
    } else {
      return (
        <Box
          key={`${x}-${y}`}
          sx={{
            aspectRatio: "1",
            border: 1,
            borderColor: "grey.200",
            borderRadius: 2,
            bgcolor: "transparent",
          }}
        />
      );
    }
  };

  return (
    <Container
      maxWidth="xl"
      sx={{ py: 2 }}
    >
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="center"
        sx={{ mb: 2 }}
      >
        <Typography
          variant="h4"
          component="h1"
          fontWeight="bold"
        >
          {t("dashboard")}
        </Typography>
        <LanguagePicker />
      </Stack>

      <PermissionGate permission={Permission.VIEW_KITCHEN}>
        <Box sx={{ mb: 3 }}>
          <Button
            component={Link}
            href="/admin/kitchen"
            variant="outlined"
            size="large"
            startIcon={<RestaurantIcon />}
            fullWidth
            sx={{ justifyContent: "flex-start", py: 1.5 }}
          >
            Kitchen Dashboard
          </Button>
        </Box>
      </PermissionGate>

      <PermissionGate permission={Permission.VIEW_TABLES}>
        <Box sx={{ mb: 3 }}>
          <Button
            component={Link}
            href="/admin/tables"
            variant="outlined"
            size="large"
            startIcon={<TableBarIcon />}
            fullWidth
            sx={{ justifyContent: "flex-start", py: 1.5 }}
          >
            See Tables ({tables?.length || 0})
          </Button>
        </Box>

        {/* Table Layout Section */}
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Stack
              direction="row"
              justifyContent="space-between"
              alignItems="center"
              sx={{ mb: 2 }}
            >
              <Typography
                variant="h6"
                fontWeight="bold"
              >
                Restaurant Layout
              </Typography>
              <Stack
                direction="row"
                spacing={1}
              >
                <Button
                  component={Link}
                  href="/admin/table-layout"
                  size="small"
                  variant="outlined"
                >
                  Edit Layout
                </Button>
                <IconButton
                  size="small"
                  onClick={() => setShowTableLayout(!showTableLayout)}
                >
                  <ExpandMoreIcon
                    sx={{
                      transform: showTableLayout
                        ? "rotate(180deg)"
                        : "rotate(0deg)",
                      transition: "transform 0.3s",
                    }}
                  />
                </IconButton>
              </Stack>
            </Stack>

            <Collapse in={showTableLayout}>
              {layoutCells && restaurant && (
                <Box
                  sx={{
                    overflowX: "auto",
                    pb: 2,
                  }}
                >
                  <Box
                    sx={{
                      display: "grid",
                      gridTemplateColumns: `repeat(${restaurant.layoutGridWidth || 10}, minmax(0, 1fr))`,
                      gap: { xs: 0.5, sm: 0.75 },
                      p: { xs: 1, sm: 1.5 },
                      bgcolor: "grey.50",
                      borderRadius: 2,
                      border: "1px solid",
                      borderColor: "grey.300",
                      minWidth: "fit-content",
                    }}
                  >
                    {(() => {
                      const gridHeight = restaurant.layoutGridHeight || 8;
                      const gridWidth = restaurant.layoutGridWidth || 10;
                      const grid: any[][] = Array(gridHeight)
                        .fill(null)
                        .map(() =>
                          Array(gridWidth)
                            .fill(null)
                            .map(() => ({ cellType: "EMPTY" })),
                        );

                      layoutCells.forEach((cell: any) => {
                        if (cell.gridY < gridHeight && cell.gridX < gridWidth) {
                          grid[cell.gridY][cell.gridX] = cell;
                        }
                      });

                      return grid.map((row, y) =>
                        row.map((cell, x) => renderTableLayoutCell(cell, x, y)),
                      );
                    })()}
                  </Box>
                </Box>
              )}
              {(!layoutCells || layoutCells.length === 0) && (
                <Alert severity="info">
                  No table layout configured yet.{" "}
                  <Link href="/admin/table-layout">Configure layout</Link>
                </Alert>
              )}
            </Collapse>
          </CardContent>
        </Card>
      </PermissionGate>

      {/* Theme Settings Section */}
      <PermissionGate permission={Permission.EDIT_THEME}>
        <ThemeSettingsCard />
      </PermissionGate>

      {/* Recent Orders Section */}
      <PermissionGate permission={Permission.VIEW_ORDERS}>
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Stack spacing={2}>
              <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="center"
              >
                <Typography
                  variant="h6"
                  fontWeight="bold"
                >
                  Recent Orders
                </Typography>
                <Button
                  variant="contained"
                  size="small"
                  onClick={() => setGroupByTable(!groupByTable)}
                >
                  {groupByTable ? "View All Orders" : "Group by Table"}
                </Button>
              </Stack>

              {/* Filters and Search */}
              <Stack
                direction={{ xs: "column", sm: "row" }}
                spacing={1}
              >
                <TextField
                  placeholder="Search by Order ID..."
                  value={orderIdSearch}
                  onChange={(e) => setOrderIdSearch(e.target.value)}
                  size="small"
                  fullWidth
                  sx={{ flex: 1 }}
                />
                <FormControl
                  size="small"
                  sx={{ minWidth: { sm: 192 } }}
                >
                  <InputLabel>Table Filter</InputLabel>
                  <Select
                    value={selectedTableFilter}
                    label="Table Filter"
                    onChange={(e) => setSelectedTableFilter(e.target.value)}
                  >
                    <MenuItem value="all">All Tables</MenuItem>
                    {tables?.map((table: any) => (
                      <MenuItem
                        key={table.id}
                        value={table.id}
                      >
                        Table {table.tableNumber}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Stack>
            </Stack>
          </CardContent>
          {recentOrders && recentOrders.length > 0 ? (
            groupByTable ? (
              <Stack spacing={3}>
                {(() => {
                  // Group orders by table
                  const ordersByTable = recentOrders.reduce(
                    (acc: any, order: any) => {
                      const tableId = order.table?.id || "no-table";
                      if (!acc[tableId]) {
                        acc[tableId] = {
                          table: order.table,
                          orders: [],
                        };
                      }
                      acc[tableId].orders.push(order);
                      return acc;
                    },
                    {},
                  );

                  return Object.values(ordersByTable).map((group: any) => {
                    const unpaidOrders = group.orders.filter(
                      (o: any) => !o.paid,
                    );
                    const unservedOrders = group.orders.filter(
                      (o: any) => o.status !== "SERVED",
                    );
                    const totalAmount = group.orders.reduce(
                      (sum: number, order: any) => sum + Number(order.total),
                      0,
                    );
                    const unpaidAmount = unpaidOrders.reduce(
                      (sum: number, order: any) => sum + Number(order.total),
                      0,
                    );

                    // Determine next status for bulk update
                    const getNextStatus = () => {
                      const statuses = unservedOrders.map((o: any) => o.status);
                      if (statuses.includes("PENDING")) return "PREPARING";
                      if (statuses.includes("PREPARING")) return "READY";
                      if (statuses.includes("READY")) return "SERVED";
                      return null;
                    };
                    const nextStatus = getNextStatus();

                    return (
                      <Card
                        key={group.table?.id || "no-table"}
                        variant="outlined"
                        sx={{ bgcolor: "grey.50" }}
                      >
                        <CardContent>
                          <Stack
                            direction="row"
                            justifyContent="space-between"
                            alignItems="center"
                            sx={{ mb: 2 }}
                          >
                            <Box>
                              <Typography
                                variant="h6"
                                fontWeight="bold"
                              >
                                Table {group.table?.tableNumber || "Unknown"}
                              </Typography>
                              <Typography
                                variant="body2"
                                color="text.secondary"
                              >
                                {group.orders.length} order
                                {group.orders.length !== 1 ? "s" : ""}
                              </Typography>
                            </Box>
                            <Box textAlign="right">
                              <Typography
                                variant="h5"
                                color="primary"
                                fontWeight="bold"
                              >
                                ${totalAmount.toFixed(2)}
                              </Typography>
                              {unpaidAmount > 0 && (
                                <Typography
                                  variant="body2"
                                  color="warning.main"
                                >
                                  ${unpaidAmount.toFixed(2)} unpaid
                                </Typography>
                              )}
                            </Box>
                          </Stack>
                          {unservedOrders.length > 0 && nextStatus && (
                            <Button
                              fullWidth
                              variant="contained"
                              sx={{ mb: 2 }}
                              onClick={() =>
                                handleBulkUpdateStatus(
                                  unservedOrders
                                    .filter((o: any) => {
                                      if (nextStatus === "PREPARING")
                                        return o.status === "PENDING";
                                      if (nextStatus === "READY")
                                        return o.status === "PREPARING";
                                      if (nextStatus === "SERVED")
                                        return o.status === "READY";
                                      return false;
                                    })
                                    .map((o: any) => o.id),
                                  nextStatus,
                                )
                              }
                            >
                              {nextStatus === "PREPARING" &&
                                "Start Preparing All Pending"}
                              {nextStatus === "READY" &&
                                "Mark All Preparing as Ready"}
                              {nextStatus === "SERVED" &&
                                "Mark All Ready as Served"}
                            </Button>
                          )}
                          {unpaidOrders.length > 0 && (
                            <Button
                              fullWidth
                              variant="contained"
                              color="success"
                              sx={{ mb: 2 }}
                              onClick={() =>
                                handleOpenBulkMarkPaidModal(
                                  unpaidOrders.map((o: any) => o.id),
                                )
                              }
                            >
                              Pay All Unpaid Orders (${unpaidAmount.toFixed(2)})
                            </Button>
                          )}
                          <Stack spacing={1}>
                            {group.orders.map((order: any) => (
                              <Card
                                key={order.id}
                                variant="outlined"
                                sx={{ bgcolor: "white" }}
                              >
                                <CardContent
                                  sx={{ p: 2, "&:last-child": { pb: 2 } }}
                                >
                                  <Stack
                                    direction="row"
                                    justifyContent="space-between"
                                    alignItems="flex-start"
                                  >
                                    <Box>
                                      <Typography
                                        variant="body2"
                                        fontWeight="600"
                                      >
                                        Order #{order.id.slice(0, 8)}
                                      </Typography>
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
                                    <Box textAlign="right">
                                      <Typography
                                        variant="body2"
                                        fontWeight="bold"
                                        sx={{ mt: 0.5 }}
                                      >
                                        ${Number(order.total).toFixed(2)}
                                      </Typography>
                                      <Typography
                                        variant="caption"
                                        fontWeight="500"
                                        color={
                                          order.paid
                                            ? "success.main"
                                            : "warning.main"
                                        }
                                      >
                                        {order.paid ? "✓ Paid" : "Unpaid"}
                                      </Typography>
                                    </Box>
                                  </Stack>
                                </CardContent>
                              </Card>
                            ))}
                          </Stack>
                        </CardContent>
                      </Card>
                    );
                  });
                })()}
              </Stack>
            ) : (
              <Stack spacing={2}>
                {(() => {
                  // Apply filters
                  let filteredOrders = recentOrders;

                  // Filter by table
                  if (selectedTableFilter !== "all") {
                    filteredOrders = filteredOrders.filter(
                      (order: any) => order.table?.id === selectedTableFilter,
                    );
                  }

                  // Filter by order ID search
                  if (orderIdSearch.trim()) {
                    filteredOrders = filteredOrders.filter((order: any) =>
                      order.id
                        .toLowerCase()
                        .includes(orderIdSearch.toLowerCase()),
                    );
                  }

                  // Limit to 10 orders unless "Show More" is clicked
                  const displayOrders = showAllOrders
                    ? filteredOrders
                    : filteredOrders.slice(0, 10);

                  return (
                    <>
                      {displayOrders.map((order: any) => (
                        <Card
                          key={order.id}
                          variant="outlined"
                          sx={{
                            transition: "box-shadow 0.2s",
                            "&:hover": { boxShadow: 3 },
                            border: 2,
                            borderColor:
                              order.assignedToUserId === user?.id
                                ? "primary.main"
                                : "divider",
                            bgcolor:
                              order.assignedToUserId === user?.id
                                ? "primary.light"
                                : "white",
                          }}
                        >
                          <CardContent>
                            {order.assignedToUserId === user?.id && (
                              <Chip
                                label="ASSIGNED TO YOU"
                                color="primary"
                                size="small"
                                sx={{
                                  fontWeight: "bold",
                                  mb: 1,
                                }}
                              />
                            )}
                            <Stack
                              direction={{ xs: "column", sm: "row" }}
                              justifyContent="space-between"
                              alignItems="flex-start"
                              spacing={2}
                              sx={{ mb: 2 }}
                            >
                              <Box sx={{ flex: 1, minWidth: 200 }}>
                                <Typography
                                  variant="subtitle1"
                                  fontWeight="600"
                                >
                                  Table {order.table?.tableNumber} - Order #
                                  {order.id.slice(0, 8)}
                                </Typography>
                                <Typography
                                  variant="caption"
                                  color="text.secondary"
                                >
                                  {new Date(order.createdAt).toLocaleString()}
                                </Typography>
                              </Box>
                              <Stack
                                alignItems="flex-end"
                                spacing={1}
                              >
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
                                            : order.status === "CANCELLED"
                                              ? "error"
                                              : "default"
                                  }
                                />
                                <Typography
                                  variant="body2"
                                  fontWeight="bold"
                                >
                                  ${Number(order.total).toFixed(2)}
                                </Typography>
                              </Stack>
                            </Stack>
                            <Box>
                              {order.orderItems
                                ?.slice(0, 3)
                                .map((item: any) => (
                                  <Box
                                    key={item.id}
                                    sx={{ mb: 1 }}
                                  >
                                    <Stack
                                      direction="row"
                                      justifyContent="space-between"
                                      alignItems="center"
                                      spacing={1}
                                    >
                                      <Typography variant="body2">
                                        {item.quantity}x {item.menuItem.name}
                                      </Typography>
                                      <Stack
                                        direction="row"
                                        alignItems="center"
                                        spacing={1}
                                      >
                                        <Typography variant="body2">
                                          ${Number(item.itemPrice).toFixed(2)}
                                        </Typography>
                                        {!order.paid && (
                                          <IconButton
                                            size="small"
                                            color="error"
                                            onClick={() =>
                                              handleRemoveItem(
                                                item.id,
                                                item.menuItem.name,
                                                item.quantity,
                                              )
                                            }
                                            sx={{ p: 0.5 }}
                                          >
                                            <DeleteIcon fontSize="small" />
                                          </IconButton>
                                        )}
                                      </Stack>
                                    </Stack>
                                    {item.subMenuItems &&
                                      item.subMenuItems.length > 0 && (
                                        <Box sx={{ ml: 2 }}>
                                          {item.subMenuItems.map((si: any) => (
                                            <Typography
                                              key={si.id}
                                              variant="caption"
                                              color="text.secondary"
                                              display="block"
                                            >
                                              + {si.subMenuItemName} (×
                                              {si.quantity}) +$
                                              {(si.price * si.quantity).toFixed(
                                                2,
                                              )}
                                            </Typography>
                                          ))}
                                        </Box>
                                      )}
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
                            </Box>
                            <Divider sx={{ my: 2 }} />
                            {/* Assigned User - Only show if assigned to someone else */}
                            {order.assignedToUser &&
                              order.assignedToUserId !== user?.id && (
                                <Box sx={{ mb: 2 }}>
                                  <Typography
                                    variant="caption"
                                    color="text.secondary"
                                  >
                                    Assigned to:
                                  </Typography>
                                  <Chip
                                    icon={<PersonAddIcon />}
                                    label={order.assignedToUser.name}
                                    size="small"
                                    color="info"
                                    variant="outlined"
                                    sx={{ ml: 1 }}
                                  />
                                </Box>
                              )}

                            {/* Payment Status */}
                            <Box sx={{ mb: 2 }}>
                              <Typography
                                variant="body2"
                                fontWeight="500"
                                color={
                                  order.paid
                                    ? "success.main"
                                    : order.status === "CANCELLED"
                                      ? "error.main"
                                      : "warning.main"
                                }
                              >
                                {order.paid
                                  ? "✓ Paid"
                                  : order.status === "CANCELLED"
                                    ? "✗ Cancelled"
                                    : "Unpaid"}
                              </Typography>
                            </Box>

                            {/* Action Buttons */}
                            <Stack spacing={1}>
                              <Box
                                sx={{
                                  display: "grid",
                                  gridTemplateColumns: {
                                    xs: "repeat(2, 1fr)",
                                    sm: "repeat(3, 1fr)",
                                  },
                                  gap: 1,
                                }}
                              >
                                {/* Assign Button - Available for all orders */}
                                <Box>
                                  <Button
                                    fullWidth
                                    size="small"
                                    variant="outlined"
                                    onClick={() =>
                                      handleOpenAssignModal(
                                        order.id,
                                        order.assignedToUserId,
                                      )
                                    }
                                    title="Assign staff member"
                                  >
                                    {order.assignedToUser
                                      ? "Reassign"
                                      : "Assign"}
                                  </Button>
                                </Box>

                                {/* Status Update Buttons */}
                                {!order.paid &&
                                  order.status !== "CANCELLED" && (
                                    <>
                                      {order.status === "PENDING" && (
                                        <Box>
                                          <Button
                                            fullWidth
                                            size="small"
                                            variant="contained"
                                            onClick={() =>
                                              handleUpdateStatus(
                                                order.id,
                                                "PREPARING",
                                              )
                                            }
                                          >
                                            Start Preparing
                                          </Button>
                                        </Box>
                                      )}
                                      {order.status === "PREPARING" && (
                                        <Box>
                                          <Button
                                            fullWidth
                                            size="small"
                                            variant="contained"
                                            onClick={() =>
                                              handleUpdateStatus(
                                                order.id,
                                                "READY",
                                              )
                                            }
                                          >
                                            Mark Ready
                                          </Button>
                                        </Box>
                                      )}
                                      {order.status === "READY" && (
                                        <Box>
                                          <Button
                                            fullWidth
                                            size="small"
                                            variant="contained"
                                            color="secondary"
                                            onClick={() =>
                                              handleUpdateStatus(
                                                order.id,
                                                "SERVED",
                                              )
                                            }
                                          >
                                            Mark Served
                                          </Button>
                                        </Box>
                                      )}

                                      {/* Mark Paid Button */}
                                      <Box>
                                        <Button
                                          fullWidth
                                          size="small"
                                          variant="contained"
                                          color="success"
                                          onClick={() =>
                                            handleOpenMarkPaidModal(order.id)
                                          }
                                        >
                                          Mark Paid
                                        </Button>
                                      </Box>

                                      {/* Cancel Order Button */}
                                      <PermissionGate
                                        permission={Permission.CANCEL_ORDER}
                                      >
                                        <Box>
                                          <Button
                                            fullWidth
                                            size="small"
                                            variant="contained"
                                            color="error"
                                            onClick={() =>
                                              handleCancelOrder(order.id)
                                            }
                                          >
                                            Cancel Order
                                          </Button>
                                        </Box>
                                      </PermissionGate>
                                    </>
                                  )}
                              </Box>

                              {/* View Details Link */}
                              <Button
                                component={Link}
                                href="/admin/tables"
                                fullWidth
                                size="small"
                                sx={{ textAlign: "center" }}
                              >
                                View Details →
                              </Button>
                            </Stack>
                          </CardContent>
                        </Card>
                      ))}
                      {filteredOrders.length > 10 && !showAllOrders && (
                        <Box
                          textAlign="center"
                          sx={{ pt: 2 }}
                        >
                          <Button
                            variant="outlined"
                            onClick={() => setShowAllOrders(true)}
                          >
                            See More ({filteredOrders.length - 10} more orders)
                          </Button>
                        </Box>
                      )}
                      {showAllOrders && filteredOrders.length > 10 && (
                        <Box
                          textAlign="center"
                          sx={{ pt: 2 }}
                        >
                          <Button
                            variant="outlined"
                            color="inherit"
                            onClick={() => setShowAllOrders(false)}
                          >
                            Show Less
                          </Button>
                        </Box>
                      )}
                    </>
                  );
                })()}
              </Stack>
            )
          ) : (
            <Typography
              variant="body2"
              color="text.secondary"
              textAlign="center"
              py={4}
            >
              No recent orders
            </Typography>
          )}
        </Card>
      </PermissionGate>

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
        <DialogTitle>
          {selectedTableOrders.length > 0
            ? `Mark ${selectedTableOrders.length} Orders as Paid`
            : "Mark Order as Paid"}
        </DialogTitle>
        <DialogContent>
          <Stack
            spacing={3}
            sx={{ mt: 1 }}
          >
            <FormControl component="fieldset">
              <Typography
                variant="body2"
                fontWeight="medium"
                gutterBottom
              >
                Payment Method
              </Typography>
              <RadioGroup
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as "CASH")}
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
                value={cardIdentifier}
                onChange={(e) => setCardIdentifier(e.target.value)}
                placeholder="Enter terminal transaction reference"
                fullWidth
                size="small"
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
            onClick={handleMarkPaid}
            disabled={markPaidMutation.isPending}
            variant="contained"
            color="success"
          >
            {markPaidMutation.isPending ? "Processing..." : "Mark as Paid"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Item Removal Confirmation Modal */}
      <Dialog
        open={!!itemToRemove}
        onClose={() => {
          setItemToRemove(null);
          setSelectedQuantity(1);
        }}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Remove this item from the order?</DialogTitle>
        <DialogContent>
          <Typography
            color="text.secondary"
            gutterBottom
          >
            &quot;{itemToRemove?.name}&quot;
          </Typography>

          {/* Quantity Selector - only show if item has more than 1 */}
          {itemToRemove && itemToRemove.quantity > 1 && (
            <Box sx={{ mt: 3 }}>
              <Typography
                variant="body2"
                fontWeight="medium"
                gutterBottom
              >
                Quantity to remove
              </Typography>
              <Stack
                direction="row"
                spacing={2}
                alignItems="center"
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
                  textAlign="center"
                  flex={1}
                >
                  <Typography
                    variant="h5"
                    component="span"
                  >
                    {selectedQuantity}
                  </Typography>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    component="span"
                    sx={{ ml: 1 }}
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
            Cancel
          </Button>
          <Button
            onClick={confirmRemoveItem}
            variant="contained"
            color="error"
          >
            Remove
          </Button>
        </DialogActions>
      </Dialog>

      {/* Error Modal */}
      <Dialog
        open={!!showError}
        onClose={() => setShowError(null)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle sx={{ color: "error.main" }}>Error</DialogTitle>
        <DialogContent>
          <Typography color="text.secondary">{showError}</Typography>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => setShowError(null)}
            variant="contained"
          >
            Close
          </Button>
        </DialogActions>
      </Dialog>

      {/* Assign Order Modal */}
      <Dialog
        open={assignModalOpen}
        onClose={() => {
          setAssignModalOpen(false);
          setOrderToAssign(null);
          setSelectedUserId(null);
        }}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Assign Order to Staff</DialogTitle>
        <DialogContent>
          <FormControl
            fullWidth
            sx={{ mt: 2 }}
          >
            <Typography
              variant="body2"
              fontWeight="medium"
              gutterBottom
            >
              Select Staff Member
            </Typography>
            <Select
              value={selectedUserId || ""}
              onChange={(e) => setSelectedUserId(e.target.value || null)}
              size="small"
            >
              <MenuItem value="">Unassigned</MenuItem>
              {users
                ?.filter((u: any) => u.role === "STAFF" || u.role === "ADMIN")
                .map((user: any) => (
                  <MenuItem
                    key={user.id}
                    value={user.id}
                  >
                    {user.name} ({user.role})
                  </MenuItem>
                ))}
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => {
              setAssignModalOpen(false);
              setOrderToAssign(null);
              setSelectedUserId(null);
            }}
            disabled={assignOrderMutation.isPending}
          >
            Cancel
          </Button>
          <Button
            onClick={handleAssignOrder}
            disabled={assignOrderMutation.isPending}
            variant="contained"
          >
            {assignOrderMutation.isPending ? "Assigning..." : "Assign"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Table Details Dialog */}
      <Dialog
        open={tableDialogOpen}
        onClose={() => {
          setTableDialogOpen(false);
          setSelectedTable(null);
        }}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          <Stack
            direction="row"
            alignItems="center"
            spacing={1}
          >
            <TableBarIcon />
            <Typography variant="h6">
              Table {selectedTable?.tableNumber}
            </Typography>
          </Stack>
        </DialogTitle>
        <DialogContent>
          {selectedTable && (
            <Stack spacing={3}>
              {/* Create New Order */}
              <Paper sx={{ p: 2, bgcolor: "primary.light" }}>
                <Stack
                  direction="row"
                  alignItems="center"
                  spacing={2}
                >
                  <AddCircleIcon sx={{ fontSize: 40, color: "primary.dark" }} />
                  <Box flex={1}>
                    <Typography
                      variant="subtitle2"
                      fontWeight="bold"
                    >
                      Create New Order
                    </Typography>
                    <Typography
                      variant="body2"
                      color="text.secondary"
                    >
                      Start a new order for this table
                    </Typography>
                  </Box>
                  <Button
                    variant="contained"
                    component={Link}
                    href={getTableQRUrl(selectedTable)}
                    target="_blank"
                  >
                    Open Menu
                  </Button>
                </Stack>
              </Paper>

              {/* Active Orders */}
              <Box>
                <Stack
                  direction="row"
                  alignItems="center"
                  spacing={1}
                  mb={2}
                >
                  <ReceiptIcon />
                  <Typography
                    variant="subtitle2"
                    fontWeight="bold"
                  >
                    Active Orders ({getTableOrders(selectedTable.id).length})
                  </Typography>
                </Stack>

                {getTableOrders(selectedTable.id).length > 0 ? (
                  <Stack spacing={2}>
                    {getTableOrders(selectedTable.id).map((order: any) => {
                      const calculateItemPrice = (item: any) => {
                        let itemTotal =
                          (item.menuItem?.price || 0) * item.quantity;
                        if (item.subMenuItems && item.subMenuItems.length > 0) {
                          item.subMenuItems.forEach((subItem: any) => {
                            itemTotal +=
                              (subItem.subMenuItem?.price || 0) * item.quantity;
                          });
                        }
                        return itemTotal;
                      };

                      return (
                        <Paper
                          key={order.id}
                          sx={{
                            p: 2,
                            border: 2,
                            borderColor:
                              order.assignedToUserId === user?.id
                                ? "primary.main"
                                : "divider",
                            bgcolor:
                              order.assignedToUserId === user?.id
                                ? "primary.light"
                                : "white",
                            position: "relative",
                          }}
                        >
                          <Stack spacing={1.5}>
                            {order.assignedToUserId === user?.id && (
                              <Chip
                                label="ASSIGNED TO YOU"
                                color="primary"
                                size="small"
                                sx={{
                                  fontWeight: "bold",
                                  alignSelf: "flex-start",
                                }}
                              />
                            )}
                            <Stack
                              direction="row"
                              justifyContent="space-between"
                              alignItems="center"
                            >
                              <Typography
                                variant="subtitle2"
                                fontWeight="bold"
                              >
                                Order #{order.id.slice(-8)}
                              </Typography>
                              <Chip
                                label={order.status}
                                size="small"
                                color={
                                  order.status === "PENDING"
                                    ? "warning"
                                    : order.status === "PREPARING"
                                      ? "info"
                                      : "success"
                                }
                              />
                            </Stack>

                            {order.assignedToUser &&
                              order.assignedToUserId !== user?.id && (
                                <Stack
                                  direction="row"
                                  spacing={1}
                                  alignItems="center"
                                >
                                  <PersonAddIcon sx={{ fontSize: 16 }} />
                                  <Typography
                                    variant="caption"
                                    color="text.secondary"
                                  >
                                    Assigned to: {order.assignedToUser.name}
                                  </Typography>
                                </Stack>
                              )}

                            <Divider />

                            {order.orderItems && order.orderItems.length > 0 ? (
                              order.orderItems.map((item: any) => (
                                <Stack
                                  key={item.id}
                                  direction="row"
                                  justifyContent="space-between"
                                >
                                  <Typography variant="body2">
                                    {item.quantity}x{" "}
                                    {item.menuItem?.name || item.name}
                                    {item.subMenuItems?.[0]?.subMenuItem
                                      ?.name &&
                                      ` - ${item.subMenuItems[0].subMenuItem.name}`}
                                  </Typography>
                                  <Typography
                                    variant="body2"
                                    fontWeight="medium"
                                  >
                                    ${calculateItemPrice(item).toFixed(2)}
                                  </Typography>
                                </Stack>
                              ))
                            ) : (
                              <Typography
                                variant="body2"
                                color="text.secondary"
                              >
                                No items in this order
                              </Typography>
                            )}

                            <Divider />

                            <Stack
                              direction="row"
                              justifyContent="space-between"
                              alignItems="center"
                            >
                              <Typography
                                variant="subtitle2"
                                fontWeight="bold"
                              >
                                Total
                              </Typography>
                              <Typography
                                variant="subtitle2"
                                fontWeight="bold"
                              >
                                $
                                {typeof order.total === "number"
                                  ? order.total.toFixed(2)
                                  : Number(order.total || 0).toFixed(2)}
                              </Typography>
                            </Stack>

                            {order.isPaid ? (
                              <Chip
                                label="Paid"
                                color="success"
                                size="small"
                              />
                            ) : (
                              <Typography
                                variant="body2"
                                color="warning.main"
                                fontWeight="medium"
                              >
                                Unpaid
                              </Typography>
                            )}

                            <Divider />

                            {/* Action Buttons */}
                            <Stack spacing={1}>
                              <Stack
                                direction="row"
                                spacing={1}
                              >
                                <Button
                                  variant="outlined"
                                  size="small"
                                  fullWidth
                                  startIcon={<PersonAddIcon />}
                                  onClick={() =>
                                    handleOpenAssignModal(
                                      order.id,
                                      order.assignedToUserId,
                                    )
                                  }
                                >
                                  Assign
                                </Button>
                                <Button
                                  variant="contained"
                                  size="small"
                                  fullWidth
                                  onClick={() =>
                                    handleUpdateStatus(order.id, "PREPARING")
                                  }
                                  disabled={order.status !== "PENDING"}
                                >
                                  Start Preparing
                                </Button>
                              </Stack>

                              <Stack
                                direction="row"
                                spacing={1}
                              >
                                {!order.isPaid && (
                                  <Button
                                    variant="contained"
                                    size="small"
                                    fullWidth
                                    color="success"
                                    onClick={() => {
                                      setSelectedOrderId(order.id);
                                      setTableDialogOpen(false);
                                      setMarkPaidModalOpen(true);
                                    }}
                                  >
                                    Mark Paid
                                  </Button>
                                )}
                                <Button
                                  variant="contained"
                                  size="small"
                                  fullWidth
                                  color="error"
                                  onClick={() => handleCancelOrder(order.id)}
                                  disabled={order.isPaid}
                                >
                                  Cancel Order
                                </Button>
                              </Stack>
                            </Stack>
                          </Stack>
                        </Paper>
                      );
                    })}
                  </Stack>
                ) : (
                  <Alert severity="info">No active orders for this table</Alert>
                )}
              </Box>

              {/* QR Code Section */}
              <Paper sx={{ p: 2, bgcolor: "grey.50" }}>
                <Stack
                  spacing={2}
                  alignItems="center"
                >
                  <Typography
                    variant="subtitle2"
                    fontWeight="bold"
                  >
                    QR Code
                  </Typography>
                  <Box
                    sx={{
                      p: 2,
                      bgcolor: "white",
                      borderRadius: 2,
                      display: "inline-block",
                    }}
                  >
                    <img
                      src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(getTableQRUrl(selectedTable))}`}
                      alt="Table QR Code"
                      width={200}
                      height={200}
                    />
                  </Box>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                  >
                    {getTableQRUrl(selectedTable)}
                  </Typography>
                  <Button
                    startIcon={<QrCodeIcon />}
                    size="small"
                    onClick={() => {
                      const link = document.createElement("a");
                      link.href = `https://api.qrserver.com/v1/create-qr-code/?size=500x500&data=${encodeURIComponent(getTableQRUrl(selectedTable))}`;
                      link.download = `table-${selectedTable.tableNumber}-qr.png`;
                      link.click();
                    }}
                  >
                    Download QR Code
                  </Button>
                </Stack>
              </Paper>
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => {
              setTableDialogOpen(false);
              setSelectedTable(null);
            }}
          >
            Close
          </Button>
        </DialogActions>
      </Dialog>

      {/* Quick Actions Section */}
      <Card>
        <CardContent>
          <Typography
            variant="h6"
            gutterBottom
          >
            {t("quickActions")}
          </Typography>
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", md: "repeat(2, 1fr)" },
              gap: 2,
            }}
          >
            <PermissionGate permission={Permission.CREATE_MENU_ITEM}>
              <Box>
                <Button
                  component={Link}
                  href="/admin/menu/new"
                  fullWidth
                  variant="contained"
                  size="large"
                >
                  Add Menu Item
                </Button>
              </Box>
            </PermissionGate>
            <PermissionGate permission={Permission.CREATE_TABLE}>
              <Box>
                <Button
                  component={Link}
                  href="/admin/tables/new"
                  fullWidth
                  variant="outlined"
                  size="large"
                >
                  Add Table
                </Button>
              </Box>
            </PermissionGate>
          </Box>
        </CardContent>
      </Card>
    </Container>
  );
}
