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
  CardMedia,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Checkbox,
  FormControlLabel,
  Chip,
  Stack,
  Grid,
  CircularProgress,
  Autocomplete,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import FlashOnIcon from "@mui/icons-material/FlashOn";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import ScheduleIcon from "@mui/icons-material/Schedule";
import StarIcon from "@mui/icons-material/Star";

export default function AdminMenuPage() {
  const queryClient = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    categoryId: "",
    price: "",
    stockQuantity: "",
    imageUrl: "",
    isAvailable: true,
    isFeatured: false,
    preparationSpeed: "",
    taxIds: [] as string[],
    subMenuItemIds: [] as string[],
    typeIds: [] as string[],
  });
  const [uploadingImage, setUploadingImage] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);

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

  const { data: taxes } = useQuery({
    queryKey: ["admin-taxes"],
    queryFn: async () => {
      const response = await api.get("/admin/taxes");
      return response.data;
    },
  });

  const { data: subMenuItems } = useQuery({
    queryKey: ["sub-menu-items"],
    queryFn: async () => {
      const response = await api.get("/admin/sub-menu-items");
      return response.data;
    },
  });

  const { data: menuItemTypes } = useQuery({
    queryKey: ["menu-item-types"],
    queryFn: async () => {
      const response = await api.get("/admin/menu-item-types");
      return response.data;
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      return await api.post("/admin/menu-items", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-menu-items"] });
      resetForm();
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      return await api.patch(`/admin/menu-items/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-menu-items"] });
      resetForm();
    },
  });

  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      categoryId: "",
      price: "",
      stockQuantity: "",
      imageUrl: "",
      isAvailable: true,
      isFeatured: false,
      preparationSpeed: "",
      taxIds: [],
      subMenuItemIds: [],
      typeIds: [],
    });
    setEditingItem(null);
    setIsModalOpen(false);
    setImageFile(null);
  };

  const handleEdit = (item: any) => {
    setEditingItem(item);
    setFormData({
      name: item.name,
      description: item.description || "",
      categoryId: item.categoryId,
      price: item.price.toString(),
      stockQuantity: item.stockQuantity?.toString() || "",
      imageUrl: item.imageUrl || "",
      isAvailable: item.isAvailable,
      isFeatured: item.isFeatured || false,
      preparationSpeed: item.preparationSpeed || "",
      taxIds: item.taxes?.map((t: any) => t.taxId) || [],
      subMenuItemIds: item.subMenuItems?.map((s: any) => s.subMenuItemId) || [],
      typeIds: item.types?.map((t: any) => t.typeId) || [],
    });
    setImageFile(null);
    setIsModalOpen(true);
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setImageFile(e.target.files[0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    let imageUrl = formData.imageUrl;

    // Upload image if a new file was selected
    if (imageFile) {
      setUploadingImage(true);
      try {
        const formDataImage = new FormData();
        formDataImage.append("image", imageFile);

        const uploadResponse = await api.post(
          "/upload/menu-item",
          formDataImage,
          {
            headers: { "Content-Type": "multipart/form-data" },
          },
        );

        imageUrl = uploadResponse.data.imageUrl;
      } catch (error) {
        console.error("Image upload failed:", error);
        alert("Image upload failed. Continuing without image.");
      } finally {
        setUploadingImage(false);
      }
    }

    const submitData = {
      ...formData,
      imageUrl,
      price: parseFloat(formData.price),
      stockQuantity: formData.stockQuantity
        ? parseInt(formData.stockQuantity)
        : null,
      preparationSpeed: formData.preparationSpeed || null,
    };

    try {
      let menuItemId: string;

      if (editingItem) {
        const response = await updateMutation.mutateAsync({
          id: editingItem.id,
          data: submitData,
        });
        menuItemId = editingItem.id;
      } else {
        const response = await createMutation.mutateAsync(submitData);
        menuItemId = response.data.id;
      }

      // Update menu item types
      await api.patch(`/admin/menu-items/${menuItemId}/types`, {
        typeIds: formData.typeIds,
      });

      queryClient.invalidateQueries({ queryKey: ["admin-menu-items"] });
      resetForm();
    } catch (error) {
      console.error("Failed to save menu item:", error);
      alert("Failed to save menu item. Please try again.");
    }
  };

  const handleTaxToggle = (taxId: string) => {
    setFormData((prev) => ({
      ...prev,
      taxIds: prev.taxIds.includes(taxId)
        ? prev.taxIds.filter((id) => id !== taxId)
        : [...prev.taxIds, taxId],
    }));
  };

  return (
    <Container
      maxWidth="xl"
      sx={{ py: 3 }}
    >
      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "stretch", sm: "center" }}
        mb={3}
        spacing={2}
      >
        <Typography
          variant="h4"
          component="h1"
          fontWeight="bold"
        >
          Menu Items
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => setIsModalOpen(true)}
          sx={{ width: { xs: "100%", sm: "auto" } }}
        >
          Add Menu Item
        </Button>
      </Stack>

      <Stack spacing={2}>
        {menuItems?.map((item: any) => (
          <Card key={item.id}>
            <CardContent>
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: {
                    xs: "1fr",
                    sm: item.imageUrl ? "auto 1fr auto" : "1fr auto",
                  },
                  gap: 2,
                  alignItems: "center",
                }}
              >
                {item.imageUrl && (
                  <Box>
                    <CardMedia
                      component="img"
                      image={
                        item.imageUrl.startsWith("/")
                          ? `http://localhost:4000${item.imageUrl}`
                          : item.imageUrl
                      }
                      alt={item.name}
                      sx={{
                        width: { xs: "100%", sm: 96 },
                        height: 96,
                        borderRadius: 1,
                        objectFit: "cover",
                      }}
                    />
                  </Box>
                )}
                <Box>
                  <Stack spacing={1}>
                    <Stack
                      direction="row"
                      spacing={1}
                      flexWrap="wrap"
                      alignItems="center"
                    >
                      <Typography
                        variant="h6"
                        component="h3"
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
                              ? "Fast"
                              : item.preparationSpeed === "MEDIUM"
                                ? "Medium"
                                : "Slow"
                          }
                          color={
                            item.preparationSpeed === "FAST"
                              ? "success"
                              : item.preparationSpeed === "MEDIUM"
                                ? "warning"
                                : "default"
                          }
                        />
                      )}
                      <Chip
                        size="small"
                        label={item.isAvailable ? "Available" : "Unavailable"}
                        color={item.isAvailable ? "success" : "error"}
                      />
                      {item.isFeatured && (
                        <Chip
                          size="small"
                          icon={<StarIcon />}
                          label="Featured"
                          color="warning"
                        />
                      )}
                    </Stack>
                    <Typography
                      variant="body2"
                      color="text.secondary"
                      sx={{
                        display: "-webkit-box",
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: "vertical",
                        overflow: "hidden",
                      }}
                    >
                      {item.description}
                    </Typography>
                    <Typography
                      variant="caption"
                      color="text.secondary"
                    >
                      Category: {item.category?.name} | Stock:{" "}
                      {item.stockQuantity ?? "Unlimited"}
                    </Typography>
                  </Stack>
                </Box>
                <Box>
                  <Stack
                    direction={{ xs: "row", sm: "column" }}
                    justifyContent="space-between"
                    alignItems={{ xs: "center", sm: "flex-end" }}
                    spacing={1}
                  >
                    <Typography
                      variant="h6"
                      color="primary"
                      fontWeight="bold"
                    >
                      ${Number(item.price).toFixed(2)}
                    </Typography>
                    <Button
                      size="small"
                      startIcon={<EditIcon />}
                      onClick={() => handleEdit(item)}
                    >
                      Edit
                    </Button>
                  </Stack>
                </Box>
              </Box>
            </CardContent>
          </Card>
        ))}
      </Stack>

      {/* Modal */}
      <Dialog
        open={isModalOpen}
        onClose={resetForm}
        maxWidth="md"
        fullWidth
        PaperProps={{ sx: { maxHeight: "90vh" } }}
      >
        <DialogTitle>
          {editingItem ? "Edit Menu Item" : "Add Menu Item"}
        </DialogTitle>

        <DialogContent>
          <Box
            component="form"
            id="menu-form"
            onSubmit={handleSubmit}
            sx={{ mt: 1 }}
          >
            <Stack spacing={3}>
              <TextField
                fullWidth
                required
                label="Name"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
              />

              <TextField
                fullWidth
                multiline
                rows={3}
                label="Description"
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
              />

              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)" },
                  gap: 2,
                }}
              >
                <FormControl
                  fullWidth
                  required
                >
                  <InputLabel>Category</InputLabel>
                  <Select
                    value={formData.categoryId}
                    label="Category"
                    onChange={(e) =>
                      setFormData({ ...formData, categoryId: e.target.value })
                    }
                  >
                    {categories?.map((cat: any) => (
                      <MenuItem
                        key={cat.id}
                        value={cat.id}
                      >
                        {cat.name}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>

                <TextField
                  fullWidth
                  required
                  type="number"
                  label="Price"
                  inputProps={{ step: "0.01" }}
                  value={formData.price}
                  onChange={(e) =>
                    setFormData({ ...formData, price: e.target.value })
                  }
                />
              </Box>

              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)" },
                  gap: 2,
                }}
              >
                <TextField
                  fullWidth
                  type="number"
                  label="Stock Quantity"
                  placeholder="Leave empty for unlimited"
                  value={formData.stockQuantity}
                  onChange={(e) =>
                    setFormData({ ...formData, stockQuantity: e.target.value })
                  }
                />

                <FormControl fullWidth>
                  <InputLabel>Preparation Speed</InputLabel>
                  <Select
                    value={formData.preparationSpeed}
                    label="Preparation Speed"
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        preparationSpeed: e.target.value,
                      })
                    }
                  >
                    <MenuItem value="">None</MenuItem>
                    <MenuItem value="FAST">⚡ Fast</MenuItem>
                    <MenuItem value="MEDIUM">⏱️ Medium</MenuItem>
                    <MenuItem value="SLOW">🕐 Slow</MenuItem>
                  </Select>
                </FormControl>
              </Box>

              <TextField
                fullWidth
                label="Image URL"
                value={formData.imageUrl}
                onChange={(e) =>
                  setFormData({ ...formData, imageUrl: e.target.value })
                }
              />

              <Box>
                <Typography
                  variant="body2"
                  gutterBottom
                >
                  Upload Image
                </Typography>
                {formData.imageUrl && !imageFile && (
                  <Box mb={2}>
                    <img
                      src={
                        formData.imageUrl.startsWith("/")
                          ? `http://localhost:4000${formData.imageUrl}`
                          : formData.imageUrl
                      }
                      alt="Current"
                      style={{
                        height: 128,
                        width: "auto",
                        borderRadius: 8,
                        objectFit: "cover",
                      }}
                    />
                  </Box>
                )}
                {imageFile && (
                  <Box mb={2}>
                    <img
                      src={URL.createObjectURL(imageFile)}
                      alt="Preview"
                      style={{
                        height: 128,
                        width: "auto",
                        borderRadius: 8,
                        objectFit: "cover",
                      }}
                    />
                  </Box>
                )}
                <Button
                  variant="outlined"
                  component="label"
                  fullWidth
                >
                  Choose File
                  <input
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={handleImageSelect}
                  />
                </Button>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  display="block"
                  mt={1}
                >
                  Upload a new image or leave empty to keep current
                </Typography>
              </Box>

              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)" },
                  gap: 2,
                }}
              >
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
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={formData.isFeatured}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          isFeatured: e.target.checked,
                        })
                      }
                    />
                  }
                  label="⭐ Featured Item"
                />
              </Box>

              <Box>
                <Typography
                  variant="subtitle2"
                  gutterBottom
                >
                  Taxes
                </Typography>
                <Stack spacing={1}>
                  {taxes?.map((tax: any) => (
                    <FormControlLabel
                      key={tax.id}
                      control={
                        <Checkbox
                          checked={formData.taxIds.includes(tax.id)}
                          onChange={() => handleTaxToggle(tax.id)}
                        />
                      }
                      label={
                        <>
                          {tax.name} ({tax.rate}%)
                          {tax.isInclusive && (
                            <Typography
                              component="span"
                              variant="caption"
                              color="text.secondary"
                              ml={1}
                            >
                              (Inclusive)
                            </Typography>
                          )}
                        </>
                      }
                    />
                  ))}
                </Stack>
              </Box>

              <Box>
                <Typography
                  variant="subtitle2"
                  gutterBottom
                >
                  Available Add-ons (Sub-Items)
                </Typography>
                <Box
                  sx={{
                    maxHeight: 192,
                    overflow: "auto",
                    border: 1,
                    borderColor: "divider",
                    borderRadius: 1,
                    p: 2,
                    bgcolor: "grey.50",
                  }}
                >
                  {subMenuItems && subMenuItems.length > 0 ? (
                    <Stack spacing={1}>
                      {subMenuItems.map((subItem: any) => (
                        <FormControlLabel
                          key={subItem.id}
                          control={
                            <Checkbox
                              checked={formData.subMenuItemIds.includes(
                                subItem.id,
                              )}
                              onChange={() => {
                                setFormData((prev) => ({
                                  ...prev,
                                  subMenuItemIds: prev.subMenuItemIds.includes(
                                    subItem.id,
                                  )
                                    ? prev.subMenuItemIds.filter(
                                        (id) => id !== subItem.id,
                                      )
                                    : [...prev.subMenuItemIds, subItem.id],
                                }));
                              }}
                            />
                          }
                          label={
                            <>
                              {subItem.name} (+$
                              {Number(subItem.price).toFixed(2)})
                              {!subItem.isAvailable && (
                                <Typography
                                  component="span"
                                  variant="caption"
                                  color="error"
                                  ml={1}
                                >
                                  (Unavailable)
                                </Typography>
                              )}
                            </>
                          }
                        />
                      ))}
                    </Stack>
                  ) : (
                    <Typography
                      variant="body2"
                      color="text.secondary"
                    >
                      No sub-items available.{" "}
                      <a
                        href="/admin/sub-items"
                        style={{ color: "inherit" }}
                      >
                        Create them here
                      </a>
                      .
                    </Typography>
                  )}
                </Box>
              </Box>

              <Box>
                <Typography
                  variant="subtitle2"
                  gutterBottom
                >
                  Menu Types
                </Typography>
                <Autocomplete
                  multiple
                  options={menuItemTypes || []}
                  getOptionLabel={(option) => option.label}
                  value={
                    menuItemTypes?.filter((type: any) =>
                      formData.typeIds.includes(type.id),
                    ) || []
                  }
                  onChange={(_, newValue) => {
                    setFormData({
                      ...formData,
                      typeIds: newValue.map((type: any) => type.id),
                    });
                  }}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      placeholder="Select types (e.g., Vegan, Alcoholic)"
                    />
                  )}
                  renderTags={(value, getTagProps) =>
                    value.map((option: any, index) => (
                      <Chip
                        {...getTagProps({ index })}
                        key={option.id}
                        label={option.label}
                        sx={{
                          bgcolor: option.color || "#e0e0e0",
                          color: "#fff",
                        }}
                      />
                    ))
                  }
                  renderOption={(props, option: any) => (
                    <Box
                      component="li"
                      {...props}
                    >
                      <Chip
                        label={option.label}
                        size="small"
                        sx={{
                          bgcolor: option.color || "#e0e0e0",
                          color: "#fff",
                          mr: 1,
                        }}
                      />
                      {option.name}
                    </Box>
                  )}
                />
                <Typography
                  variant="caption"
                  color="text.secondary"
                  display="block"
                  mt={1}
                >
                  Select dietary preferences, drink types, or other
                  classifications
                </Typography>
              </Box>
            </Stack>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={resetForm}>Cancel</Button>
          <Button
            type="submit"
            form="menu-form"
            variant="contained"
            disabled={uploadingImage}
            startIcon={uploadingImage && <CircularProgress size={20} />}
          >
            {uploadingImage
              ? "Uploading..."
              : editingItem
                ? "Update"
                : "Create"}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}
