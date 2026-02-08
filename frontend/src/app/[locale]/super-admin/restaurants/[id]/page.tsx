"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useState } from "react";
import {
  Box,
  Container,
  Typography,
  Button,
  Card,
  CardContent,
  Stack,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  MenuItem,
  CircularProgress,
  Alert,
  Grid,
  FormControlLabel,
  Checkbox,
  IconButton,
  Paper,
  Divider,
} from "@mui/material";
import {
  ArrowBack as ArrowBackIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Add as AddIcon,
  Info as InfoIcon,
} from "@mui/icons-material";

export default function RestaurantDetailPage() {
  const params = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const restaurantId = params.id as string;

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editFormData, setEditFormData] = useState({ name: "", slug: "" });
  const [isStripeKeyModalOpen, setIsStripeKeyModalOpen] = useState(false);
  const [stripePublishableKeyInput, setStripePublishableKeyInput] = useState("");
  const [stripeSecretKeyInput, setStripeSecretKeyInput] = useState("");
  const [isFeeModalOpen, setIsFeeModalOpen] = useState(false);
  const [editingFee, setEditingFee] = useState<any>(null);
  const [feeFormData, setFeeFormData] = useState({
    title: "",
    amount: "",
    taxIds: [] as string[],
    isActive: true,
  });

  const { data: restaurant, isLoading } = useQuery({
    queryKey: ["restaurant-detail", restaurantId],
    queryFn: async () => {
      const response = await api.get(`/super-admin/restaurants/${restaurantId}`);
      return response.data;
    },
  });

  const { data: users } = useQuery({
    queryKey: ["restaurant-users", restaurantId],
    queryFn: async () => {
      const response = await api.get("/super-admin/users");
      return response.data.filter((u: any) => u.restaurantId === restaurantId);
    },
  });

  const { data: fees, refetch: refetchFees } = useQuery({
    queryKey: ["restaurant-fees", restaurantId],
    queryFn: async () => {
      const response = await api.get(`/super-admin/restaurants/${restaurantId}/fees`);
      return response.data;
    },
  });

  const { data: taxes } = useQuery({
    queryKey: ["restaurant-taxes", restaurantId],
    queryFn: async () => {
      const response = await api.get(`/super-admin/restaurants/${restaurantId}/taxes`);
      return response.data;
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: { name?: string; slug?: string }) => {
      return await api.patch(`/super-admin/restaurants/${restaurantId}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["restaurant-detail"] });
      queryClient.invalidateQueries({ queryKey: ["super-admin-restaurants"] });
      setIsEditModalOpen(false);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      return await api.delete(`/super-admin/restaurants/${restaurantId}`);
    },
    onSuccess: () => {
      router.push("/super-admin/restaurants");
    },
  });

  const updateStripeKeyMutation = useMutation({
    mutationFn: async (data: { stripePublishableKey: string; stripeSecretKey: string }) => {
      return await api.patch(`/super-admin/restaurants/${restaurantId}/stripe-key`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["restaurant-detail"] });
      setIsStripeKeyModalOpen(false);
      setStripePublishableKeyInput("");
      setStripeSecretKeyInput("");
    },
  });

  const removeStripeKeyMutation = useMutation({
    mutationFn: async () => {
      return await api.delete(`/super-admin/restaurants/${restaurantId}/stripe-key`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["restaurant-detail"] });
    },
  });

  const updateTipSettingsMutation = useMutation({
    mutationFn: async (tipsEnabled: boolean) => {
      return await api.patch(`/super-admin/restaurants/${restaurantId}/settings/tips`, { tipsEnabled });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["restaurant-detail"] });
    },
  });

  const createFeeMutation = useMutation({
    mutationFn: async (data: any) => {
      return await api.post(`/super-admin/restaurants/${restaurantId}/fees`, data);
    },
    onSuccess: () => {
      refetchFees();
      setIsFeeModalOpen(false);
      setFeeFormData({ title: "", amount: "", taxIds: [], isActive: true });
    },
  });

  const updateFeeMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      return await api.patch(`/super-admin/fees/${id}`, data);
    },
    onSuccess: () => {
      refetchFees();
      setIsFeeModalOpen(false);
      setEditingFee(null);
      setFeeFormData({ title: "", amount: "", taxIds: [], isActive: true });
    },
  });

  const deleteFeeMutation = useMutation({
    mutationFn: async (id: string) => {
      return await api.delete(`/super-admin/fees/${id}`);
    },
    onSuccess: () => {
      refetchFees();
    },
  });

  const handleEdit = () => {
    if (restaurant) {
      setEditFormData({ name: restaurant.name, slug: restaurant.slug });
      setIsEditModalOpen(true);
    }
  };

  const handleUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    updateMutation.mutate(editFormData);
  };

  const handleDelete = () => {
    if (
      confirm(
        `Are you sure you want to delete "${restaurant?.name}"? This will permanently delete all associated data including users, tables, menu items, and orders. This action cannot be undone.`
      )
    ) {
      deleteMutation.mutate();
    }
  };

  const handleStripeKeyUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (stripePublishableKeyInput.trim() && stripeSecretKeyInput.trim()) {
      updateStripeKeyMutation.mutate({
        stripePublishableKey: stripePublishableKeyInput,
        stripeSecretKey: stripeSecretKeyInput,
      });
    }
  };

  const handleRemoveStripeKey = () => {
    if (
      confirm(
        "Are you sure you want to remove the Stripe keys? This will disable payment processing for this restaurant."
      )
    ) {
      removeStripeKeyMutation.mutate();
    }
  };

  const handleAddFee = () => {
    setEditingFee(null);
    setFeeFormData({ title: "", amount: "", taxIds: [], isActive: true });
    setIsFeeModalOpen(true);
  };

  const handleEditFee = (fee: any) => {
    setEditingFee(fee);
    setFeeFormData({
      title: fee.title,
      amount: fee.amount.toString(),
      taxIds: fee.feeTaxes.map((ft: any) => ft.taxId),
      isActive: fee.isActive,
    });
    setIsFeeModalOpen(true);
  };

  const handleSaveFee = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      title: feeFormData.title,
      amount: parseFloat(feeFormData.amount),
      taxIds: feeFormData.taxIds,
      isActive: feeFormData.isActive,
    };

    if (editingFee) {
      updateFeeMutation.mutate({ id: editingFee.id, data: payload });
    } else {
      createFeeMutation.mutate(payload);
    }
  };

  const handleDeleteFee = (feeId: string) => {
    if (confirm("Are you sure you want to delete this fee?")) {
      deleteFeeMutation.mutate(feeId);
    }
  };

  const toggleTax = (taxId: string) => {
    setFeeFormData((prev) => ({
      ...prev,
      taxIds: prev.taxIds.includes(taxId)
        ? prev.taxIds.filter((id) => id !== taxId)
        : [...prev.taxIds, taxId],
    }));
  };

  if (isLoading) {
    return (
      <Container maxWidth="lg" sx={{ py: 4, display: "flex", justifyContent: "center" }}>
        <CircularProgress />
      </Container>
    );
  }

  if (!restaurant) {
    return (
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Alert severity="error">Restaurant not found</Alert>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 2, sm: 4 } }}>
      {/* Header */}
      <Box mb={3}>
        <Button
          component={Link}
          href="/super-admin/restaurants"
          startIcon={<ArrowBackIcon />}
          sx={{ mb: 2 }}
        >
          Back to Restaurants
        </Button>

        <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" alignItems={{ xs: "flex-start", sm: "center" }} spacing={2}>
          <Box>
            <Typography variant="h4" fontWeight="bold">
              {restaurant.name}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              URL: /r/{restaurant.slug}
            </Typography>
          </Box>
          <Stack direction="row" spacing={2}>
            <Button variant="outlined" startIcon={<EditIcon />} onClick={handleEdit}>
              Edit
            </Button>
            <Button variant="outlined" color="error" startIcon={<DeleteIcon />} onClick={handleDelete}>
              Delete
            </Button>
          </Stack>
        </Stack>
      </Box>

      {/* Stats Grid */}
      <Grid container spacing={2} mb={3}>
        <Grid item xs={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="h4" color="primary.main" fontWeight="bold">
                {restaurant._count.users}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Users
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="h4" color="info.main" fontWeight="bold">
                {restaurant._count.tables}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Tables
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="h4" color="success.main" fontWeight="bold">
                {restaurant._count.menuItems}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Menu Items
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="h4" color="warning.main" fontWeight="bold">
                {restaurant._count.orders}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Orders
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Users Section */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
            <Typography variant="h6" fontWeight="bold">
              Users
            </Typography>
            <Button component={Link} href="/super-admin/users" size="small">
              Manage All Users →
            </Button>
          </Stack>
          <Divider sx={{ mb: 2 }} />
          {users && users.length > 0 ? (
            <Stack spacing={2}>
              {users.map((user: any) => (
                <Paper key={user.id} sx={{ p: 2 }} variant="outlined">
                  <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" alignItems={{ xs: "flex-start", sm: "center" }} spacing={2}>
                    <Box>
                      <Typography fontWeight={600}>{user.name}</Typography>
                      <Typography variant="body2" color="text.secondary">
                        {user.email}
                      </Typography>
                    </Box>
                    <Stack direction="row" spacing={1}>
                      <Chip label={user.role} color="primary" size="small" />
                      <Chip label={user.isActive ? "Active" : "Inactive"} color={user.isActive ? "success" : "error"} size="small" />
                    </Stack>
                  </Stack>
                </Paper>
              ))}
            </Stack>
          ) : (
            <Typography variant="body2" color="text.secondary" textAlign="center" py={2}>
              No users for this restaurant yet
            </Typography>
          )}
        </CardContent>
      </Card>

      {/* Stripe Configuration Section */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" fontWeight="bold" mb={2}>
            Stripe Configuration
          </Typography>
          <Divider sx={{ mb: 2 }} />
          <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" alignItems={{ xs: "flex-start", sm: "center" }} spacing={2}>
            <Box flex={1}>
              <Typography fontWeight={500} mb={1}>
                Stripe Keys
              </Typography>
              {restaurant.hasStripeKeys ? (
                <Stack spacing={1}>
                  <Chip label="✓ Configured" color="success" size="small" sx={{ width: "fit-content" }} />
                  <Box>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Typography variant="caption" color="text.secondary" sx={{ minWidth: 100 }}>
                        Publishable:
                      </Typography>
                      <Typography variant="caption" fontFamily="monospace">
                        {restaurant.publishableKeyMasked}
                      </Typography>
                    </Stack>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Typography variant="caption" color="text.secondary" sx={{ minWidth: 100 }}>
                        Secret:
                      </Typography>
                      <Typography variant="caption" fontFamily="monospace">
                        {restaurant.secretKeyMasked}
                      </Typography>
                    </Stack>
                  </Box>
                </Stack>
              ) : (
                <Chip label="Not configured" color="warning" size="small" sx={{ width: "fit-content" }} />
              )}
            </Box>
            <Stack direction="row" spacing={1}>
              <Button variant="contained" onClick={() => setIsStripeKeyModalOpen(true)}>
                {restaurant.hasStripeKeys ? "Update Keys" : "Add Keys"}
              </Button>
              {restaurant.hasStripeKeys && (
                <Button variant="outlined" color="error" onClick={handleRemoveStripeKey}>
                  Remove
                </Button>
              )}
            </Stack>
          </Stack>
          <Alert severity="info" icon={<InfoIcon />} sx={{ mt: 2 }}>
            <Typography variant="caption">
              <strong>Security Notice:</strong> The Stripe keys are encrypted and stored securely. Only super admins and restaurant admins can manage these keys.
            </Typography>
          </Alert>
        </CardContent>
      </Card>

      {/* Tip Settings Section */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" fontWeight="bold" mb={2}>
            Tip Settings
          </Typography>
          <Divider sx={{ mb: 2 }} />
          <FormControlLabel
            control={
              <Checkbox
                checked={restaurant.tipsEnabled ?? true}
                onChange={(e) => updateTipSettingsMutation.mutate(e.target.checked)}
              />
            }
            label={
              <Box>
                <Typography fontWeight={500}>Enable Tips</Typography>
                <Typography variant="body2" color="text.secondary">
                  Allow customers to add tips when paying for their orders
                </Typography>
              </Box>
            }
          />
        </CardContent>
      </Card>

      {/* Fees Section */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
            <Typography variant="h6" fontWeight="bold">
              Fees
            </Typography>
            <Button variant="contained" startIcon={<AddIcon />} onClick={handleAddFee}>
              Add Fee
            </Button>
          </Stack>
          <Divider sx={{ mb: 2 }} />
          {fees && fees.length > 0 ? (
            <Stack spacing={2}>
              {fees.map((fee: any) => (
                <Paper key={fee.id} sx={{ p: 2 }} variant="outlined">
                  <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" alignItems={{ xs: "flex-start", sm: "center" }} spacing={2}>
                    <Box flex={1}>
                      <Stack direction="row" spacing={1} alignItems="center" mb={0.5}>
                        <Typography fontWeight={600}>{fee.title}</Typography>
                        <Chip label={fee.isActive ? "Active" : "Inactive"} color={fee.isActive ? "success" : "default"} size="small" />
                      </Stack>
                      <Typography variant="body2" color="text.secondary">
                        Amount: ${Number(fee.amount).toFixed(2)}
                      </Typography>
                      {fee.feeTaxes && fee.feeTaxes.length > 0 ? (
                        <Typography variant="caption" color="text.secondary">
                          Taxes: {fee.feeTaxes.map((ft: any) => `${ft.tax.name} (${ft.tax.rate}%)`).join(", ")}
                        </Typography>
                      ) : (
                        <Typography variant="caption" color="text.disabled">
                          No taxes assigned
                        </Typography>
                      )}
                    </Box>
                    <Stack direction="row" spacing={1}>
                      <Button variant="outlined" size="small" onClick={() => handleEditFee(fee)}>
                        Edit
                      </Button>
                      <Button variant="outlined" color="error" size="small" onClick={() => handleDeleteFee(fee.id)}>
                        Delete
                      </Button>
                    </Stack>
                  </Stack>
                </Paper>
              ))}
            </Stack>
          ) : (
            <Typography variant="body2" color="text.secondary" textAlign="center" py={4}>
              No fees configured yet
            </Typography>
          )}
        </CardContent>
      </Card>

      {/* Restaurant Details */}
      <Card>
        <CardContent>
          <Typography variant="h6" fontWeight="bold" mb={2}>
            Restaurant Details
          </Typography>
          <Divider sx={{ mb: 2 }} />
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6}>
              <Typography variant="body2" color="text.secondary" mb={0.5}>
                Restaurant ID
              </Typography>
              <Paper variant="outlined" sx={{ p: 1.5, bgcolor: "background.default" }}>
                <Typography variant="body2" fontFamily="monospace">
                  {restaurant.id}
                </Typography>
              </Paper>
            </Grid>
            <Grid item xs={12} sm={6}>
              <Typography variant="body2" color="text.secondary" mb={0.5}>
                URL Slug
              </Typography>
              <Paper variant="outlined" sx={{ p: 1.5, bgcolor: "background.default" }}>
                <Typography variant="body2" fontFamily="monospace">
                  {restaurant.slug}
                </Typography>
              </Paper>
            </Grid>
            <Grid item xs={12} sm={6}>
              <Typography variant="body2" color="text.secondary" mb={0.5}>
                Created At
              </Typography>
              <Typography variant="body2">{new Date(restaurant.createdAt).toLocaleString()}</Typography>
            </Grid>
            <Grid item xs={12} sm={6}>
              <Typography variant="body2" color="text.secondary" mb={0.5}>
                Updated At
              </Typography>
              <Typography variant="body2">{new Date(restaurant.updatedAt).toLocaleString()}</Typography>
            </Grid>
            {restaurant.stripeAccountId && (
              <Grid item xs={12}>
                <Typography variant="body2" color="text.secondary" mb={0.5}>
                  Stripe Account ID
                </Typography>
                <Paper variant="outlined" sx={{ p: 1.5, bgcolor: "background.default" }}>
                  <Typography variant="body2" fontFamily="monospace">
                    {restaurant.stripeAccountId}
                  </Typography>
                </Paper>
              </Grid>
            )}
          </Grid>
        </CardContent>
      </Card>

      {/* Edit Modal */}
      <Dialog open={isEditModalOpen} onClose={() => setIsEditModalOpen(false)} maxWidth="sm" fullWidth>
        <form onSubmit={handleUpdate}>
          <DialogTitle>Edit Restaurant</DialogTitle>
          <DialogContent>
            <Stack spacing={2} sx={{ mt: 1 }}>
              <TextField
                label="Restaurant Name"
                required
                fullWidth
                value={editFormData.name}
                onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
              />
              <TextField
                label="URL Slug"
                required
                fullWidth
                value={editFormData.slug}
                onChange={(e) =>
                  setEditFormData({
                    ...editFormData,
                    slug: e.target.value.toLowerCase().replace(/\s+/g, "-"),
                  })
                }
                helperText="Used in URLs (lowercase, no spaces)"
              />
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setIsEditModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={updateMutation.isPending}>
              {updateMutation.isPending ? "Updating..." : "Update"}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Stripe Key Modal */}
      <Dialog open={isStripeKeyModalOpen} onClose={() => setIsStripeKeyModalOpen(false)} maxWidth="sm" fullWidth>
        <form onSubmit={handleStripeKeyUpdate}>
          <DialogTitle>{restaurant.hasStripeKeys ? "Update" : "Add"} Stripe Keys</DialogTitle>
          <DialogContent>
            <Stack spacing={2} sx={{ mt: 1 }}>
              <TextField
                label="Publishable Key"
                required
                fullWidth
                value={stripePublishableKeyInput}
                onChange={(e) => setStripePublishableKeyInput(e.target.value)}
                placeholder="pk_test_... or pk_live_..."
                helperText="Enter your Stripe publishable key"
                InputProps={{ sx: { fontFamily: "monospace" } }}
              />
              <TextField
                label="Secret Key"
                type="password"
                required
                fullWidth
                value={stripeSecretKeyInput}
                onChange={(e) => setStripeSecretKeyInput(e.target.value)}
                placeholder="sk_test_... or sk_live_..."
                helperText="Enter your Stripe secret key"
                InputProps={{ sx: { fontFamily: "monospace" } }}
              />
              <Alert severity="warning">
                <Typography variant="caption">
                  <strong>Security:</strong> Both keys will be encrypted before storage. Both keys must be from the same environment (test or live).
                </Typography>
              </Alert>
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button
              onClick={() => {
                setIsStripeKeyModalOpen(false);
                setStripePublishableKeyInput("");
                setStripeSecretKeyInput("");
              }}
            >
              Cancel
            </Button>
            <Button type="submit" variant="contained" disabled={updateStripeKeyMutation.isPending}>
              {updateStripeKeyMutation.isPending ? "Saving..." : restaurant.hasStripeKeys ? "Update Keys" : "Add Keys"}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Fee Modal */}
      <Dialog open={isFeeModalOpen} onClose={() => setIsFeeModalOpen(false)} maxWidth="sm" fullWidth>
        <form onSubmit={handleSaveFee}>
          <DialogTitle>{editingFee ? "Edit Fee" : "Add Fee"}</DialogTitle>
          <DialogContent>
            <Stack spacing={2} sx={{ mt: 1 }}>
              <TextField
                label="Fee Title"
                required
                fullWidth
                value={feeFormData.title}
                onChange={(e) => setFeeFormData({ ...feeFormData, title: e.target.value })}
                placeholder="e.g., Service Charge"
              />
              <TextField
                label="Amount"
                type="number"
                inputProps={{ step: "0.01" }}
                required
                fullWidth
                value={feeFormData.amount}
                onChange={(e) => setFeeFormData({ ...feeFormData, amount: e.target.value })}
                placeholder="0.00"
              />
              <Box>
                <Typography variant="body2" fontWeight={500} mb={1}>
                  Select Taxes
                </Typography>
                <Paper variant="outlined" sx={{ p: 1, maxHeight: 200, overflow: "auto" }}>
                  {taxes && taxes.length > 0 ? (
                    <Stack spacing={1}>
                      {taxes.map((tax: any) => (
                        <FormControlLabel
                          key={tax.id}
                          control={
                            <Checkbox
                              checked={feeFormData.taxIds.includes(tax.id)}
                              onChange={() => toggleTax(tax.id)}
                            />
                          }
                          label={`${tax.name} (${tax.rate}%)`}
                        />
                      ))}
                    </Stack>
                  ) : (
                    <Typography variant="body2" color="text.secondary">
                      No taxes available
                    </Typography>
                  )}
                </Paper>
              </Box>
              <FormControlLabel
                control={
                  <Checkbox
                    checked={feeFormData.isActive}
                    onChange={(e) => setFeeFormData({ ...feeFormData, isActive: e.target.checked })}
                  />
                }
                label="Active"
              />
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button
              onClick={() => {
                setIsFeeModalOpen(false);
                setEditingFee(null);
                setFeeFormData({ title: "", amount: "", taxIds: [], isActive: true });
              }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={createFeeMutation.isPending || updateFeeMutation.isPending}
            >
              {createFeeMutation.isPending || updateFeeMutation.isPending
                ? "Saving..."
                : editingFee
                  ? "Update Fee"
                  : "Add Fee"}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </Container>
  );
}
