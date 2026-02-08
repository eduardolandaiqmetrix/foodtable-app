"use client";

import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { useCartStore } from "@/store/cartStore";
import { useSessionStore } from "@/store/sessionStore";
import api from "@/lib/api";
import Link from "next/link";
import { useState, useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import {
  Box,
  Container,
  Typography,
  Button,
  Card,
  CardContent,
  CardMedia,
  Stack,
  Chip,
  Dialog,
  DialogContent,
  DialogActions,
  TextField,
  IconButton,
  CircularProgress,
  Grid,
  Checkbox,
  FormControlLabel,
  Badge,
  AppBar,
  Toolbar,
  Fab,
  Snackbar,
  Alert,
  Divider,
  Paper,
  Collapse,
  Rating,
} from "@mui/material";
import {
  Add as AddIcon,
  Remove as RemoveIcon,
  Close as CloseIcon,
  ShoppingCart as ShoppingCartIcon,
  Receipt as ReceiptIcon,
  Star as StarIcon,
  Speed as SpeedIcon,
  AccessTime as AccessTimeIcon,
  HourglassEmpty as HourglassEmptyIcon,
  ChevronRight as ChevronRightIcon,
  NotificationImportant as NotificationImportantIcon,
  Search as SearchIcon,
  ExpandMore as ExpandMoreIcon,
  ExpandLess as ExpandLessIcon,
  Info as InfoIcon,
} from "@mui/icons-material";
import { useTheme } from "@mui/material/styles";

export default function MenuPage() {
  const params = useParams();
  const router = useRouter();
  const locale = params.locale as string;
  const theme = useTheme();
  const { restaurantId, qrToken } = params;
  const addItem = useCartStore((state) => state.addItem);
  const getTotalItems = useCartStore((state) => state.getTotalItems);
  const t = useTranslations("menu");

  // Helper function for preparation speed colors
  const getSpeedColor = (speed: string) => {
    switch (speed) {
      case "FAST":
        return {
          bg: theme.palette.success.main,
          text: "#fff",
          label: "Quick",
          icon: "⚡",
        };
      case "MEDIUM":
        return {
          bg: theme.palette.warning.main,
          text: "#fff",
          label: "Normal",
          icon: "⏱️",
        };
      default:
        return {
          bg: theme.palette.error.main,
          text: "#fff",
          label: "Takes Time",
          icon: "🕐",
        };
    }
  };

  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState("");
  const [allergies, setAllergies] = useState("");
  const [selectedSubItems, setSelectedSubItems] = useState<{
    [key: string]: number;
  }>({});
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const headerRef = useRef<HTMLDivElement>(null);
  const [headerHeight, setHeaderHeight] = useState(0);
  const [callingStaff, setCallingStaff] = useState(false);
  const [staffCalled, setStaffCalled] = useState(false);
  const [expandedDescription, setExpandedDescription] = useState<string | null>(
    null,
  );
  const tableId = useSessionStore((state) => state.tableId);

  const { data, isLoading } = useQuery({
    queryKey: ["menu", restaurantId],
    queryFn: async () => {
      const response = await api.get(`/menu/${restaurantId}`);
      return response.data;
    },
  });

  const { data: themeData } = useQuery({
    queryKey: ["restaurant-theme", restaurantId],
    queryFn: async () => {
      const response = await api.get(`/menu/${restaurantId}/theme`);
      return response.data;
    },
  });

  const { data: qrData } = useQuery({
    queryKey: ["qr-validate", restaurantId, qrToken],
    queryFn: async () => {
      const response = await api.get(`/menu/qr/${restaurantId}/${qrToken}`);
      return response.data;
    },
  });

  const actualTableId = tableId || qrData?.id;

  useEffect(() => {
    if (headerRef.current) {
      setHeaderHeight(headerRef.current.offsetHeight);
    }
  }, [data]);

  useEffect(() => {
    if (qrData && !tableId) {
      useSessionStore.setState({ tableId: qrData.id });
    }
  }, [qrData, tableId]);

  const handleCallStaff = async () => {
    if (!actualTableId || callingStaff) return;

    try {
      setCallingStaff(true);
      await api.post(`/order/table/${actualTableId}/call-staff`);
      setStaffCalled(true);
      setTimeout(() => setStaffCalled(false), 30000);
    } catch (error) {
      console.error("Failed to call staff:", error);
    } finally {
      setCallingStaff(false);
    }
  };

  const handleSelectItem = (item: any) => {
    // Normalize subMenuItems structure (flatten from junction table)
    const normalizedItem = {
      ...item,
      subMenuItems:
        item.subMenuItems?.map((si: any) => si.subMenuItem || si) || [],
    };
    setSelectedItem(normalizedItem);
    setQuantity(1);
    setNotes("");
    setAllergies("");
    setSelectedSubItems({});
  };

  const handleAddToCart = () => {
    if (!selectedItem) return;

    const selectedSubItemsArray = Object.entries(selectedSubItems)
      .filter(([_, quantity]) => quantity > 0)
      .map(([id, quantity]) => {
        const subItem = selectedItem.subMenuItems.find(
          (si: any) => si.id === id,
        );
        return {
          id,
          subMenuItemId: id,
          name: subItem.name,
          price: subItem.price,
          quantity,
        };
      });

    addItem({
      menuItemId: selectedItem.id,
      name: selectedItem.name,
      price: selectedItem.price,
      quantity,
      notes,
      allergies,
      subMenuItems: selectedSubItemsArray,
      imageUrl: selectedItem.imageUrl,
    });

    setSelectedItem(null);
    setQuantity(1);
    setNotes("");
    setAllergies("");
    setSelectedSubItems({});
  };

  const toggleSubItem = (subItemId: string) => {
    setSelectedSubItems((prev) => ({
      ...prev,
      [subItemId]: prev[subItemId] > 0 ? 0 : 1,
    }));
  };

  const incrementSubItem = (subItemId: string) => {
    setSelectedSubItems((prev) => ({
      ...prev,
      [subItemId]: (prev[subItemId] || 0) + 1,
    }));
  };

  const decrementSubItem = (subItemId: string) => {
    setSelectedSubItems((prev) => ({
      ...prev,
      [subItemId]: Math.max((prev[subItemId] || 0) - 1, 0),
    }));
  };

  const calculateItemTotal = () => {
    if (!selectedItem) return 0;
    const basePrice = Number(selectedItem.price) * quantity;
    const subItemsPrice = Object.entries(selectedSubItems).reduce(
      (total, [id, qty]) => {
        const subItem = selectedItem.subMenuItems.find(
          (si: any) => si.id === id,
        );
        return total + (Number(subItem?.price) || 0) * qty;
      },
      0,
    );
    return basePrice + subItemsPrice;
  };

  if (isLoading || !data) {
    return (
      <Box
        sx={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          minHeight: "100vh",
        }}
      >
        <CircularProgress size={60} />
      </Box>
    );
  }

  const categories = data.categories || [];
  const featuredItems = categories
    .flatMap((cat: any) => cat.menuItems || [])
    .filter((item: any) => item.isFeatured);

  const filteredCategories = searchQuery
    ? categories
        .map((cat: any) => ({
          ...cat,
          menuItems: cat.menuItems?.filter(
            (item: any) =>
              item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
              item.description
                ?.toLowerCase()
                .includes(searchQuery.toLowerCase()),
          ),
        }))
        .filter((cat: any) => cat.menuItems && cat.menuItems.length > 0)
    : categories;

  return (
    <Box sx={{ pb: 10, bgcolor: "background.default", minHeight: "100vh" }}>
      {/* Fixed Header with Gradient */}
      <AppBar
        ref={headerRef}
        position="fixed"
        elevation={2}
        sx={{
          background: themeData?.primaryColor
            ? `linear-gradient(135deg, ${themeData.primaryColor} 0%, ${themeData.secondaryColor || themeData.primaryColor} 100%)`
            : `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.primary.dark} 100%)`,
        }}
      >
        <Container maxWidth="lg">
          <Toolbar sx={{ px: { xs: 0 }, py: 1 }}>
            <Stack
              direction="row"
              spacing={2}
              alignItems="center"
              sx={{ flex: 1 }}
            >
              {themeData?.logoUrl && (
                <Box
                  component="img"
                  src={
                    themeData.logoUrl.startsWith("/")
                      ? `http://localhost:4000${themeData.logoUrl}`
                      : themeData.logoUrl
                  }
                  alt={data.restaurant.name}
                  sx={{
                    height: 48,
                    width: "auto",
                    objectFit: "contain",
                    filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.2))",
                  }}
                />
              )}
              <Box>
                <Typography
                  variant="h5"
                  component="h1"
                  fontWeight="bold"
                  color="white"
                >
                  {data.restaurant.name}
                </Typography>
                <Typography
                  variant="caption"
                  sx={{ color: "rgba(255,255,255,0.9)" }}
                >
                  {qrData?.tableNumber && `Table ${qrData.tableNumber}`}
                </Typography>
              </Box>
            </Stack>
            <Stack
              direction="row"
              spacing={1}
            >
              <IconButton
                onClick={() => setShowSearch(!showSearch)}
                sx={{
                  color: "white",
                  bgcolor: showSearch ? "rgba(255,255,255,0.2)" : "transparent",
                  "&:hover": { bgcolor: "rgba(255,255,255,0.3)" },
                }}
              >
                <SearchIcon />
              </IconButton>
              <IconButton
                onClick={handleCallStaff}
                disabled={!actualTableId || callingStaff}
                sx={{
                  color: "white",
                  bgcolor: staffCalled ? "success.main" : "transparent",
                  "&:hover": {
                    bgcolor: staffCalled
                      ? "success.dark"
                      : "rgba(255,255,255,0.3)",
                  },
                  opacity: !actualTableId || callingStaff ? 0.5 : 1,
                }}
              >
                <NotificationImportantIcon />
              </IconButton>
              <IconButton
                component={Link}
                href={`/${locale}/r/${restaurantId}/t/${qrToken}/orders`}
                sx={{
                  color: "white",
                  "&:hover": { bgcolor: "rgba(255,255,255,0.3)" },
                }}
              >
                <ReceiptIcon />
              </IconButton>
            </Stack>
          </Toolbar>

          {/* Search Bar */}
          <Collapse in={showSearch}>
            <Box sx={{ pb: 2 }}>
              <TextField
                fullWidth
                placeholder="Search menu items..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                size="small"
                InputProps={{
                  startAdornment: (
                    <SearchIcon sx={{ mr: 1, color: "rgba(0,0,0,0.5)" }} />
                  ),
                }}
                sx={{
                  bgcolor: "white",
                  borderRadius: 2,
                  "& .MuiOutlinedInput-root": {
                    "& fieldset": { border: "none" },
                  },
                }}
              />
            </Box>
          </Collapse>
        </Container>
      </AppBar>

      <Box sx={{ height: headerHeight }} />

      {/* Featured Items */}
      {featuredItems.length > 0 && !searchQuery && (
        <Box
          sx={{
            bgcolor: "primary.light",
            py: 3,
            background: `linear-gradient(to bottom, ${theme.palette.primary.light}, ${theme.palette.background.default})`,
          }}
        >
          <Container maxWidth="lg">
            <Stack
              direction="row"
              alignItems="center"
              spacing={1}
              sx={{ mb: 2 }}
            >
              <StarIcon sx={{ color: "warning.main" }} />
              <Typography
                variant="h6"
                fontWeight="bold"
              >
                Featured Items
              </Typography>
            </Stack>
            <Box
              sx={{
                display: "flex",
                overflowX: "auto",
                gap: 2,
                pb: 1,
                "&::-webkit-scrollbar": { display: "none" },
                msOverflowStyle: "none",
                scrollbarWidth: "none",
              }}
            >
              {featuredItems.map((item: any) => (
                <Card
                  key={item.id}
                  onClick={() => handleSelectItem(item)}
                  sx={{
                    minWidth: 220,
                    maxWidth: 220,
                    cursor: "pointer",
                    transition: "all 0.3s",
                    "&:hover": {
                      boxShadow: 8,
                      transform: "translateY(-4px)",
                    },
                    borderRadius: 3,
                  }}
                >
                  <Box sx={{ position: "relative" }}>
                    {item.imageUrl ? (
                      <CardMedia
                        component="img"
                        height="140"
                        image={
                          item.imageUrl.startsWith("/")
                            ? `http://localhost:4000${item.imageUrl}`
                            : item.imageUrl
                        }
                        alt={item.name}
                        sx={{
                          borderTopLeftRadius: 12,
                          borderTopRightRadius: 12,
                        }}
                      />
                    ) : (
                      <Box
                        sx={{
                          height: 140,
                          background:
                            "linear-gradient(to bottom right, #f3f4f6, #e5e7eb)",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: 48,
                        }}
                      >
                        🍽️
                      </Box>
                    )}
                    <Chip
                      icon={<StarIcon />}
                      label="Featured"
                      size="small"
                      color="warning"
                      sx={{
                        position: "absolute",
                        top: 8,
                        left: 8,
                        fontWeight: "bold",
                      }}
                    />
                    {item.preparationSpeed && (
                      <Chip
                        label={getSpeedColor(item.preparationSpeed).label}
                        size="small"
                        sx={{
                          position: "absolute",
                          top: 8,
                          right: 8,
                          bgcolor: getSpeedColor(item.preparationSpeed).bg,
                          color: getSpeedColor(item.preparationSpeed).text,
                          fontWeight: "bold",
                        }}
                      />
                    )}
                  </Box>
                  <CardContent
                    sx={{
                      borderTopLeftRadius: 24,
                      borderTopRightRadius: 24,
                      mt: -3,
                      bgcolor: "background.paper",
                      position: "relative",
                      pt: 3,
                    }}
                  >
                    <Typography
                      variant="subtitle1"
                      fontWeight="bold"
                      noWrap
                    >
                      {item.name}
                    </Typography>
                    <Typography
                      variant="body2"
                      color="text.secondary"
                      noWrap
                      sx={{ mb: 1 }}
                    >
                      {item.description}
                    </Typography>
                    <Typography
                      variant="h6"
                      color="primary.main"
                      fontWeight="bold"
                    >
                      ${Number(item.price).toFixed(2)}
                    </Typography>
                  </CardContent>
                </Card>
              ))}
            </Box>
          </Container>
        </Box>
      )}

      {/* Category Navigation */}
      {!searchQuery && (
        <Box
          sx={{
            bgcolor: "background.paper",
            borderBottom: 1,
            borderColor: "divider",
            position: "sticky",
            top: headerHeight,
            zIndex: 10,
          }}
        >
          <Container maxWidth="lg">
            <Box
              sx={{
                display: "flex",
                overflowX: "auto",
                gap: 1,
                py: 2,
                "&::-webkit-scrollbar": { display: "none" },
                msOverflowStyle: "none",
                scrollbarWidth: "none",
              }}
            >
              {categories
                .filter((cat: any) => cat.menuItems && cat.menuItems.length > 0)
                .map((category: any) => (
                  <Chip
                    key={category.id}
                    label={category.name}
                    onClick={() => {
                      setSelectedCategory(
                        selectedCategory === category.id ? null : category.id,
                      );
                      window.scrollTo({
                        top: headerHeight + 160,
                        behavior: "smooth",
                      });
                    }}
                    variant={
                      selectedCategory === category.id ? "filled" : "outlined"
                    }
                    color={
                      selectedCategory === category.id ? "primary" : "default"
                    }
                    sx={{
                      px: 3,
                      py: 2.5,
                      fontWeight:
                        selectedCategory === category.id ? "bold" : "medium",
                      fontSize: "0.875rem",
                      borderRadius: 5,
                      transition: "all 0.3s",
                      flexShrink: 0,
                      whiteSpace: "nowrap",
                      "&:hover": {
                        transform: "translateY(-2px)",
                        boxShadow: 2,
                      },
                    }}
                  />
                ))}
            </Box>
          </Container>
        </Box>
      )}

      {/* Menu Items */}
      <Container
        maxWidth={false}
        sx={{
          py: { xs: 2, sm: 4 },
          px: { xs: 0.5, sm: 2 },
          maxWidth: { xs: "100%", sm: "lg" },
        }}
      >
        {filteredCategories
          .filter(
            (category: any) =>
              !selectedCategory || category.id === selectedCategory,
          )
          .filter(
            (category: any) =>
              category.menuItems && category.menuItems.length > 0,
          )
          .map((category: any) => (
            <Box
              key={category.id}
              sx={{ mb: { xs: 4, sm: 6 } }}
            >
              <Stack
                direction="row"
                alignItems="center"
                spacing={1}
                sx={{ mb: { xs: 2, sm: 3 } }}
              >
                <Typography
                  variant="h5"
                  fontWeight="bold"
                  sx={{ fontSize: { xs: "1.25rem", sm: "1.5rem" } }}
                >
                  {category.name}
                </Typography>
                <Chip
                  label={`${category.menuItems.length} items`}
                  size="small"
                  sx={{ bgcolor: "grey.100" }}
                />
              </Stack>

              {category.description && (
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ mb: 2 }}
                >
                  {category.description}
                </Typography>
              )}

              <Grid
                container
                spacing={{ xs: 0.75, sm: 1.5 }}
                sx={{ width: "100%" }}
              >
                {category.menuItems.map((item: any) => (
                  <Box
                    key={item.id}
                    sx={{
                      maxWidth: { xs: "49%", sm: "33.333%", md: "25%" },
                      flexBasis: { xs: "49%", sm: "33.333%", md: "25%" },
                      width: { xs: "49%", sm: "33.333%", md: "25%" },
                      p: { xs: 0.375, sm: 0.75 },
                    }}
                  >
                    <Card
                      onClick={() => handleSelectItem(item)}
                      sx={{
                        cursor: "pointer",
                        height: "100%",
                        borderRadius: { xs: 2, sm: 3 },
                        transition: "all 0.3s",
                        "&:hover": {
                          boxShadow: 10,
                          transform: "translateY(-4px)",
                        },
                        display: "flex",
                        flexDirection: "column",
                      }}
                    >
                      <Box sx={{ position: "relative" }}>
                        {item.imageUrl ? (
                          <CardMedia
                            component="img"
                            image={
                              item.imageUrl.startsWith("/")
                                ? `http://localhost:4000${item.imageUrl}`
                                : item.imageUrl
                            }
                            alt={item.name}
                            sx={{
                              objectFit: "cover",
                              height: { xs: 120, sm: 140 },
                              borderTopLeftRadius: 12,
                              borderTopRightRadius: 12,
                            }}
                          />
                        ) : (
                          <Box
                            sx={{
                              height: { xs: 120, sm: 140 },
                              background:
                                "linear-gradient(135deg, #f3f4f6 0%, #e5e7eb 100%)",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                            }}
                          >
                            <Typography
                              sx={{
                                fontSize: { xs: 36, sm: 48 },
                                opacity: 0.3,
                              }}
                            >
                              🍽️
                            </Typography>
                          </Box>
                        )}
                        {item.isFeatured && (
                          <Chip
                            icon={<StarIcon sx={{ fontSize: 14 }} />}
                            label="Featured"
                            size="small"
                            color="warning"
                            sx={{
                              position: "absolute",
                              top: 8,
                              left: 8,
                              fontWeight: "bold",
                              fontSize: "0.65rem",
                              height: 22,
                              boxShadow: 2,
                            }}
                          />
                        )}
                        {item.preparationSpeed && (
                          <Box
                            sx={{
                              position: "absolute",
                              top: 8,
                              right: 8,
                              bgcolor: getSpeedColor(item.preparationSpeed).bg,
                              color: getSpeedColor(item.preparationSpeed).text,
                              px: 1,
                              py: 0.5,
                              borderRadius: 1.5,
                              fontSize: "0.65rem",
                              fontWeight: "bold",
                              boxShadow: 2,
                              display: "flex",
                              alignItems: "center",
                              gap: 0.25,
                            }}
                          >
                            <Typography sx={{ fontSize: "0.85rem" }}>
                              {getSpeedColor(item.preparationSpeed).icon}
                            </Typography>
                            {getSpeedColor(item.preparationSpeed).label}
                          </Box>
                        )}
                      </Box>

                      <CardContent
                        sx={{
                          flexGrow: 1,
                          display: "flex",
                          flexDirection: "column",
                          p: { xs: 1, sm: 1.5 },
                          borderTopLeftRadius: { xs: 20, sm: 24 },
                          borderTopRightRadius: { xs: 20, sm: 24 },
                          mt: { xs: -3, sm: -3.5 },
                          bgcolor: "background.paper",
                          position: "relative",
                          pt: { xs: 3, sm: 3.5 },
                        }}
                      >
                        <Typography
                          variant="subtitle1"
                          fontWeight="bold"
                          sx={{
                            mb: 0.5,
                            fontSize: { xs: "0.85rem", sm: "0.95rem" },
                          }}
                        >
                          {item.name}
                        </Typography>

                        {item.description && (
                          <Typography
                            variant="body2"
                            color="text.secondary"
                            sx={{
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              display: "-webkit-box",
                              WebkitLineClamp: 2,
                              WebkitBoxOrient: "vertical",
                              fontSize: { xs: "0.7rem", sm: "0.8rem" },
                              mb: { xs: 0.5, sm: 1 },
                              lineHeight: 1.3,
                            }}
                          >
                            {item.description}
                          </Typography>
                        )}

                        <Box sx={{ mt: "auto" }}>
                          <Stack
                            direction="row"
                            justifyContent="space-between"
                            alignItems="center"
                          >
                            <Typography
                              variant="h6"
                              color="primary.main"
                              fontWeight="bold"
                              sx={{ fontSize: { xs: "0.95rem", sm: "1.1rem" } }}
                            >
                              ${Number(item.price).toFixed(2)}
                            </Typography>
                            <IconButton
                              color="primary"
                              size="small"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleSelectItem(item);
                              }}
                              sx={{
                                bgcolor: "primary.main",
                                color: "white",
                                "&:hover": { bgcolor: "primary.dark" },
                                width: { xs: 28, sm: 32 },
                                height: { xs: 28, sm: 32 },
                              }}
                            >
                              <AddIcon sx={{ fontSize: { xs: 16, sm: 18 } }} />
                            </IconButton>
                          </Stack>
                        </Box>
                      </CardContent>
                    </Card>
                  </Box>
                ))}
              </Grid>
            </Box>
          ))}

        {filteredCategories.length === 0 && (
          <Paper sx={{ p: 8, textAlign: "center" }}>
            <SearchIcon sx={{ fontSize: 64, color: "text.disabled", mb: 2 }} />
            <Typography
              variant="h6"
              color="text.secondary"
            >
              No items found matching "{searchQuery}"
            </Typography>
            <Button
              variant="outlined"
              onClick={() => setSearchQuery("")}
              sx={{ mt: 2 }}
            >
              Clear Search
            </Button>
          </Paper>
        )}
      </Container>

      {/* Floating Cart Button */}
      {getTotalItems() > 0 && (
        <Fab
          component={Link}
          href={`/${locale}/r/${restaurantId}/t/${qrToken}/cart`}
          color="primary"
          aria-label="cart"
          sx={{
            position: "fixed",
            bottom: 24,
            right: 24,
            width: 64,
            height: 64,
            boxShadow: 6,
          }}
        >
          <Badge
            badgeContent={getTotalItems()}
            color="error"
            max={99}
          >
            <ShoppingCartIcon sx={{ fontSize: 28 }} />
          </Badge>
        </Fab>
      )}

      {/* Item Detail Dialog */}
      <Dialog
        open={!!selectedItem}
        onClose={() => setSelectedItem(null)}
        maxWidth="sm"
        fullWidth
        PaperProps={{
          sx: { borderRadius: 3 },
        }}
      >
        {selectedItem && (
          <>
            <Box sx={{ position: "relative" }}>
              {selectedItem.imageUrl ? (
                <CardMedia
                  component="img"
                  height="300"
                  image={
                    selectedItem.imageUrl.startsWith("/")
                      ? `http://localhost:4000${selectedItem.imageUrl}`
                      : selectedItem.imageUrl
                  }
                  alt={selectedItem.name}
                  sx={{ objectFit: "cover" }}
                />
              ) : (
                <Box
                  sx={{
                    height: 300,
                    background:
                      "linear-gradient(135deg, #f3f4f6 0%, #e5e7eb 100%)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Typography sx={{ fontSize: 96, opacity: 0.3 }}>
                    🍽️
                  </Typography>
                </Box>
              )}
              <IconButton
                onClick={() => setSelectedItem(null)}
                sx={{
                  position: "absolute",
                  top: 16,
                  right: 16,
                  bgcolor: "white",
                  "&:hover": { bgcolor: "grey.100" },
                  boxShadow: 2,
                }}
              >
                <CloseIcon />
              </IconButton>
              {selectedItem.isFeatured && (
                <Chip
                  icon={<StarIcon />}
                  label="Featured"
                  color="warning"
                  sx={{
                    position: "absolute",
                    top: 16,
                    left: 16,
                    fontWeight: "bold",
                    boxShadow: 2,
                  }}
                />
              )}
            </Box>

            <DialogContent sx={{ 
              p: 3,
              borderTopLeftRadius: 28,
              borderTopRightRadius: 28,
              mt: -5,
              bgcolor: "background.paper",
              position: "relative",
              pt: 4,
            }}>
              <Stack spacing={3}>
                <Box>
                  <Typography
                    variant="h4"
                    fontWeight="bold"
                    gutterBottom
                  >
                    {selectedItem.name}
                  </Typography>
                  {selectedItem.description && (
                    <Typography
                      variant="body1"
                      color="text.secondary"
                    >
                      {selectedItem.description}
                    </Typography>
                  )}
                  {selectedItem.preparationSpeed && (
                    <Chip
                      label={`${getSpeedColor(selectedItem.preparationSpeed).icon} ${getSpeedColor(selectedItem.preparationSpeed).label}`}
                      size="small"
                      sx={{
                        mt: 2,
                        bgcolor: getSpeedColor(selectedItem.preparationSpeed)
                          .bg,
                        color: getSpeedColor(selectedItem.preparationSpeed)
                          .text,
                        fontWeight: "bold",
                      }}
                    />
                  )}
                </Box>

                <Divider />

                {/* Quantity Selector */}
                <Box>
                  <Typography
                    variant="subtitle2"
                    fontWeight="bold"
                    gutterBottom
                  >
                    Quantity
                  </Typography>
                  <Stack
                    direction="row"
                    spacing={2}
                    alignItems="center"
                  >
                    <IconButton
                      onClick={() => setQuantity(Math.max(1, quantity - 1))}
                      disabled={quantity <= 1}
                      sx={{
                        border: 1,
                        borderColor: "divider",
                        "&:hover": { borderColor: "primary.main" },
                      }}
                    >
                      <RemoveIcon />
                    </IconButton>
                    <Typography
                      variant="h5"
                      fontWeight="bold"
                      sx={{ minWidth: 40, textAlign: "center" }}
                    >
                      {quantity}
                    </Typography>
                    <IconButton
                      onClick={() => setQuantity(quantity + 1)}
                      sx={{
                        border: 1,
                        borderColor: "divider",
                        "&:hover": { borderColor: "primary.main" },
                      }}
                    >
                      <AddIcon />
                    </IconButton>
                  </Stack>
                </Box>

                {/* Sub Items */}
                {selectedItem.subMenuItems &&
                  selectedItem.subMenuItems.length > 0 && (
                    <Box>
                      <Typography
                        variant="subtitle2"
                        fontWeight="bold"
                        gutterBottom
                      >
                        Add-ons
                      </Typography>
                      <Stack spacing={1}>
                        {selectedItem.subMenuItems.map((subItem: any) => (
                          <Paper
                            key={subItem.id}
                            variant="outlined"
                            sx={{ p: 2 }}
                          >
                            <Stack
                              direction="row"
                              justifyContent="space-between"
                              alignItems="center"
                            >
                              <Box sx={{ flex: 1 }}>
                                <Typography
                                  variant="body1"
                                  fontWeight="medium"
                                >
                                  {subItem.name}
                                </Typography>
                                <Typography
                                  variant="body2"
                                  color="text.secondary"
                                >
                                  +${Number(subItem.price).toFixed(2)}
                                </Typography>
                              </Box>
                              {selectedSubItems[subItem.id] > 0 ? (
                                <Stack
                                  direction="row"
                                  spacing={1}
                                  alignItems="center"
                                >
                                  <IconButton
                                    size="small"
                                    onClick={() => decrementSubItem(subItem.id)}
                                    sx={{ border: 1, borderColor: "divider" }}
                                  >
                                    <RemoveIcon fontSize="small" />
                                  </IconButton>
                                  <Typography
                                    fontWeight="bold"
                                    sx={{ minWidth: 24, textAlign: "center" }}
                                  >
                                    {selectedSubItems[subItem.id]}
                                  </Typography>
                                  <IconButton
                                    size="small"
                                    onClick={() => incrementSubItem(subItem.id)}
                                    sx={{ border: 1, borderColor: "divider" }}
                                  >
                                    <AddIcon fontSize="small" />
                                  </IconButton>
                                </Stack>
                              ) : (
                                <Button
                                  variant="outlined"
                                  size="small"
                                  onClick={() => toggleSubItem(subItem.id)}
                                  startIcon={<AddIcon />}
                                >
                                  Add
                                </Button>
                              )}
                            </Stack>
                          </Paper>
                        ))}
                      </Stack>
                    </Box>
                  )}

                {/* Special Requests */}
                <Box>
                  <Typography
                    variant="subtitle2"
                    fontWeight="bold"
                    gutterBottom
                  >
                    Special Requests (Optional)
                  </Typography>
                  <TextField
                    fullWidth
                    multiline
                    rows={2}
                    placeholder="e.g., No onions, extra sauce..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    variant="outlined"
                  />
                </Box>

                {/* Allergies */}
                <Box>
                  <Typography
                    variant="subtitle2"
                    fontWeight="bold"
                    gutterBottom
                  >
                    Allergies or Dietary Restrictions
                  </Typography>
                  <TextField
                    fullWidth
                    placeholder="Let us know about any allergies..."
                    value={allergies}
                    onChange={(e) => setAllergies(e.target.value)}
                    variant="outlined"
                  />
                </Box>
              </Stack>
            </DialogContent>

            <DialogActions sx={{ p: 3, pt: 0 }}>
              <Stack
                direction="row"
                spacing={2}
                sx={{ width: "100%" }}
              >
                <Box sx={{ flex: 1 }}>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                  >
                    Total Price
                  </Typography>
                  <Typography
                    variant="h5"
                    fontWeight="bold"
                    color="primary.main"
                  >
                    ${calculateItemTotal().toFixed(2)}
                  </Typography>
                </Box>
                <Button
                  variant="contained"
                  size="large"
                  onClick={handleAddToCart}
                  startIcon={<ShoppingCartIcon />}
                  sx={{
                    px: 4,
                    borderRadius: 2,
                    fontWeight: "bold",
                    fontSize: "1rem",
                  }}
                >
                  Add to Cart
                </Button>
              </Stack>
            </DialogActions>
          </>
        )}
      </Dialog>

      {/* Staff Called Snackbar */}
      <Snackbar
        open={staffCalled}
        autoHideDuration={6000}
        onClose={() => setStaffCalled(false)}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert
          severity="success"
          variant="filled"
          sx={{ width: "100%" }}
        >
          Staff has been notified!
        </Alert>
      </Snackbar>
    </Box>
  );
}
