"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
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
  Checkbox,
  FormControlLabel,
  IconButton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  CircularProgress,
} from "@mui/material";
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
} from "@mui/icons-material";

export default function SubMenuItemsPage() {
  const user = useAuthStore((state) => state.user);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    price: "",
    isAvailable: true,
    taxIds: [] as string[],
  });
  const queryClient = useQueryClient();

  const { data: subMenuItems, isLoading } = useQuery({
    queryKey: ["sub-menu-items"],
    queryFn: async () => {
      const response = await api.get("/admin/sub-menu-items");
      return response.data;
    },
  });

  const { data: taxes } = useQuery({
    queryKey: ["admin-taxes"],
    queryFn: async () => {
      const response = await api.get("/admin/taxes");
      return response.data;
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      return api.post("/admin/sub-menu-items", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sub-menu-items"] });
      setModalOpen(false);
      resetForm();
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      return api.patch(`/admin/sub-menu-items/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sub-menu-items"] });
      setModalOpen(false);
      resetForm();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return api.delete(`/admin/sub-menu-items/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sub-menu-items"] });
    },
  });

  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      price: "",
      isAvailable: true,
      taxIds: [],
    });
    setEditingItem(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const submitData = {
      ...formData,
      price: parseFloat(formData.price),
    };

    if (editingItem) {
      updateMutation.mutate({ id: editingItem.id, data: submitData });
    } else {
      createMutation.mutate(submitData);
    }
  };

  const handleEdit = (item: any) => {
    setEditingItem(item);
    setFormData({
      name: item.name,
      description: item.description || "",
      price: item.price.toString(),
      isAvailable: item.isAvailable,
      taxIds: item.taxes?.map((t: any) => t.taxId) || [],
    });
    setModalOpen(true);
  };

  const handleDelete = (id: string) => {
    if (confirm("Are you sure you want to delete this sub-menu item?")) {
      deleteMutation.mutate(id);
    }
  };

  const handleOpenModal = () => {
    resetForm();
    setModalOpen(true);
  };

  if (!user) return null;

  return (
    <>
      <Container
        maxWidth="lg"
        sx={{ py: { xs: 2, sm: 3 } }}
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
              Sub-Menu Items (Add-ons)
            </Typography>
            <Typography
              variant="body2"
              color="text.secondary"
              mt={0.5}
            >
              Create modifiers and add-ons that can be attached to menu items
              (e.g., avocado, cheese, bacon).
            </Typography>
          </Box>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={handleOpenModal}
            sx={{
              whiteSpace: "nowrap",
              width: { xs: "100%", sm: "auto" },
            }}
          >
            Add Sub-Item
          </Button>
        </Stack>

        {isLoading ? (
          <Box sx={{ textAlign: "center", py: 4 }}>
            <CircularProgress />
          </Box>
        ) : (
          <>
            {/* Desktop Table View */}
            <TableContainer
              component={Paper}
              sx={{ display: { xs: "none", sm: "block" } }}
            >
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Name</TableCell>
                    <TableCell>Description</TableCell>
                    <TableCell>Price</TableCell>
                    <TableCell>Taxes</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell align="right">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {subMenuItems?.map((item: any) => (
                    <TableRow
                      key={item.id}
                      hover
                    >
                      <TableCell>
                        <Typography fontWeight="500">{item.name}</Typography>
                      </TableCell>
                      <TableCell>
                        <Typography
                          variant="body2"
                          color="text.secondary"
                        >
                          {item.description || "-"}
                        </Typography>
                      </TableCell>
                      <TableCell>${Number(item.price).toFixed(2)}</TableCell>
                      <TableCell>
                        <Typography
                          variant="body2"
                          color="text.secondary"
                        >
                          {item.taxes?.length > 0
                            ? item.taxes.map((t: any) => t.tax.name).join(", ")
                            : "No taxes"}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={item.isAvailable ? "Available" : "Unavailable"}
                          color={item.isAvailable ? "success" : "error"}
                          size="small"
                        />
                      </TableCell>
                      <TableCell align="right">
                        <IconButton
                          size="small"
                          color="primary"
                          onClick={() => handleEdit(item)}
                        >
                          <EditIcon />
                        </IconButton>
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => handleDelete(item.id)}
                        >
                          <DeleteIcon />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {subMenuItems?.length === 0 && (
                <Box sx={{ textAlign: "center", py: 4 }}>
                  <Typography color="text.secondary">
                    No sub-menu items yet. Create your first one!
                  </Typography>
                </Box>
              )}
            </TableContainer>

            {/* Mobile Card View */}
            <Stack
              spacing={2}
              sx={{ display: { xs: "flex", sm: "none" } }}
            >
              {subMenuItems?.map((item: any) => (
                <Card key={item.id}>
                  <CardContent>
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="flex-start"
                      mb={2}
                    >
                      <Box flex={1}>
                        <Typography
                          variant="subtitle1"
                          fontWeight="600"
                        >
                          {item.name}
                        </Typography>
                        {item.description && (
                          <Typography
                            variant="body2"
                            color="text.secondary"
                            mt={0.5}
                          >
                            {item.description}
                          </Typography>
                        )}
                      </Box>
                      <Chip
                        label={item.isAvailable ? "Available" : "Unavailable"}
                        color={item.isAvailable ? "success" : "error"}
                        size="small"
                        sx={{ ml: 1 }}
                      />
                    </Stack>

                    <Stack spacing={1}>
                      <Stack
                        direction="row"
                        justifyContent="space-between"
                      >
                        <Typography
                          variant="body2"
                          color="text.secondary"
                        >
                          Price:
                        </Typography>
                        <Typography
                          variant="body2"
                          fontWeight="600"
                        >
                          ${Number(item.price).toFixed(2)}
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
                          Taxes:
                        </Typography>
                        <Typography variant="body2">
                          {item.taxes?.length > 0
                            ? item.taxes.map((t: any) => t.tax.name).join(", ")
                            : "No taxes"}
                        </Typography>
                      </Stack>
                    </Stack>

                    <Stack
                      direction="row"
                      spacing={1}
                      mt={2}
                      pt={2}
                      borderTop={1}
                      borderColor="divider"
                    >
                      <Button
                        variant="outlined"
                        size="small"
                        fullWidth
                        startIcon={<EditIcon />}
                        onClick={() => handleEdit(item)}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="outlined"
                        color="error"
                        size="small"
                        fullWidth
                        startIcon={<DeleteIcon />}
                        onClick={() => handleDelete(item.id)}
                      >
                        Delete
                      </Button>
                    </Stack>
                  </CardContent>
                </Card>
              ))}

              {subMenuItems?.length === 0 && (
                <Card>
                  <CardContent>
                    <Typography
                      textAlign="center"
                      color="text.secondary"
                      py={4}
                    >
                      No sub-menu items yet. Create your first one!
                    </Typography>
                  </CardContent>
                </Card>
              )}
            </Stack>
          </>
        )}
      </Container>

      {/* Modal */}
      <Dialog
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          resetForm();
        }}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>
          {editingItem ? "Edit Sub-Menu Item" : "Create Sub-Menu Item"}
        </DialogTitle>
        <form onSubmit={handleSubmit}>
          <DialogContent>
            <Stack
              spacing={2.5}
              sx={{ mt: 1 }}
            >
              <TextField
                label="Name"
                required
                fullWidth
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
              />

              <TextField
                label="Description"
                fullWidth
                multiline
                rows={2}
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
              />

              <TextField
                label="Price"
                type="number"
                required
                fullWidth
                inputProps={{ step: "0.01", min: "0" }}
                value={formData.price}
                onChange={(e) =>
                  setFormData({ ...formData, price: e.target.value })
                }
              />

              <Box>
                <Typography
                  variant="body2"
                  fontWeight="500"
                  mb={1}
                >
                  Applicable Taxes
                </Typography>
                <Box
                  sx={{
                    maxHeight: 128,
                    overflowY: "auto",
                    border: 1,
                    borderColor: "divider",
                    borderRadius: 1,
                    p: 1.5,
                  }}
                >
                  {taxes?.map((tax: any) => (
                    <FormControlLabel
                      key={tax.id}
                      control={
                        <Checkbox
                          checked={formData.taxIds.includes(tax.id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setFormData({
                                ...formData,
                                taxIds: [...formData.taxIds, tax.id],
                              });
                            } else {
                              setFormData({
                                ...formData,
                                taxIds: formData.taxIds.filter(
                                  (id) => id !== tax.id,
                                ),
                              });
                            }
                          }}
                        />
                      }
                      label={
                        <Typography variant="body2">
                          {tax.name} ({tax.rate}%)
                          {tax.isInclusive ? " - Inclusive" : ""}
                        </Typography>
                      }
                    />
                  ))}
                  {(!taxes || taxes.length === 0) && (
                    <Typography
                      variant="body2"
                      color="text.secondary"
                    >
                      No taxes available
                    </Typography>
                  )}
                </Box>
              </Box>

              <FormControlLabel
                control={
                  <Checkbox
                    checked={formData.isAvailable}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        isAvailable: e.target.checked,
                      })
                    }
                  />
                }
                label="Available"
              />
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button
              onClick={() => {
                setModalOpen(false);
                resetForm();
              }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={createMutation.isPending || updateMutation.isPending}
            >
              {createMutation.isPending || updateMutation.isPending
                ? "Saving..."
                : editingItem
                  ? "Update"
                  : "Create"}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </>
  );
}
