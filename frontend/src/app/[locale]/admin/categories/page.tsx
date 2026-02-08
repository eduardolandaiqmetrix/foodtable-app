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
  Stack,
  Alert,
  IconButton,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import DragIndicatorIcon from "@mui/icons-material/DragIndicator";

export default function AdminCategoriesPage() {
  const queryClient = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<any>(null);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    displayOrder: "",
    isActive: true,
  });

  const { data: categories } = useQuery({
    queryKey: ["admin-categories"],
    queryFn: async () => {
      const response = await api.get("/admin/categories");
      return response.data;
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      return await api.post("/admin/categories", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-categories"] });
      resetForm();
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      return await api.patch(`/admin/categories/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-categories"] });
      resetForm();
    },
  });

  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      displayOrder: "",
      isActive: true,
    });
    setEditingCategory(null);
    setIsModalOpen(false);
  };

  const handleEdit = (category: any) => {
    setEditingCategory(category);
    setFormData({
      name: category.name,
      description: category.description || "",
      displayOrder: category.displayOrder?.toString() || "",
      isActive: category.isActive,
    });
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const submitData = {
      name: formData.name,
      description: formData.description || null,
      displayOrder: formData.displayOrder
        ? parseInt(formData.displayOrder)
        : editingCategory
          ? editingCategory.displayOrder
          : categories
            ? Math.max(...categories.map((c: any) => c.displayOrder), 0) + 1
            : 0,
      isActive: formData.isActive,
    };

    if (editingCategory) {
      updateMutation.mutate({ id: editingCategory.id, data: submitData });
    } else {
      createMutation.mutate(submitData);
    }
  };

  const handleDragStart = (index: number) => {
    setDraggedIndex(index);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = async (dropIndex: number) => {
    if (draggedIndex === null || draggedIndex === dropIndex) {
      setDraggedIndex(null);
      return;
    }

    const reorderedCategories = [...sortedCategories];
    const [draggedItem] = reorderedCategories.splice(draggedIndex, 1);
    reorderedCategories.splice(dropIndex, 0, draggedItem);

    // Update display order for all affected categories
    const updates = reorderedCategories.map((cat, idx) => ({
      id: cat.id,
      displayOrder: idx,
    }));

    try {
      // Update all categories with new display orders
      await Promise.all(
        updates.map((update) =>
          api.patch(`/admin/categories/${update.id}`, {
            displayOrder: update.displayOrder,
          }),
        ),
      );

      queryClient.invalidateQueries({ queryKey: ["admin-categories"] });
    } catch (error) {
      console.error("Failed to reorder categories:", error);
    }

    setDraggedIndex(null);
  };

  // Sort categories by display order
  const sortedCategories = categories
    ? [...categories].sort((a, b) => a.displayOrder - b.displayOrder)
    : [];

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
            Menu Categories
          </Typography>
          <Typography
            variant="body2"
            color="text.secondary"
            mt={0.5}
          >
            Organize your menu items into categories
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => setIsModalOpen(true)}
          fullWidth
          sx={{ display: { xs: "flex", sm: "inline-flex" } }}
        >
          Add Category
        </Button>
      </Stack>

      <Stack spacing={2}>
        {sortedCategories.map((category: any, index: number) => (
          <Card
            key={category.id}
            draggable
            onDragStart={() => handleDragStart(index)}
            onDragOver={handleDragOver}
            onDrop={() => handleDrop(index)}
            sx={{
              cursor: "move",
              opacity: draggedIndex === index ? 0.5 : 1,
              transition: "opacity 0.2s",
            }}
          >
            <CardContent>
              <Stack
                direction="row"
                spacing={2}
                alignItems="flex-start"
              >
                <IconButton
                  size="small"
                  sx={{ cursor: "grab", mt: 0.5 }}
                >
                  <DragIndicatorIcon />
                </IconButton>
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
                      {category.name}
                    </Typography>
                    <Chip
                      label={category.isActive ? "Active" : "Inactive"}
                      color={category.isActive ? "success" : "error"}
                      size="small"
                    />
                  </Stack>
                  {category.description && (
                    <Typography
                      variant="body2"
                      color="text.secondary"
                      sx={{ mb: 0.5 }}
                    >
                      {category.description}
                    </Typography>
                  )}
                  <Typography
                    variant="caption"
                    color="text.secondary"
                  >
                    {category.menuItems?.length || 0} items • Display order:{" "}
                    {category.displayOrder}
                  </Typography>
                </Box>
                <Button
                  size="small"
                  startIcon={<EditIcon />}
                  onClick={() => handleEdit(category)}
                >
                  Edit
                </Button>
              </Stack>
            </CardContent>
          </Card>
        ))}

        {sortedCategories.length === 0 && (
          <Card>
            <CardContent sx={{ textAlign: "center", py: 6 }}>
              <Typography
                color="text.secondary"
                mb={2}
              >
                No categories yet
              </Typography>
              <Button
                variant="text"
                onClick={() => setIsModalOpen(true)}
              >
                Create your first category
              </Button>
            </CardContent>
          </Card>
        )}
      </Stack>

      <Dialog
        open={isModalOpen}
        onClose={resetForm}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>
          {editingCategory ? "Edit Category" : "Add Category"}
        </DialogTitle>
        <DialogContent>
          <Stack
            spacing={3}
            sx={{ mt: 2 }}
          >
            <TextField
              label="Category Name"
              required
              fullWidth
              value={formData.name}
              onChange={(e) =>
                setFormData({ ...formData, name: e.target.value })
              }
              placeholder="e.g., Appetizers, Main Courses, Desserts"
            />

            <TextField
              label="Description"
              fullWidth
              multiline
              rows={3}
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              placeholder="Brief description of this category"
              helperText="Optional description shown to customers"
            />

            {editingCategory && (
              <TextField
                label="Display Order"
                type="number"
                fullWidth
                value={formData.displayOrder}
                onChange={(e) =>
                  setFormData({ ...formData, displayOrder: e.target.value })
                }
                disabled
                helperText="Drag and drop categories to reorder"
                inputProps={{ min: 0 }}
              />
            )}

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
                    Show this category to customers
                  </Typography>
                </Box>
              }
            />

            {createMutation.isError && (
              <Alert severity="error">
                Failed to create category. Please try again.
              </Alert>
            )}

            {updateMutation.isError && (
              <Alert severity="error">
                Failed to update category. Please try again.
              </Alert>
            )}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={resetForm}>Cancel</Button>
          <Button
            variant="contained"
            onClick={handleSubmit}
            disabled={!formData.name}
          >
            {editingCategory ? "Update" : "Create"}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}
