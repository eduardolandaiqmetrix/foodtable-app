"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import { useState } from "react";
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
  FormControlLabel,
  Checkbox,
  CircularProgress,
  Stack,
  Alert,
  Snackbar,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";

export default function AdminTaxesPage() {
  const queryClient = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTax, setEditingTax] = useState<any>(null);
  const [formData, setFormData] = useState({
    name: "",
    rate: "",
    isInclusive: false,
    isActive: true,
  });

  const {
    data: taxes,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["admin-taxes"],
    queryFn: async () => {
      const response = await api.get("/admin/taxes");
      return response.data;
    },
  });

  if (error) {
    console.error("Error loading taxes:", error);
  }

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      return await api.post("/admin/taxes", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-taxes"] });
      alert("Tax created successfully!");
      resetForm();
    },
    onError: (error: any) => {
      console.error("Error creating tax:", error);
      alert(
        error.response?.data?.message ||
          "Failed to create tax. Please try again.",
      );
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      return await api.patch(`/admin/taxes/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-taxes"] });
      alert("Tax updated successfully!");
      resetForm();
    },
    onError: (error: any) => {
      console.error("Error updating tax:", error);
      alert(
        error.response?.data?.message ||
          "Failed to update tax. Please try again.",
      );
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return await api.delete(`/admin/taxes/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-taxes"] });
      alert("Tax deleted successfully!");
    },
    onError: (error: any) => {
      console.error("Error deleting tax:", error);
      alert(
        error.response?.data?.message ||
          "Failed to delete tax. Please try again.",
      );
    },
  });

  const resetForm = () => {
    setFormData({
      name: "",
      rate: "",
      isInclusive: false,
      isActive: true,
    });
    setEditingTax(null);
    setIsModalOpen(false);
  };

  const handleEdit = (tax: any) => {
    setEditingTax(tax);
    setFormData({
      name: tax.name,
      rate: tax.rate.toString(),
      isInclusive: tax.isInclusive,
      isActive: tax.isActive,
    });
    setIsModalOpen(true);
  };

  const handleDelete = (id: string) => {
    if (confirm("Are you sure you want to delete this tax?")) {
      deleteMutation.mutate(id);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const submitData = {
      ...formData,
      rate: parseFloat(formData.rate),
    };

    if (editingTax) {
      updateMutation.mutate({ id: editingTax.id, data: submitData });
    } else {
      createMutation.mutate(submitData);
    }
  };

  return (
    <Container
      maxWidth="lg"
      sx={{ py: { xs: 3, sm: 6 } }}
    >
      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "flex-start", sm: "center" }}
        spacing={2}
        mb={3}
      >
        <Box>
          <Typography
            variant="h4"
            component="h1"
            fontWeight="bold"
          >
            Tax Management
          </Typography>
          <Typography
            variant="body2"
            color="text.secondary"
            mt={0.5}
          >
            Manage taxes that can be applied to menu items
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => setIsModalOpen(true)}
          fullWidth
          sx={{ display: { xs: "flex", sm: "inline-flex" } }}
        >
          Add Tax
        </Button>
      </Stack>

      {isLoading && (
        <Box
          display="flex"
          justifyContent="center"
          py={4}
        >
          <CircularProgress />
        </Box>
      )}

      {error && (
        <Alert
          severity="error"
          sx={{ mb: 2 }}
        >
          Error loading taxes. Please check the console for details.
        </Alert>
      )}

      {!isLoading && !error && (!taxes || taxes.length === 0) && (
        <Alert severity="info">
          No taxes configured yet. Click "Add Tax" to create one.
        </Alert>
      )}

      <Stack spacing={2}>
        {taxes?.map((tax: any) => (
          <Card key={tax.id}>
            <CardContent>
              <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="flex-start"
                spacing={2}
              >
                <Box flex={1}>
                  <Stack
                    direction="row"
                    spacing={1}
                    alignItems="center"
                    flexWrap="wrap"
                    mb={1}
                  >
                    <Typography
                      variant="h6"
                      component="h3"
                    >
                      {tax.name}
                    </Typography>
                    <Chip
                      label={tax.isActive ? "Active" : "Inactive"}
                      color={tax.isActive ? "success" : "error"}
                      size="small"
                    />
                    {tax.isInclusive && (
                      <Chip
                        label="Inclusive"
                        color="info"
                        size="small"
                      />
                    )}
                  </Stack>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                  >
                    Rate: {Number(tax.rate).toFixed(2)}%
                  </Typography>
                </Box>
                <Stack
                  direction="row"
                  spacing={1}
                >
                  <Button
                    size="small"
                    startIcon={<EditIcon />}
                    onClick={() => handleEdit(tax)}
                  >
                    Edit
                  </Button>
                  <Button
                    size="small"
                    color="error"
                    startIcon={<DeleteIcon />}
                    onClick={() => handleDelete(tax.id)}
                  >
                    Delete
                  </Button>
                </Stack>
              </Stack>
            </CardContent>
          </Card>
        ))}
      </Stack>

      <Dialog
        open={isModalOpen}
        onClose={resetForm}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>{editingTax ? "Edit Tax" : "Add Tax"}</DialogTitle>
        <DialogContent>
          <Stack
            spacing={3}
            sx={{ mt: 2 }}
          >
            <TextField
              label="Tax Name"
              required
              fullWidth
              value={formData.name}
              onChange={(e) =>
                setFormData({ ...formData, name: e.target.value })
              }
              placeholder="e.g., Sales Tax, VAT, Service Charge"
            />

            <TextField
              label="Rate (%)"
              type="number"
              required
              fullWidth
              value={formData.rate}
              onChange={(e) =>
                setFormData({ ...formData, rate: e.target.value })
              }
              placeholder="e.g., 8.5"
              inputProps={{ step: "0.01", min: "0", max: "100" }}
              helperText="Enter the percentage rate (e.g., 8.5 for 8.5%)"
            />

            <FormControlLabel
              control={
                <Checkbox
                  checked={formData.isInclusive}
                  onChange={(e) =>
                    setFormData({ ...formData, isInclusive: e.target.checked })
                  }
                />
              }
              label={
                <Box>
                  <Typography
                    variant="body2"
                    fontWeight="medium"
                  >
                    Tax Inclusive
                  </Typography>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                  >
                    Check if tax is already included in the item price
                  </Typography>
                </Box>
              }
            />

            <FormControlLabel
              control={
                <Checkbox
                  checked={formData.isActive}
                  onChange={(e) =>
                    setFormData({ ...formData, isActive: e.target.checked })
                  }
                />
              }
              label={
                <Box>
                  <Typography
                    variant="body2"
                    fontWeight="medium"
                  >
                    Active
                  </Typography>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                  >
                    Only active taxes can be applied to menu items
                  </Typography>
                </Box>
              }
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={resetForm}>Cancel</Button>
          <Button
            variant="contained"
            onClick={handleSubmit}
            disabled={!formData.name || !formData.rate}
          >
            {editingTax ? "Update" : "Create"}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}
