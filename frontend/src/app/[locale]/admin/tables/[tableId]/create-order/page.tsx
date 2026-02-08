"use client";

import { useParams, useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import { useState } from "react";
import Link from "next/link";
import { useAuthStore } from "@/store/authStore";
import {
  Box,
  Container,
  Typography,
  Button,
  Card,
  CardContent,
  TextField,
  Stack,
  Divider,
  Checkbox,
  FormControlLabel,
  CircularProgress,
  IconButton,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import DeleteIcon from "@mui/icons-material/Delete";

export default function CreateOrderPage() {
  const params = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const tableId = params.tableId as string;
  const user = useAuthStore((state) => state.user);

  const [selectedItems, setSelectedItems] = useState<
    Array<{
      menuItemId: string;
      quantity: number;
      notes?: string;
      allergies?: string;
      subMenuItems?: Array<{ subMenuItemId: string; quantity: number }>;
    }>
  >([]);
  const [selectedMenuItem, setSelectedMenuItem] = useState<any>(null);
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState("");
  const [allergies, setAllergies] = useState("");
  const [selectedSubItems, setSelectedSubItems] = useState<{
    [key: string]: number;
  }>({});
  const [customerName, setCustomerName] = useState("");

  // Fetch table info
  const { data: table } = useQuery({
    queryKey: ["table", tableId],
    queryFn: async () => {
      const response = await api.get(`/admin/tables`);
      const tables = response.data;
      return tables.find((t: any) => t.id === tableId);
    },
  });

  // Fetch menu items
  const { data: menuData } = useQuery({
    queryKey: ["menu"],
    queryFn: async () => {
      if (!table) return null;
      const response = await api.get(`/menu/${table.restaurantId}`);
      return response.data;
    },
    enabled: !!table,
  });

  // Fetch sub-menu items
  const { data: allSubMenuItems } = useQuery({
    queryKey: ["sub-menu-items"],
    queryFn: async () => {
      if (!table) return null;
      const response = await api.get(`/menu/${table.restaurantId}/sub-items`);
      return response.data;
    },
    enabled: !!table,
  });

  const createOrderMutation = useMutation({
    mutationFn: async () => {
      // Create new order with userId for auto-assignment
      const orderRes = await api.post(`/order/table/${tableId}/new`, {
        customerName: customerName || undefined,
        userId: user?.id, // Auto-assign to logged-in user
      });
      const orderId = orderRes.data.id;

      // Add all items
      for (const item of selectedItems) {
        await api.post(`/order/${orderId}/items`, item);
      }

      return orderId;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-tables"] });
      router.push(`/admin/tables`);
    },
  });

  const handleAddItemToOrder = () => {
    if (!selectedMenuItem) return;

    setSelectedItems([
      ...selectedItems,
      {
        menuItemId: selectedMenuItem.id,
        quantity,
        notes: notes || undefined,
        allergies: allergies || undefined,
        subMenuItems: Object.entries(selectedSubItems)
          .filter(([_, qty]) => qty > 0)
          .map(([subMenuItemId, quantity]) => ({
            subMenuItemId,
            quantity,
          })),
      },
    ]);

    // Reset form
    setSelectedMenuItem(null);
    setQuantity(1);
    setNotes("");
    setAllergies("");
    setSelectedSubItems({});
  };

  const handleRemoveItem = (index: number) => {
    setSelectedItems(selectedItems.filter((_, i) => i !== index));
  };

  const handleCreateOrder = () => {
    if (selectedItems.length === 0) return;
    createOrderMutation.mutate();
  };

  const calculateTotal = () => {
    return selectedItems.reduce((total, item) => {
      const menuItem = menuData?.categories
        .flatMap((c: any) => c.menuItems)
        .find((mi: any) => mi.id === item.menuItemId);
      if (!menuItem) return total;

      let itemPrice = Number(menuItem.price);

      // Add sub-items price
      if (item.subMenuItems && allSubMenuItems) {
        item.subMenuItems.forEach((si) => {
          const subItem = allSubMenuItems.find(
            (s: any) => s.id === si.subMenuItemId,
          );
          if (subItem) {
            itemPrice += Number(subItem.price) * si.quantity;
          }
        });
      }

      return total + itemPrice * item.quantity;
    }, 0);
  };

  if (!table) {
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
      maxWidth="lg"
      sx={{ py: 3 }}
    >
      <Stack spacing={3}>
        <Box>
          <Button
            component={Link}
            href="/admin/tables"
            startIcon={<ArrowBackIcon />}
            sx={{ mb: 2 }}
          >
            Back to Tables
          </Button>
          <Typography
            variant="h4"
            fontWeight="bold"
          >
            Create Order for Table {table.tableNumber}
          </Typography>
        </Box>

        <Card>
          <CardContent>
            <TextField
              fullWidth
              label="Customer Name (Optional)"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Enter customer name..."
            />
          </CardContent>
        </Card>

        {selectedItems.length > 0 && (
          <Card>
            <CardContent>
              <Typography
                variant="h6"
                fontWeight="semibold"
                gutterBottom
              >
                Order Items ({selectedItems.length})
              </Typography>
              <Stack spacing={2}>
                {selectedItems.map((item, index) => {
                  const menuItem = menuData?.categories
                    .flatMap((c: any) => c.menuItems)
                    .find((mi: any) => mi.id === item.menuItemId);

                  let itemPrice = menuItem ? Number(menuItem.price) : 0;

                  if (item.subMenuItems && allSubMenuItems) {
                    item.subMenuItems.forEach((si) => {
                      const subItem = allSubMenuItems.find(
                        (s: any) => s.id === si.subMenuItemId,
                      );
                      if (subItem) {
                        itemPrice += Number(subItem.price) * si.quantity;
                      }
                    });
                  }

                  return (
                    <Box
                      key={index}
                      sx={{ p: 2, bgcolor: "grey.50", borderRadius: 1 }}
                    >
                      <Stack
                        direction="row"
                        justifyContent="space-between"
                        alignItems="flex-start"
                      >
                        <Box flex={1}>
                          <Typography
                            variant="body1"
                            fontWeight="medium"
                          >
                            {menuItem?.name}
                          </Typography>
                          <Typography
                            variant="body2"
                            color="text.secondary"
                          >
                            Quantity: {item.quantity}
                          </Typography>
                          {item.subMenuItems &&
                            item.subMenuItems.length > 0 && (
                              <Box mt={1}>
                                {item.subMenuItems.map((si) => {
                                  const subItem = allSubMenuItems?.find(
                                    (s: any) => s.id === si.subMenuItemId,
                                  );
                                  return (
                                    <Typography
                                      key={si.subMenuItemId}
                                      variant="body2"
                                      color="text.secondary"
                                    >
                                      + {subItem?.name} (×{si.quantity})
                                    </Typography>
                                  );
                                })}
                              </Box>
                            )}
                          {item.notes && (
                            <Typography
                              variant="body2"
                              color="text.secondary"
                              mt={0.5}
                            >
                              Notes: {item.notes}
                            </Typography>
                          )}
                          {item.allergies && (
                            <Typography
                              variant="body2"
                              color="error"
                              mt={0.5}
                            >
                              Allergies: {item.allergies}
                            </Typography>
                          )}
                        </Box>
                        <Stack
                          direction="row"
                          alignItems="center"
                          spacing={2}
                        >
                          <Typography
                            variant="body1"
                            fontWeight="semibold"
                          >
                            ${(itemPrice * item.quantity).toFixed(2)}
                          </Typography>
                          <IconButton
                            onClick={() => handleRemoveItem(index)}
                            color="error"
                            size="small"
                          >
                            <DeleteIcon />
                          </IconButton>
                        </Stack>
                      </Stack>
                    </Box>
                  );
                })}
              </Stack>
              <Divider sx={{ my: 2 }} />
              <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="center"
              >
                <Typography
                  variant="h6"
                  fontWeight="bold"
                >
                  Total:
                </Typography>
                <Typography
                  variant="h5"
                  fontWeight="bold"
                >
                  ${calculateTotal().toFixed(2)}
                </Typography>
              </Stack>
              <Button
                variant="contained"
                color="success"
                fullWidth
                size="large"
                onClick={handleCreateOrder}
                disabled={createOrderMutation.isPending}
                sx={{ mt: 2 }}
              >
                {createOrderMutation.isPending
                  ? "Creating Order..."
                  : "Create Order"}
              </Button>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardContent>
            <Typography
              variant="h6"
              fontWeight="semibold"
              gutterBottom
            >
              Add Items to Order
            </Typography>

            {!selectedMenuItem ? (
              <Stack spacing={3}>
                {menuData?.categories.map((category: any) => (
                  <Box key={category.id}>
                    <Typography
                      variant="subtitle1"
                      fontWeight="semibold"
                      color="text.secondary"
                      gutterBottom
                    >
                      {category.name}
                    </Typography>
                    <Box
                      sx={{
                        display: "grid",
                        gridTemplateColumns: {
                          xs: "1fr",
                          sm: "repeat(2, 1fr)",
                        },
                        gap: 2,
                      }}
                    >
                      {category.menuItems.map((item: any) => (
                        <Button
                          key={item.id}
                          onClick={() => setSelectedMenuItem(item)}
                          variant="outlined"
                          sx={{
                            p: 2,
                            textAlign: "left",
                            justifyContent: "flex-start",
                            display: "block",
                            "&:hover": {
                              borderColor: "primary.main",
                              bgcolor: "primary.50",
                            },
                          }}
                        >
                          <Stack
                            direction="row"
                            justifyContent="space-between"
                            alignItems="flex-start"
                          >
                            <Box flex={1}>
                              <Typography
                                variant="body1"
                                fontWeight="medium"
                                sx={{ textTransform: "none" }}
                              >
                                {item.name}
                              </Typography>
                              {item.description && (
                                <Typography
                                  variant="body2"
                                  color="text.secondary"
                                  sx={{ mt: 0.5 }}
                                >
                                  {item.description}
                                </Typography>
                              )}
                            </Box>
                            <Typography
                              variant="body1"
                              fontWeight="semibold"
                              color="primary"
                              sx={{ ml: 1 }}
                            >
                              ${Number(item.price).toFixed(2)}
                            </Typography>
                          </Stack>
                        </Button>
                      ))}
                    </Box>
                  </Box>
                ))}
              </Stack>
            ) : (
              <Box>
                <Button
                  onClick={() => {
                    setSelectedMenuItem(null);
                    setQuantity(1);
                    setNotes("");
                    setAllergies("");
                    setSelectedSubItems({});
                  }}
                  startIcon={<ArrowBackIcon />}
                  sx={{ mb: 2 }}
                >
                  Back to menu
                </Button>

                <Box
                  sx={{ borderBottom: 1, borderColor: "divider", pb: 2, mb: 3 }}
                >
                  <Typography
                    variant="h5"
                    fontWeight="semibold"
                  >
                    {selectedMenuItem.name}
                  </Typography>
                  {selectedMenuItem.description && (
                    <Typography
                      variant="body1"
                      color="text.secondary"
                      sx={{ mt: 1 }}
                    >
                      {selectedMenuItem.description}
                    </Typography>
                  )}
                  <Typography
                    variant="h6"
                    color="primary"
                    fontWeight="semibold"
                    sx={{ mt: 1 }}
                  >
                    ${Number(selectedMenuItem.price).toFixed(2)}
                  </Typography>
                </Box>

                <Stack spacing={3}>
                  <TextField
                    type="number"
                    label="Quantity"
                    value={quantity}
                    onChange={(e) => setQuantity(parseInt(e.target.value) || 1)}
                    inputProps={{ min: 1 }}
                    fullWidth
                  />

                  {selectedMenuItem.subMenuItems &&
                    selectedMenuItem.subMenuItems.length > 0 && (
                      <Box>
                        <Typography
                          variant="body2"
                          fontWeight="medium"
                          gutterBottom
                        >
                          Add-ons
                        </Typography>
                        <Stack spacing={1.5}>
                          {selectedMenuItem.subMenuItems.map((link: any) => {
                            const subItem = allSubMenuItems?.find(
                              (si: any) => si.id === link.subMenuItemId,
                            );
                            if (!subItem) return null;

                            return (
                              <Box
                                key={subItem.id}
                                sx={{
                                  p: 1.5,
                                  border: 1,
                                  borderColor: "divider",
                                  borderRadius: 1,
                                }}
                              >
                                <Stack
                                  direction="row"
                                  alignItems="center"
                                  justifyContent="space-between"
                                >
                                  <FormControlLabel
                                    control={
                                      <Checkbox
                                        checked={
                                          (selectedSubItems[subItem.id] || 0) >
                                          0
                                        }
                                        onChange={(e) => {
                                          if (e.target.checked) {
                                            setSelectedSubItems({
                                              ...selectedSubItems,
                                              [subItem.id]: 1,
                                            });
                                          } else {
                                            const { [subItem.id]: _, ...rest } =
                                              selectedSubItems;
                                            setSelectedSubItems(rest);
                                          }
                                        }}
                                      />
                                    }
                                    label={subItem.name}
                                    sx={{ flex: 1 }}
                                  />
                                  <Stack
                                    direction="row"
                                    alignItems="center"
                                    spacing={1}
                                  >
                                    <Typography
                                      variant="body2"
                                      color="primary"
                                      fontWeight="medium"
                                    >
                                      +${Number(subItem.price).toFixed(2)}
                                    </Typography>
                                    {(selectedSubItems[subItem.id] || 0) >
                                      0 && (
                                      <TextField
                                        type="number"
                                        value={selectedSubItems[subItem.id]}
                                        onChange={(e) =>
                                          setSelectedSubItems({
                                            ...selectedSubItems,
                                            [subItem.id]:
                                              parseInt(e.target.value) || 1,
                                          })
                                        }
                                        inputProps={{ min: 1 }}
                                        size="small"
                                        sx={{ width: 80 }}
                                      />
                                    )}
                                  </Stack>
                                </Stack>
                              </Box>
                            );
                          })}
                        </Stack>
                      </Box>
                    )}

                  <TextField
                    multiline
                    rows={3}
                    label="Special Requests (Optional)"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Extra cheese, no onions..."
                    fullWidth
                  />

                  <TextField
                    label="Allergies (Optional)"
                    value={allergies}
                    onChange={(e) => setAllergies(e.target.value)}
                    placeholder="Nuts, dairy, gluten..."
                    fullWidth
                  />

                  <Button
                    variant="contained"
                    fullWidth
                    size="large"
                    onClick={handleAddItemToOrder}
                  >
                    Add to Order
                  </Button>
                </Stack>
              </Box>
            )}
          </CardContent>
        </Card>
      </Stack>
    </Container>
  );
}
