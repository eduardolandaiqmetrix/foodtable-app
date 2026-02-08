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
  Co2Outlined as EcoIcon,
  SpaOutlined as SpaIcon,
  LocalBar as LocalBarIcon,
  WaterDrop as WaterDropIcon,
  HealthAndSafety as HealthAndSafetyIcon,
  Whatshot as WhatshotIcon,
  Restaurant as RestaurantIcon,
  LunchDining as LunchDiningIcon,
  Grain as GrainIcon,
  Icecream as IcecreamIcon,
  NotificationImportant as NotificationImportantIcon,
} from "@mui/icons-material";

const ICON_COMPONENTS: { [key: string]: any } = {
  Eco: EcoIcon,
  EcoOutlined: EcoIcon,
  Spa: SpaIcon,
  SpaOutlined: SpaIcon,
  LocalBar: LocalBarIcon,
  WaterDrop: WaterDropIcon,
  HealthAndSafety: HealthAndSafetyIcon,
  Whatshot: WhatshotIcon,
  Restaurant: RestaurantIcon,
  LunchDining: LunchDiningIcon,
  Grain: GrainIcon,
  Icecream: IcecreamIcon,
};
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
        return { bg: theme.palette.success.main, text: "#fff" };
      case "MEDIUM":
        return { bg: theme.palette.info.main, text: "#fff" };
      default:
        return { bg: theme.palette.error.main, text: "#fff" };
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
  const headerRef = useRef<HTMLDivElement>(null);
  const [headerHeight, setHeaderHeight] = useState(0);
  const [callingStaff, setCallingStaff] = useState(false);
  const [staffCalled, setStaffCalled] = useState(false);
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

  const handleCallStaff = async () => {
    console.log("Call staff clicked, tableId:", actualTableId);
    
    if (!actualTableId) {
      console.error("No tableId available");
      alert("No table ID found. Please scan the QR code again.");
      return;
    }
    
    if (callingStaff) {
      console.log("Already calling staff, ignoring...");
      return;
    }
    
    setCallingStaff(true);
    try {
      console.log("Calling API:", `/order/table/${actualTableId}/call-staff`);
      await api.post(`/order/table/${actualTableId}/call-staff`);
      console.log("Staff called successfully");
      setStaffCalled(true);
      setTimeout(() => setStaffCalled(false), 3000);
    } catch (error) {
      console.error("Error calling staff:", error);
    } finally {
      setCallingStaff(false);
    }
  };

  // Measure header height for sticky positioning
  useEffect(() => {
    if (headerRef.current) {
      setHeaderHeight(headerRef.current.offsetHeight);
    }
  }, [data]);

  // Redirect to restaurant's default language if different from current locale
  useEffect(() => {
    if (themeData?.defaultLanguage && themeData.defaultLanguage !== locale) {
      router.replace(
        `/${themeData.defaultLanguage}/r/${restaurantId}/t/${qrToken}/menu`,
      );
    }
  }, [themeData, locale, router, restaurantId, qrToken]);

  const handleAddToCart = () => {
    if (selectedItem) {
      addItem({
        menuItemId: selectedItem.id,
        name: selectedItem.name,
        price: Number(selectedItem.price),
        quantity,
        imageUrl: selectedItem.imageUrl || undefined,
        notes: notes || undefined,
        allergies: allergies || undefined,
        subMenuItems: Object.entries(selectedSubItems)
          .filter(([_, qty]) => qty > 0)
          .map(([subMenuItemId, quantity]) => ({
            subMenuItemId,
            quantity,
          })),
      });
      setSelectedItem(null);
      setQuantity(1);
      setNotes("");
      setAllergies("");
      setSelectedSubItems({});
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

  // Get all featured items from all categories
  const featuredItems =
    data?.categories.flatMap((category: any) =>
      category.menuItems.filter((item: any) => item.isFeatured),
    ) || [];

  // Filter categories based on selected category
  const categoriesToDisplay = selectedCategory
    ? data?.categories.filter((cat: any) => cat.id === selectedCategory)
    : data?.categories;

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "grey.50", pb: 12 }}>
      {/* Header */}
      <AppBar
        ref={headerRef}
        position="sticky"
        sx={{ bgcolor: "primary.main", boxShadow: 1 }}
      >
        <Container maxWidth="lg">
          <Toolbar sx={{ justifyContent: "space-between", py: 2 }}>
            <Box flex={1}>
              <Stack
                direction="row"
                spacing={2}
                alignItems="center"
              >
                {themeData?.logoUrl && (
                  <Box
                    component="img"
                    src={
                      themeData.logoUrl.startsWith("/")
                        ? `http://localhost:4000${themeData.logoUrl}`
                        : themeData.logoUrl
                    }
                    alt={data?.restaurant.name}
                    sx={{ height: 40, width: "auto", objectFit: "contain" }}
                  />
                )}
                <Box>
                  <Typography
                    variant="h5"
                    component="h1"
                    fontWeight="bold"
                    color="white"
                  >
                    {data?.restaurant.name}
                  </Typography>
                  <Typography
                    variant="body2"
                    color="rgba(255, 255, 255, 0.9)"
                  >
                    Welcome to our menu
                  </Typography>
                </Box>
              </Stack>
            </Box>
            <Stack direction="row" spacing={1}>
              <IconButton
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  handleCallStaff();
                }}
                sx={{ 
                  color: "white",
                  bgcolor: staffCalled ? "success.main" : "transparent",
                  "&:hover": { bgcolor: staffCalled ? "success.dark" : "rgba(255,255,255,0.1)" },
                  opacity: (!actualTableId || callingStaff) ? 0.5 : 1,
                }}
              >
                <NotificationImportantIcon />
              </IconButton>
              <IconButton
                component={Link}
                href={`/${locale}/r/${restaurantId}/t/${qrToken}/orders`}
                sx={{ color: "white" }}
              >
                <ReceiptIcon />
              </IconButton>
            </Stack>
          </Toolbar>
        </Container>
      </AppBar>

      {/* Featured Items Carousel */}
      {featuredItems.length > 0 && (
        <Box sx={{ bgcolor: "primary.light", py: 2 }}>
          <Container maxWidth="lg">
            <Typography
              variant="h6"
              fontWeight="bold"
              gutterBottom
              sx={{ color: "primary.dark" }}
            >
              ✨ {t("featuredItems")}
            </Typography>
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
                  onClick={() => setSelectedItem(item)}
                  sx={{
                    minWidth: 208,
                    cursor: "pointer",
                    border: 2,
                    borderColor: "primary.light",
                    "&:hover": { boxShadow: 6 },
                  }}
                >
                  <Box sx={{ position: "relative" }}>
                    {item.imageUrl ? (
                      <Box>
                        <CardMedia
                          component="img"
                          height="112"
                          image={
                            item.imageUrl.startsWith("/")
                              ? `http://localhost:4000${item.imageUrl}`
                              : item.imageUrl
                          }
                          alt={item.name}
                          sx={{ borderRadius: "12px 12px 0 0" }}
                        />
                        {item.preparationSpeed && (
                          <Chip
                            icon={
                              item.preparationSpeed === "FAST" ? (
                                <SpeedIcon />
                              ) : item.preparationSpeed === "MEDIUM" ? (
                                <AccessTimeIcon />
                              ) : (
                                <HourglassEmptyIcon />
                              )
                            }
                            label={
                              item.preparationSpeed === "FAST"
                                ? "Fast"
                                : item.preparationSpeed === "MEDIUM"
                                  ? "Medium"
                                  : "Slow"
                            }
                            size="small"
                            color={
                              item.preparationSpeed === "FAST"
                                ? "success"
                                : item.preparationSpeed === "MEDIUM"
                                  ? "info"
                                  : "default"
                            }
                            sx={{ position: "absolute", top: 12, right: 12 }}
                          />
                        )}
                      </Box>
                    ) : (
                      <Box
                        sx={{
                          height: 112,
                          bgcolor: "grey.200",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: 48,
                        }}
                      >
                        🍽️
                      </Box>
                    )}
                  </Box>
                  <CardContent sx={{ p: 1.5 }}>
                    <Typography
                      variant="body2"
                      fontWeight="bold"
                      noWrap
                    >
                      {item.name}
                    </Typography>
                    {item.description && (
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        noWrap
                      >
                        {item.description}
                      </Typography>
                    )}
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                      mt={1}
                    >
                      <Typography
                        variant="h6"
                        color="primary.main"
                        fontWeight="bold"
                      >
                        ${Number(item.price).toFixed(2)}
                      </Typography>
                      <Fab
                        size="small"
                        color="primary"
                        sx={{ width: 32, height: 32, minHeight: 32 }}
                      >
                        <AddIcon fontSize="small" />
                      </Fab>
                    </Stack>
                  </CardContent>
                </Card>
              ))}
            </Box>
          </Container>
        </Box>
      )}

      {/* Category Navigation */}
      <Box
        sx={{
          bgcolor: "background.paper",
          position: "sticky",
          top: `${headerHeight}px`,
          zIndex: 10,
          borderBottom: 1,
          borderColor: "divider",
        }}
      >
        <Container maxWidth="lg">
          <Box
            sx={{
              display: "flex",
              gap: 2,
              py: 2,
              overflowX: "auto",
              "&::-webkit-scrollbar": { display: "none" },
              msOverflowStyle: "none",
              scrollbarWidth: "none",
            }}
          >
            <Chip
              label={t("all") || "All"}
              onClick={() => {
                setSelectedCategory(null);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              color={selectedCategory === null ? "warning" : "default"}
              sx={{
                px: 2,
                fontWeight: "semibold",
                height: "auto",
                "& .MuiChip-label": {
                  whiteSpace: "normal",
                  overflow: "visible",
                  textOverflow: "clip",
                },
                ...(selectedCategory === null && { boxShadow: 2 }),
              }}
            />
            {data?.categories
              .filter(
                (category: any) =>
                  category.menuItems && category.menuItems.length > 0,
              )
              .map((category: any) => (
                <Chip
                  key={category.id}
                  label={category.name}
                  onClick={() => {
                    setSelectedCategory(category.id);
                    window.scrollTo({
                      top: headerHeight + 60,
                      behavior: "smooth",
                    });
                  }}
                  color={
                    selectedCategory === category.id ? "warning" : "default"
                  }
                  sx={{
                    px: 2,
                    fontWeight: "semibold",
                    height: "auto",
                    "& .MuiChip-label": {
                      whiteSpace: "normal",
                      overflow: "visible",
                      textOverflow: "clip",
                    },
                    ...(selectedCategory === category.id && { boxShadow: 2 }),
                  }}
                />
              ))}
          </Box>
        </Container>
      </Box>

      {/* Menu Items Grid */}
      <Container
        maxWidth="lg"
        sx={{ py: 3 }}
      >
        {categoriesToDisplay
          .filter(
            (category: any) =>
              category.menuItems && category.menuItems.length > 0,
          )
          .map((category: any) => (
            <Box
              key={category.id}
              sx={{ mb: 5 }}
            >
              <Box sx={{ mb: 3 }}>
                <Typography
                  variant="h5"
                  fontWeight="bold"
                  gutterBottom
                >
                  {category.name}
                </Typography>
                {category.description && (
                  <Typography
                    variant="body2"
                    color="text.secondary"
                  >
                    {category.description}
                  </Typography>
                )}
              </Box>

              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: {
                    xs: "repeat(2, 1fr)",
                    sm: "repeat(2, 1fr)",
                    lg: "repeat(3, 1fr)",
                  },
                  gap: 1.5,
                }}
              >
                {category.menuItems.map((item: any) => (
                  <Card
                    key={item.id}
                    onClick={() => setSelectedItem(item)}
                    sx={{
                      cursor: "pointer",
                      borderRadius: 3,
                      overflow: "hidden",
                      transition: "all 0.3s",
                      "&:hover": { boxShadow: 8 },
                      display: "flex",
                      flexDirection: "column",
                      height: "100%",
                    }}
                  >
                    <Box sx={{ position: "relative" }}>
                      {item.imageUrl ? (
                        <Box
                          sx={{
                            position: "relative",
                            height: 144,
                            overflow: "hidden",
                          }}
                        >
                          <Box
                            component="img"
                            src={
                              item.imageUrl.startsWith("/")
                                ? `http://localhost:4000${item.imageUrl}`
                                : item.imageUrl
                            }
                            alt={item.name}
                            sx={{
                              width: "100%",
                              height: "100%",
                              objectFit: "cover",
                              transition: "transform 0.3s",
                              "&:hover": { transform: "scale(1.1)" },
                            }}
                          />
                          {item.isFeatured && (
                            <Box
                              sx={{
                                position: "absolute",
                                top: 12,
                                left: 12,
                                bgcolor: "warning.main",
                                color: "warning.contrastText",
                                px: 1.5,
                                py: 0.75,
                                borderRadius: 4,
                                fontSize: "0.75rem",
                                fontWeight: "bold",
                                boxShadow: 2,
                              }}
                            >
                              ⭐ Featured
                            </Box>
                          )}
                          {item.preparationSpeed && (
                            <Box
                              sx={{
                                position: "absolute",
                                top: 12,
                                right: 12,
                                bgcolor: getSpeedColor(item.preparationSpeed)
                                  .bg,
                                color: getSpeedColor(item.preparationSpeed)
                                  .text,
                                px: 1.5,
                                py: 0.75,
                                borderRadius: 4,
                                fontSize: "0.75rem",
                                fontWeight: 600,
                                boxShadow: 2,
                              }}
                            >
                              {item.preparationSpeed === "FAST"
                                ? "⚡"
                                : item.preparationSpeed === "MEDIUM"
                                  ? "⏱️"
                                  : "🕐"}
                            </Box>
                          )}
                        </Box>
                      ) : (
                        <Box
                          sx={{
                            height: 144,
                            background:
                              "linear-gradient(to bottom right, #f3f4f6, #e5e7eb)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <Typography sx={{ fontSize: 48, opacity: 0.3 }}>
                            🍽️
                          </Typography>
                        </Box>
                      )}
                    </Box>
                    <CardContent
                      sx={{
                        p: 1.5,
                        display: "flex",
                        flexDirection: "column",
                        height: "100%",
                      }}
                    >
                      <Box sx={{ flexGrow: 1 }}>
                        <Typography
                          variant="body2"
                          fontWeight="bold"
                          sx={{
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                            mb: 0.25,
                          }}
                        >
                          {item.name}
                        </Typography>
                        {item.description && (
                          <Typography
                            variant="caption"
                            color="text.secondary"
                            sx={{
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                              display: "block",
                              mb: 1,
                            }}
                          >
                            {item.description}
                          </Typography>
                        )}

                        {/* Type tags */}
                        {item.types && item.types.length > 0 && (
                          <Box
                            sx={{
                              mb: 1,
                              display: "flex",
                              flexWrap: "wrap",
                              gap: 0.5,
                            }}
                          >
                            {item.types.map((typeAssignment: any) => {
                              const IconComponent =
                                typeAssignment.type.icon &&
                                ICON_COMPONENTS[typeAssignment.type.icon];
                              return (
                                <Chip
                                  key={typeAssignment.id}
                                  icon={
                                    IconComponent ? (
                                      <IconComponent
                                        sx={{ fontSize: "0.875rem" }}
                                      />
                                    ) : undefined
                                  }
                                  label={typeAssignment.type.label}
                                  size="small"
                                  sx={{
                                    height: "20px",
                                    fontSize: "0.65rem",
                                    bgcolor:
                                      typeAssignment.type.color || "#3b82f6",
                                    color: "white",
                                    fontWeight: "bold",
                                    "& .MuiChip-icon": {
                                      color: "white",
                                      fontSize: "0.875rem",
                                    },
                                  }}
                                />
                              );
                            })}
                          </Box>
                        )}

                        {/* Add-ons preview */}
                        {item.subMenuItems && item.subMenuItems.length > 0 && (
                          <Box
                            sx={{
                              mb: 1,
                              display: "flex",
                              flexWrap: "wrap",
                              gap: 0.5,
                            }}
                          >
                            {item.subMenuItems.slice(0, 2).map((si: any) => (
                              <Box
                                key={si.id}
                                component="span"
                                sx={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: 0.5,
                                  px: 1,
                                  py: 0.5,
                                  bgcolor: "grey.100",
                                  color: "grey.700",
                                  borderRadius: 1,
                                  fontSize: "0.625rem",
                                }}
                              >
                                <span>+</span>
                                {si.subMenuItem.name}
                              </Box>
                            ))}
                            {item.subMenuItems.length > 2 && (
                              <Box
                                component="span"
                                sx={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  px: 1,
                                  py: 0.5,
                                  bgcolor: "grey.100",
                                  color: "grey.600",
                                  borderRadius: 1,
                                  fontSize: "0.625rem",
                                }}
                              >
                                +{item.subMenuItems.length - 2}
                              </Box>
                            )}
                          </Box>
                        )}
                      </Box>

                      <Stack
                        direction="row"
                        justifyContent="space-between"
                        alignItems="center"
                        sx={{ mt: "auto" }}
                      >
                        <Typography
                          variant="h6"
                          color="warning.main"
                          fontWeight="bold"
                        >
                          ${Number(item.price).toFixed(2)}
                        </Typography>
                        <IconButton
                          sx={{
                            bgcolor: "warning.main",
                            color: "white",
                            "&:hover": { bgcolor: "warning.dark" },
                            boxShadow: 2,
                          }}
                          size="small"
                        >
                          <AddIcon sx={{ fontSize: 16 }} />
                        </IconButton>
                      </Stack>
                    </CardContent>
                  </Card>
                ))}
              </Box>
            </Box>
          ))}
      </Container>

      {/* Floating Cart Button */}
      {getTotalItems() > 0 && (
        <Box
          sx={{
            position: "fixed",
            bottom: 24,
            left: "50%",
            transform: "translateX(-50%)",
            zIndex: 1300,
          }}
        >
          <Button
            component={Link}
            href={`/${locale}/r/${restaurantId}/t/${qrToken}/cart`}
            variant="contained"
            color="warning"
            sx={{
              px: 4,
              py: 2,
              borderRadius: 50,
              fontWeight: "semibold",
              fontSize: "1rem",
              boxShadow: 8,
              textTransform: "none",
              minWidth: "auto",
            }}
          >
            <Stack
              direction="row"
              spacing={2}
              alignItems="center"
            >
              <Badge
                badgeContent={getTotalItems()}
                color="error"
                sx={{
                  "& .MuiBadge-badge": {
                    bgcolor: "white",
                    color: "warning.main",
                    fontWeight: "bold",
                  },
                }}
              >
                <ShoppingCartIcon />
              </Badge>
              <Typography variant="body1" fontWeight="semibold">
                {t("viewCart")}
              </Typography>
            </Stack>
          </Button>
        </Box>
      )}

      {/* Item Detail Modal */}
      <Dialog
        open={!!selectedItem}
        onClose={() => setSelectedItem(null)}
        maxWidth="md"
        fullWidth
        PaperProps={{
          sx: {
            bgcolor: "grey.50",
            borderRadius: { xs: "24px 24px 0 0", sm: 3 },
            maxHeight: "92vh",
            m: { xs: 0, sm: 2 },
            position: { xs: "fixed", sm: "relative" },
            bottom: { xs: 0, sm: "auto" },
          },
        }}
      >
        {selectedItem && (
          <Box>
            {/* Modal Header with Image */}
            <Box sx={{ position: "relative" }}>
              {selectedItem.imageUrl ? (
                <Box
                  sx={{ position: "relative", height: { xs: 256, sm: 320 } }}
                >
                  <Box
                    component="img"
                    src={
                      selectedItem.imageUrl.startsWith("/")
                        ? `http://localhost:4000${selectedItem.imageUrl}`
                        : selectedItem.imageUrl
                    }
                    alt={selectedItem.name}
                    sx={{ width: "100%", height: "100%", objectFit: "cover" }}
                  />
                  <IconButton
                    onClick={() => setSelectedItem(null)}
                    sx={{
                      position: "absolute",
                      top: 16,
                      right: 16,
                      bgcolor: "rgba(255, 255, 255, 0.9)",
                      "&:hover": { bgcolor: "white" },
                      boxShadow: 3,
                    }}
                  >
                    <CloseIcon />
                  </IconButton>
                </Box>
              ) : (
                <Box
                  sx={{
                    position: "relative",
                    height: 256,
                    background:
                      "linear-gradient(to bottom right, #e5e7eb, #d1d5db)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Typography sx={{ fontSize: 96, opacity: 0.3 }}>
                    🍽️
                  </Typography>
                  <IconButton
                    onClick={() => setSelectedItem(null)}
                    sx={{
                      position: "absolute",
                      top: 16,
                      right: 16,
                      bgcolor: "white",
                      boxShadow: 3,
                    }}
                  >
                    <CloseIcon />
                  </IconButton>
                </Box>
              )}
            </Box>

            <DialogContent sx={{ p: { xs: 3, sm: 4 } }}>
              <Box sx={{ mb: 3 }}>
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="flex-start"
                  mb={1}
                >
                  <Typography
                    variant="h4"
                    fontWeight="bold"
                  >
                    {selectedItem.name}
                  </Typography>
                  {selectedItem.preparationSpeed && (
                    <Chip
                      label={
                        selectedItem.preparationSpeed === "FAST"
                          ? "⚡ Fast"
                          : selectedItem.preparationSpeed === "MEDIUM"
                            ? "⏱️ Medium"
                            : "🕐 Slow"
                      }
                      sx={{
                        bgcolor: getSpeedColor(selectedItem.preparationSpeed)
                          .bg,
                        color: getSpeedColor(selectedItem.preparationSpeed)
                          .text,
                        fontWeight: 600,
                        fontSize: "0.75rem",
                      }}
                      size="small"
                    />
                  )}
                </Stack>
                <Typography
                  variant="body1"
                  color="text.secondary"
                  mb={2}
                >
                  {selectedItem.description}
                </Typography>
                <Typography
                  variant="h4"
                  color="warning.main"
                  fontWeight="bold"
                >
                  ${Number(selectedItem.price).toFixed(2)}
                </Typography>
              </Box>

              <Stack spacing={2.5}>
                {/* Quantity Selector */}
                <Box>
                  <Typography
                    variant="body2"
                    fontWeight="semibold"
                    mb={1}
                  >
                    {t("quantity")}
                  </Typography>
                  <Stack
                    direction="row"
                    justifyContent="center"
                    spacing={2}
                    alignItems="center"
                  >
                    <IconButton
                      onClick={() => setQuantity(Math.max(1, quantity - 1))}
                      sx={{
                        bgcolor: "grey.200",
                        "&:hover": { bgcolor: "grey.300" },
                      }}
                    >
                      <RemoveIcon />
                    </IconButton>
                    <TextField
                      type="number"
                      inputProps={{
                        min: 1,
                        max: selectedItem.stockQuantity || 99,
                      }}
                      value={quantity}
                      onChange={(e) =>
                        setQuantity(parseInt(e.target.value) || 1)
                      }
                      sx={{
                        width: 80,
                        "& input": {
                          textAlign: "center",
                          fontSize: "1.25rem",
                          fontWeight: "bold",
                          py: 1,
                        },
                      }}
                    />
                    <IconButton
                      onClick={() =>
                        setQuantity(
                          Math.min(
                            selectedItem.stockQuantity || 99,
                            quantity + 1,
                          ),
                        )
                      }
                      sx={{
                        bgcolor: "grey.200",
                        "&:hover": { bgcolor: "grey.300" },
                      }}
                    >
                      <AddIcon />
                    </IconButton>
                  </Stack>
                </Box>

                {/* Add-ons Section */}
                {selectedItem.subMenuItems &&
                  selectedItem.subMenuItems.length > 0 && (
                    <Box>
                      <Box
                        sx={{
                          borderTop: 1,
                          borderColor: "divider",
                          pt: 2.5,
                          mb: 1.5,
                        }}
                      >
                        <Typography
                          variant="body2"
                          fontWeight="semibold"
                        >
                          🌟 Add-ons
                        </Typography>
                      </Box>
                      <Stack spacing={1}>
                        {selectedItem.subMenuItems.map((si: any) => (
                          <Box
                            key={si.id}
                            component="label"
                            sx={{
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "space-between",
                              p: 2,
                              border: 2,
                              borderColor: selectedSubItems[si.subMenuItemId]
                                ? "warning.main"
                                : "grey.200",
                              bgcolor: selectedSubItems[si.subMenuItemId]
                                ? "warning.light"
                                : "transparent",
                              borderRadius: 3,
                              cursor: si.subMenuItem.isAvailable
                                ? "pointer"
                                : "not-allowed",
                              opacity: si.subMenuItem.isAvailable ? 1 : 0.5,
                              transition: "all 0.2s",
                              "&:hover": si.subMenuItem.isAvailable
                                ? { borderColor: "grey.300" }
                                : {},
                            }}
                          >
                            <Stack
                              direction="row"
                              spacing={1.5}
                              alignItems="center"
                              flex={1}
                            >
                              <Checkbox
                                checked={!!selectedSubItems[si.subMenuItemId]}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setSelectedSubItems({
                                      ...selectedSubItems,
                                      [si.subMenuItemId]: 1,
                                    });
                                  } else {
                                    const newItems = { ...selectedSubItems };
                                    delete newItems[si.subMenuItemId];
                                    setSelectedSubItems(newItems);
                                  }
                                }}
                                disabled={!si.subMenuItem.isAvailable}
                                sx={{
                                  color: "warning.main",
                                  "&.Mui-checked": { color: "warning.main" },
                                }}
                              />
                              <Box>
                                <Typography
                                  variant="body2"
                                  fontWeight="medium"
                                >
                                  {si.subMenuItem.name}
                                </Typography>
                                {!si.subMenuItem.isAvailable && (
                                  <Typography
                                    variant="caption"
                                    color="error"
                                    fontWeight="semibold"
                                  >
                                    Currently unavailable
                                  </Typography>
                                )}
                              </Box>
                            </Stack>
                            <Typography
                              variant="body1"
                              fontWeight="bold"
                              color="warning.main"
                            >
                              +${Number(si.subMenuItem.price).toFixed(2)}
                            </Typography>
                          </Box>
                        ))}
                      </Stack>
                    </Box>
                  )}

                {/* Special Requests */}
                <Box>
                  <Box
                    sx={{
                      borderTop: 1,
                      borderColor: "divider",
                      pt: 2.5,
                      mb: 1,
                    }}
                  >
                    <Typography
                      variant="body2"
                      fontWeight="semibold"
                    >
                      💬 {t("specialRequests")}
                    </Typography>
                  </Box>
                  <TextField
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="e.g., Extra cheese, no onions..."
                    multiline
                    rows={3}
                    fullWidth
                    sx={{
                      "& .MuiOutlinedInput-root": {
                        borderRadius: 3,
                      },
                    }}
                  />
                </Box>

                {/* Allergies */}
                <Box>
                  <Typography
                    variant="body2"
                    fontWeight="semibold"
                    mb={1}
                  >
                    🚨 {t("allergies")}
                  </Typography>
                  <TextField
                    value={allergies}
                    onChange={(e) => setAllergies(e.target.value)}
                    placeholder="e.g., Nuts, dairy, gluten..."
                    fullWidth
                    sx={{
                      "& .MuiOutlinedInput-root": {
                        borderRadius: 3,
                      },
                    }}
                  />
                </Box>
              </Stack>

              {/* Action Buttons */}
              <Stack
                direction="row"
                spacing={1.5}
                mt={4}
              >
                <Button
                  onClick={() => setSelectedItem(null)}
                  variant="outlined"
                  sx={{
                    flex: 1,
                    py: 2,
                    borderRadius: 3,
                    fontWeight: "semibold",
                    fontSize: "1.125rem",
                    borderWidth: 2,
                    "&:hover": { borderWidth: 2 },
                  }}
                >
                  {t("cancel")}
                </Button>
                <Button
                  onClick={handleAddToCart}
                  variant="contained"
                  sx={{
                    flex: 2,
                    py: 2,
                    bgcolor: "warning.main",
                    "&:hover": { bgcolor: "warning.dark" },
                    borderRadius: 3,
                    fontWeight: "bold",
                    fontSize: "1.125rem",
                    boxShadow: 3,
                  }}
                >
                  {t("addToCart")}
                </Button>
              </Stack>
            </DialogContent>
          </Box>
        )}
      </Dialog>

      {/* Call Staff Success Notification */}
      <Snackbar
        open={staffCalled}
        autoHideDuration={3000}
        onClose={() => setStaffCalled(false)}
        anchorOrigin={{ vertical: "top", horizontal: "center" }}
      >
        <Alert severity="success" sx={{ width: "100%" }}>
          Staff has been notified! They will be with you shortly.
        </Alert>
      </Snackbar>
    </Box>
  );
}
