"use client";

import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { useCartStore } from "@/store/cartStore";
import { useSessionStore } from "@/store/sessionStore";
import api from "@/lib/api";
import Link from "next/link";
import { useState } from "react";
import { useTranslations } from "next-intl";
import LanguagePicker from "@/components/LanguagePicker";
import {
  Box,
  Container,
  Typography,
  Button,
  Card,
  CardContent,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Chip,
  Stack,
  CircularProgress,
  AppBar,
  Toolbar,
} from "@mui/material";
import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";
import FlashOnIcon from "@mui/icons-material/FlashOn";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import ScheduleIcon from "@mui/icons-material/Schedule";

export default function MenuPage() {
  const t = useTranslations("menu");
  const params = useParams();
  const locale = params.locale as string;
  const restaurantId = params.restaurantId as string;
  const addItem = useCartStore((state) => state.addItem);
  const items = useCartStore((state) => state.items);
  const getTotalItems = useCartStore((state) => state.getTotalItems);
  const tableId = useSessionStore((state) => state.tableId);

  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState("");
  const [allergies, setAllergies] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["menu", restaurantId],
    queryFn: async () => {
      const response = await api.get(`/menu/${restaurantId}`);
      return response.data;
    },
  });

  const handleAddToCart = () => {
    if (selectedItem) {
      addItem({
        menuItemId: selectedItem.id,
        name: selectedItem.name,
        price: Number(selectedItem.price),
        quantity,
        notes: notes || undefined,
        allergies: allergies || undefined,
      });
      setSelectedItem(null);
      setQuantity(1);
      setNotes("");
      setAllergies("");
    }
  };

  if (isLoading) {
    return (
      <Box
        display="flex"
        justifyContent="center"
        alignItems="center"
        minHeight="100vh"
      >
        <CircularProgress size={60} />
      </Box>
    );
  }

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "grey.50", pb: 12 }}>
      {/* Header */}
      <AppBar
        position="sticky"
        sx={{ bgcolor: "white", boxShadow: 1 }}
      >
        <Container maxWidth="md">
          <Toolbar
            disableGutters
            sx={{ py: { xs: 1, sm: 1.5 } }}
          >
            <Stack
              direction="row"
              alignItems="center"
              justifyContent="space-between"
              spacing={2}
              sx={{ width: "100%" }}
            >
              <Box
                flex={1}
                minWidth={0}
              >
                <Typography
                  variant="h5"
                  component="h1"
                  fontWeight="bold"
                  color="text.primary"
                  sx={{ fontSize: { xs: "1.25rem", sm: "1.5rem" } }}
                >
                  {data?.restaurant.name}
                </Typography>
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ fontSize: { xs: "0.75rem", sm: "0.875rem" } }}
                >
                  {t("browseMenu")}
                </Typography>
              </Box>
              <LanguagePicker />
            </Stack>
          </Toolbar>
        </Container>
      </AppBar>

      {/* Menu Categories */}
      <Container
        maxWidth="md"
        sx={{ py: { xs: 2, sm: 3 } }}
      >
        {data?.categories.map((category: any) => (
          <Box
            key={category.id}
            mb={{ xs: 3, sm: 4 }}
          >
            <Typography
              variant="h6"
              component="h2"
              fontWeight="bold"
              mb={1}
              sx={{ fontSize: { xs: "1.125rem", sm: "1.25rem" } }}
            >
              {category.name}
            </Typography>
            {category.description && (
              <Typography
                variant="body2"
                color="text.secondary"
                mb={2}
                sx={{ fontSize: { xs: "0.75rem", sm: "0.875rem" } }}
              >
                {category.description}
              </Typography>
            )}

            <Stack spacing={{ xs: 1.5, sm: 2 }}>
              {category.menuItems.map((item: any) => (
                <Card
                  key={item.id}
                  onClick={() => setSelectedItem(item)}
                  sx={{
                    cursor: "pointer",
                    transition: "all 0.2s",
                    "&:hover": { boxShadow: 3 },
                    "&:active": { transform: "scale(0.98)" },
                  }}
                >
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
                        <Stack
                          direction="row"
                          alignItems="center"
                          spacing={1}
                          flexWrap="wrap"
                          mb={0.5}
                        >
                          <Typography
                            variant="subtitle1"
                            fontWeight={600}
                            sx={{ fontSize: { xs: "0.875rem", sm: "1rem" } }}
                          >
                            {item.name}
                          </Typography>
                          {item.preparationSpeed && (
                            <Chip
                              size="small"
                              icon={
                                item.preparationSpeed === "FAST" ? (
                                  <FlashOnIcon />
                                ) : item.preparationSpeed === "MEDIUM" ? (
                                  <AccessTimeIcon />
                                ) : (
                                  <ScheduleIcon />
                                )
                              }
                              label={
                                item.preparationSpeed === "FAST"
                                  ? t("preparationSpeed.fast")
                                  : item.preparationSpeed === "MEDIUM"
                                    ? t("preparationSpeed.medium")
                                    : t("preparationSpeed.slow")
                              }
                              color={
                                item.preparationSpeed === "FAST"
                                  ? "success"
                                  : item.preparationSpeed === "MEDIUM"
                                    ? "info"
                                    : "default"
                              }
                              sx={{ fontSize: "0.75rem" }}
                            />
                          )}
                        </Stack>
                        {item.description && (
                          <Typography
                            variant="body2"
                            color="text.secondary"
                            sx={{
                              fontSize: { xs: "0.75rem", sm: "0.875rem" },
                              display: "-webkit-box",
                              WebkitLineClamp: 2,
                              WebkitBoxOrient: "vertical",
                              overflow: "hidden",
                              mt: 0.5,
                            }}
                          >
                            {item.description}
                          </Typography>
                        )}
                        {item.stockQuantity !== null && (
                          <Typography
                            variant="caption"
                            color="text.secondary"
                            sx={{ mt: 0.5, display: "block" }}
                          >
                            Stock: {item.stockQuantity}
                          </Typography>
                        )}
                      </Box>
                      <Typography
                        variant="subtitle1"
                        fontWeight="bold"
                        color="primary"
                        sx={{
                          fontSize: { xs: "0.875rem", sm: "1rem" },
                          flexShrink: 0,
                        }}
                      >
                        ${Number(item.price).toFixed(2)}
                      </Typography>
                    </Stack>
                  </CardContent>
                </Card>
              ))}
            </Stack>
          </Box>
        ))}
      </Container>

      {/* Cart Button */}
      {getTotalItems() > 0 && (
        <Box
          sx={{
            position: "fixed",
            bottom: 0,
            left: 0,
            right: 0,
            bgcolor: "white",
            borderTop: 1,
            borderColor: "divider",
            boxShadow: 3,
            p: { xs: 1.5, sm: 2 },
            pb: "max(12px, env(safe-area-inset-bottom))",
            zIndex: 50,
          }}
        >
          <Container maxWidth="md">
            <Button
              component={Link}
              href={`/${locale}/r/${restaurantId}/cart`}
              variant="contained"
              fullWidth
              size="large"
              startIcon={<ShoppingCartIcon />}
              sx={{
                py: { xs: 1.5, sm: 1.75 },
                fontSize: { xs: "0.875rem", sm: "1rem" },
              }}
            >
              View Cart ({getTotalItems()} items)
            </Button>
          </Container>
        </Box>
      )}

      {/* Add Item Modal */}
      <Dialog
        open={!!selectedItem}
        onClose={() => setSelectedItem(null)}
        maxWidth="sm"
        fullWidth
        sx={{
          "& .MuiDialog-paper": {
            m: { xs: 0, sm: 2 },
            borderRadius: { xs: "16px 16px 0 0", sm: "8px" },
            maxHeight: { xs: "90vh", sm: "calc(100% - 64px)" },
            position: { xs: "fixed", sm: "relative" },
            bottom: { xs: 0, sm: "auto" },
          },
        }}
      >
        {selectedItem && (
          <>
            <DialogTitle sx={{ pb: 1 }}>
              <Typography
                variant="h6"
                fontWeight="bold"
              >
                {selectedItem.name}
              </Typography>
              <Typography
                variant="body2"
                color="text.secondary"
                mt={0.5}
              >
                {selectedItem.description}
              </Typography>
              <Typography
                variant="h5"
                fontWeight="bold"
                color="primary"
                mt={1}
              >
                ${Number(selectedItem.price).toFixed(2)}
              </Typography>
            </DialogTitle>
            <DialogContent>
              <Stack
                spacing={{ xs: 2, sm: 3 }}
                mt={1}
              >
                <TextField
                  type="number"
                  label={t("quantity")}
                  inputProps={{
                    min: 1,
                    max: selectedItem.stockQuantity || 99,
                  }}
                  value={quantity}
                  onChange={(e) => setQuantity(parseInt(e.target.value))}
                  fullWidth
                />

                <TextField
                  label={t("specialRequests")}
                  placeholder="Extra cheese, no onions..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  multiline
                  rows={2}
                  fullWidth
                />

                <TextField
                  label={t("allergies")}
                  placeholder="Nuts, dairy, gluten..."
                  value={allergies}
                  onChange={(e) => setAllergies(e.target.value)}
                  fullWidth
                />
              </Stack>
            </DialogContent>
            <DialogActions sx={{ p: { xs: 2, sm: 3 }, gap: 1 }}>
              <Button
                onClick={() => setSelectedItem(null)}
                variant="outlined"
                fullWidth
                size="large"
              >
                {t("cancel")}
              </Button>
              <Button
                onClick={handleAddToCart}
                variant="contained"
                fullWidth
                size="large"
              >
                {t("addToCart")}
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </Box>
  );
}
