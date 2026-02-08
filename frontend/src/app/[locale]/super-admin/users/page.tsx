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
  Stack,
  Chip,
  IconButton,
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
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Alert,
} from "@mui/material";
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
} from "@mui/icons-material";

export default function SuperAdminUsersPage() {
  const queryClient = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<any>(null);
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    name: "",
    role: "USER" as "USER" | "SUPER_ADMIN",
    restaurantId: "",
    isActive: true,
  });

  const { data: users } = useQuery({
    queryKey: ["super-admin-users"],
    queryFn: async () => {
      const response = await api.get("/super-admin/users");
      return response.data;
    },
  });

  const { data: restaurants } = useQuery({
    queryKey: ["super-admin-restaurants-list"],
    queryFn: async () => {
      const response = await api.get("/super-admin/restaurants");
      return response.data;
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      return await api.post("/super-admin/users", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["super-admin-users"] });
      resetForm();
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      return await api.patch(`/super-admin/users/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["super-admin-users"] });
      resetForm();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return await api.delete(`/super-admin/users/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["super-admin-users"] });
    },
  });

  const resetForm = () => {
    setFormData({
      email: "",
      password: "",
      name: "",
      role: "STAFF",
      restaurantId: "",
      isActive: true,
    });
    setEditingUser(null);
    setIsModalOpen(false);
  };

  const handleEdit = (user: any) => {
    setEditingUser(user);
    setFormData({
      email: user.email,
      password: "",
      name: user.name,
      role: user.role,
      restaurantId: user.restaurantId || "",
      isActive: user.isActive,
    });
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const submitData: any = {
      email: formData.email,
      name: formData.name,
      role: formData.role,
      restaurantId: formData.restaurantId,
      isActive: formData.isActive,
    };

    if (formData.password) {
      submitData.password = formData.password;
    }

    if (editingUser) {
      updateMutation.mutate({ id: editingUser.id, data: submitData });
    } else {
      createMutation.mutate({ ...submitData, password: formData.password });
    }
  };

  const handleDelete = (id: string, name: string) => {
    if (confirm(`Are you sure you want to delete user "${name}"?`)) {
      deleteMutation.mutate(id);
    }
  };

  return (
    <Container
      maxWidth="lg"
      sx={{ py: { xs: 2, sm: 3 } }}
    >
      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "stretch", sm: "center" }}
        spacing={2}
        sx={{ mb: { xs: 2, sm: 3 } }}
      >
        <Typography
          variant="h4"
          component="h1"
          fontWeight="bold"
        >
          All Users
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => setIsModalOpen(true)}
          sx={{ width: { xs: "100%", sm: "auto" } }}
        >
          Add User
        </Button>
      </Stack>

      {/* Mobile Card View */}
      <Box sx={{ display: { xs: "block", sm: "none" } }}>
        <Stack spacing={2}>
          {users?.map((user: any) => (
            <Card key={user.id}>
              <CardContent>
                <Box sx={{ mb: 2 }}>
                  <Typography
                    variant="h6"
                    fontWeight="600"
                    gutterBottom
                  >
                    {user.name}
                  </Typography>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                  >
                    {user.email}
                  </Typography>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ mt: 0.5 }}
                  >
                    {user.restaurant?.name || "No Restaurant"}
                  </Typography>
                </Box>
                <Stack
                  direction="row"
                  spacing={1}
                  sx={{ mb: 2 }}
                >
                  <Chip
                    label={user.role}
                    color="primary"
                    size="small"
                  />
                  <Chip
                    label={user.isActive ? "Active" : "Inactive"}
                    color={user.isActive ? "success" : "error"}
                    size="small"
                  />
                </Stack>
                <Stack
                  direction="row"
                  spacing={1}
                >
                  <Button
                    variant="outlined"
                    size="small"
                    fullWidth
                    startIcon={<EditIcon />}
                    onClick={() => handleEdit(user)}
                  >
                    Edit
                  </Button>
                  <IconButton
                    color="error"
                    onClick={() => handleDelete(user.id, user.name)}
                    size="small"
                  >
                    <DeleteIcon />
                  </IconButton>
                </Stack>
              </CardContent>
            </Card>
          ))}
        </Stack>
      </Box>

      {/* Desktop Table View */}
      <TableContainer
        component={Paper}
        sx={{ display: { xs: "none", sm: "block" } }}
      >
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Name</TableCell>
              <TableCell>Email</TableCell>
              <TableCell>Restaurant</TableCell>
              <TableCell>Role</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {users?.map((user: any) => (
              <TableRow
                key={user.id}
                hover
              >
                <TableCell>{user.name}</TableCell>
                <TableCell>{user.email}</TableCell>
                <TableCell>{user.restaurant?.name || "-"}</TableCell>
                <TableCell>
                  <Chip
                    label={user.role}
                    color="primary"
                    size="small"
                  />
                </TableCell>
                <TableCell>
                  <Chip
                    label={user.isActive ? "Active" : "Inactive"}
                    color={user.isActive ? "success" : "error"}
                    size="small"
                  />
                </TableCell>
                <TableCell>
                  <Stack
                    direction="row"
                    spacing={1}
                  >
                    <Button
                      size="small"
                      onClick={() => handleEdit(user)}
                    >
                      Edit
                    </Button>
                    <Button
                      size="small"
                      color="error"
                      onClick={() => handleDelete(user.id, user.name)}
                    >
                      Delete
                    </Button>
                  </Stack>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Modal */}
      <Dialog
        open={isModalOpen}
        onClose={resetForm}
        maxWidth="sm"
        fullWidth
        fullScreen={false}
      >
        <DialogTitle>{editingUser ? "Edit User" : "Add User"}</DialogTitle>
        <form onSubmit={handleSubmit}>
          <DialogContent>
            <Stack spacing={2.5}>
              <TextField
                label="Name"
                type="text"
                required
                fullWidth
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
              />

              <TextField
                label="Email"
                type="email"
                required
                fullWidth
                value={formData.email}
                onChange={(e) =>
                  setFormData({ ...formData, email: e.target.value })
                }
              />

              <TextField
                label={`Password ${editingUser ? "(leave blank to keep current)" : ""}`}
                type="password"
                required={!editingUser}
                fullWidth
                value={formData.password}
                onChange={(e) =>
                  setFormData({ ...formData, password: e.target.value })
                }
              />

              <FormControl
                fullWidth
                required
              >
                <InputLabel>Restaurant</InputLabel>
                <Select
                  value={formData.restaurantId}
                  label="Restaurant"
                  onChange={(e) =>
                    setFormData({ ...formData, restaurantId: e.target.value })
                  }
                >
                  <MenuItem value="">Select restaurant</MenuItem>
                  {restaurants?.map((r: any) => (
                    <MenuItem
                      key={r.id}
                      value={r.id}
                    >
                      {r.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <FormControl fullWidth>
                <InputLabel>Role</InputLabel>
                <Select
                  value={formData.role}
                  label="Role"
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      role: e.target.value as any,
                    })
                  }
                >
                  <MenuItem value="USER">User</MenuItem>
                  <MenuItem value="SUPER_ADMIN">Super Admin</MenuItem>
                </Select>
              </FormControl>

              {formData.role !== "SUPER_ADMIN" && (
                <Alert severity="info">
                  Assign specific permissions after creation to control user
                  access. Super Admins have all permissions automatically.
                </Alert>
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
                label="Active"
              />
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={resetForm}>Cancel</Button>
            <Button
              type="submit"
              variant="contained"
            >
              {editingUser ? "Update" : "Create"}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </Container>
  );
}
