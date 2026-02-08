"use client";

import { useState, useEffect } from "react";
import { useAuthStore } from "@/store/authStore";
import api from "@/lib/api";
import {
  Box,
  Container,
  Typography,
  Button,
  Card,
  CardContent,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Stack,
  Chip,
  IconButton,
  Alert,
  CircularProgress,
  Autocomplete,
} from "@mui/material";
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
} from "@mui/icons-material";

interface MenuItemType {
  id: string;
  name: string;
  label: string;
  color: string;
}

export default function MenuTypesPage() {
  const token = useAuthStore((state) => state.token);
  const [types, setTypes] = useState<MenuItemType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [openDialog, setOpenDialog] = useState(false);
  const [editingType, setEditingType] = useState<MenuItemType | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    label: "",
    color: "#3b82f6",
  });

  useEffect(() => {
    fetchTypes();
  }, []);

  const fetchTypes = async () => {
    try {
      setLoading(true);
      const response = await api.get("/admin/menu-item-types", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setTypes(response.data);
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to load menu types");
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDialog = (type?: MenuItemType) => {
    if (type) {
      setEditingType(type);
      setFormData({
        name: type.name,
        label: type.label,
        color: type.color,
      });
    } else {
      setEditingType(null);
      setFormData({
        name: "",
        label: "",
        color: "#3b82f6",
      });
    }
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setEditingType(null);
    setError("");
  };

  const handleSubmit = async () => {
    try {
      setError("");
      if (editingType) {
        await api.patch(
          `/admin/menu-item-types/${editingType.id}`,
          {
            label: formData.label,
            color: formData.color,
          },
          { headers: { Authorization: `Bearer ${token}` } },
        );
        setSuccess("Menu type updated successfully");
      } else {
        await api.post("/admin/menu-item-types", formData, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setSuccess("Menu type created successfully");
      }
      handleCloseDialog();
      fetchTypes();
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to save menu type");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this menu type?")) return;

    try {
      await api.delete(`/admin/menu-item-types/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setSuccess("Menu type deleted successfully");
      fetchTypes();
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to delete menu type");
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", p: 4 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Container
      maxWidth="lg"
      sx={{ py: 4 }}
    >
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="center"
        mb={3}
      >
        <Typography
          variant="h4"
          fontWeight="bold"
        >
          Menu Item Types
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => handleOpenDialog()}
          sx={{
            bgcolor: "warning.main",
            "&:hover": { bgcolor: "warning.dark" },
          }}
        >
          Add Type
        </Button>
      </Stack>

      {error && (
        <Alert
          severity="error"
          onClose={() => setError("")}
          sx={{ mb: 2 }}
        >
          {error}
        </Alert>
      )}

      {success && (
        <Alert
          severity="success"
          onClose={() => setSuccess("")}
          sx={{ mb: 2 }}
        >
          {success}
        </Alert>
      )}

      <Typography
        variant="body2"
        color="text.secondary"
        mb={3}
      >
        Create tags to categorize your menu items (e.g., Vegan, Alcoholic,
        Spicy). These will be displayed on the customer menu.
      </Typography>

      <Box
        sx={{
          display: "grid",
          gap: 2,
          gridTemplateColumns: {
            xs: "1fr",
            md: "repeat(2, 1fr)",
            lg: "repeat(3, 1fr)",
          },
        }}
      >
        {types.map((type) => (
          <Card key={type.id}>
            <CardContent>
              <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="flex-start"
                mb={2}
              >
                <Chip
                  label={type.label}
                  sx={{
                    bgcolor: type.color,
                    color: "white",
                    fontWeight: "bold",
                  }}
                />
                <Stack
                  direction="row"
                  spacing={0.5}
                >
                  <IconButton
                    size="small"
                    onClick={() => handleOpenDialog(type)}
                  >
                    <EditIcon fontSize="small" />
                  </IconButton>
                  <IconButton
                    size="small"
                    color="error"
                    onClick={() => handleDelete(type.id)}
                  >
                    <DeleteIcon fontSize="small" />
                  </IconButton>
                </Stack>
              </Stack>
              <Typography
                variant="caption"
                color="text.secondary"
              >
                Internal Name: {type.name}
              </Typography>
            </CardContent>
          </Card>
        ))}
      </Box>

      {types.length === 0 && (
        <Card>
          <CardContent>
            <Typography
              color="text.secondary"
              textAlign="center"
            >
              No menu types yet. Click "Add Type" to create one.
            </Typography>
          </CardContent>
        </Card>
      )}

      {/* Add/Edit Dialog */}
      <Dialog
        open={openDialog}
        onClose={handleCloseDialog}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>
          {editingType ? "Edit Menu Type" : "Add Menu Type"}
        </DialogTitle>
        <DialogContent>
          <Stack
            spacing={2}
            sx={{ mt: 1 }}
          >
            <TextField
              label="Internal Name"
              value={formData.name}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  name: e.target.value.toLowerCase().replace(/\s+/g, "-"),
                })
              }
              placeholder="e.g., vegan, alcoholic, spicy"
              disabled={!!editingType}
              helperText={
                editingType
                  ? "Cannot change internal name"
                  : "Used internally (lowercase, no spaces)"
              }
              fullWidth
            />
            <TextField
              label="Display Label"
              value={formData.label}
              onChange={(e) =>
                setFormData({ ...formData, label: e.target.value })
              }
              placeholder="e.g., Vegan, Alcoholic, Spicy"
              fullWidth
              required
            />
            <Box>
              <Typography
                variant="body2"
                mb={1}
                fontWeight="medium"
              >
                Color <span style={{ color: "red" }}>*</span>
              </Typography>
              <input
                type="color"
                value={formData.color}
                onChange={(e) =>
                  setFormData({ ...formData, color: e.target.value })
                }
                style={{
                  width: "100%",
                  height: "50px",
                  cursor: "pointer",
                  border: "1px solid #ddd",
                  borderRadius: "4px",
                }}
                required
              />
            </Box>
            <Box sx={{ p: 2, bgcolor: "grey.100", borderRadius: 1 }}>
              <Typography
                variant="caption"
                mb={1}
                display="block"
              >
                Preview:
              </Typography>
              <Chip
                label={formData.label || "Label"}
                sx={{
                  bgcolor: formData.color,
                  color: "white",
                  fontWeight: "bold",
                }}
              />
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog}>Cancel</Button>
          <Button
            onClick={handleSubmit}
            variant="contained"
            disabled={
              !formData.label ||
              !formData.color ||
              (!editingType && !formData.name)
            }
          >
            {editingType ? "Update" : "Create"}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}
