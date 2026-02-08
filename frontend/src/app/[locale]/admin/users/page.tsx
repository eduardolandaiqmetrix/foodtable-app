"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import { useState } from "react";
import GooglePlacesAutocomplete, {
  AddressDetails,
} from "@/components/GooglePlacesAutocomplete";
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
  Switch,
  FormControlLabel,
  IconButton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Avatar,
  Alert,
} from "@mui/material";
import {
  Add as AddIcon,
  Edit as EditIcon,
  PhotoCamera as PhotoCameraIcon,
} from "@mui/icons-material";

export default function AdminUsersPage() {
  const queryClient = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<any>(null);
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    name: "",
    middleName: "",
    lastName: "",
    phoneNumber: "",
    address: "",
    addressLine1: "",
    addressLine2: "",
    city: "",
    state: "",
    country: "",
    postalCode: "",
    latitude: null as number | null,
    longitude: null as number | null,
    profileImage: "",
    role: "USER" as "USER",
    isActive: true,
  });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>("");

  const { data: users } = useQuery({
    queryKey: ["admin-users"],
    queryFn: async () => {
      const response = await api.get("/admin/users");
      return response.data;
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      return await api.post("/admin/users", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
      resetForm();
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      return await api.patch(`/admin/users/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
      resetForm();
    },
  });

  const resetForm = () => {
    setFormData({
      email: "",
      password: "",
      name: "",
      middleName: "",
      lastName: "",
      phoneNumber: "",
      address: "",
      addressLine1: "",
      addressLine2: "",
      city: "",
      state: "",
      country: "",
      postalCode: "",
      latitude: null,
      longitude: null,
      profileImage: "",
      role: "USER" as "USER",
      isActive: true,
    });
    setImageFile(null);
    setImagePreview("");
    setEditingUser(null);
    setIsModalOpen(false);
  };

  const handleEdit = (user: any) => {
    setEditingUser(user);
    setFormData({
      email: user.email,
      password: "",
      name: user.name,
      middleName: user.middleName || "",
      lastName: user.lastName || "",
      phoneNumber: user.phoneNumber || "",
      address: user.address || "",
      addressLine1: user.addressLine1 || "",
      addressLine2: user.addressLine2 || "",
      city: user.city || "",
      state: user.state || "",
      country: user.country || "",
      postalCode: user.postalCode || "",
      latitude: user.latitude || null,
      longitude: user.longitude || null,
      profileImage: user.profileImage || "",
      role: user.role,
      isActive: user.isActive,
    });
    setImagePreview(user.profileImage || "");
    setIsModalOpen(true);
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const submitData: any = {
      email: formData.email,
      name: formData.name,
      middleName: formData.middleName,
      lastName: formData.lastName,
      phoneNumber: formData.phoneNumber,
      address: formData.address,
      addressLine1: formData.addressLine1,
      addressLine2: formData.addressLine2,
      city: formData.city,
      state: formData.state,
      country: formData.country,
      postalCode: formData.postalCode,
      latitude: formData.latitude,
      longitude: formData.longitude,
      role: formData.role,
      isActive: formData.isActive,
    };

    if (formData.password) {
      submitData.password = formData.password;
    }

    // Handle image upload
    if (imageFile) {
      const formDataImg = new FormData();
      formDataImg.append("file", imageFile);
      try {
        const uploadResponse = await api.post("/upload", formDataImg, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        submitData.profileImage = uploadResponse.data.url;
      } catch (error) {
        console.error("Image upload failed:", error);
      }
    }

    if (editingUser) {
      updateMutation.mutate({ id: editingUser.id, data: submitData });
    } else {
      createMutation.mutate({ ...submitData, password: formData.password });
    }
  };

  const handleToggleActive = (user: any) => {
    updateMutation.mutate({
      id: user.id,
      data: { isActive: !user.isActive },
    });
  };

  return (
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
        <Typography
          variant="h4"
          component="h1"
          fontWeight="bold"
        >
          Restaurant Users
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
      <Stack
        spacing={2}
        sx={{ display: { xs: "flex", sm: "none" } }}
      >
        {users?.map((user: any) => (
          <Card key={user.id}>
            <CardContent>
              <Stack
                direction="row"
                spacing={2}
                alignItems="center"
                mb={2}
              >
                <Avatar
                  src={user.profileImage}
                  sx={{ width: 56, height: 56 }}
                >
                  {user.name?.charAt(0)}
                </Avatar>
                <Box sx={{ flexGrow: 1 }}>
                  <Typography
                    variant="subtitle1"
                    fontWeight="600"
                  >
                    {[user.name, user.middleName, user.lastName]
                      .filter(Boolean)
                      .join(" ")}
                  </Typography>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                  >
                    {user.email}
                  </Typography>
                  {user.phoneNumber && (
                    <Typography
                      variant="body2"
                      color="text.secondary"
                    >
                      {user.phoneNumber}
                    </Typography>
                  )}
                </Box>
              </Stack>
              <Stack
                direction="row"
                spacing={1}
                mb={2}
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
                <Button
                  variant="outlined"
                  color={user.isActive ? "error" : "success"}
                  size="small"
                  onClick={() => handleToggleActive(user)}
                >
                  {user.isActive ? "Disable" : "Enable"}
                </Button>
              </Stack>
            </CardContent>
          </Card>
        ))}
      </Stack>

      {/* Desktop Table View */}
      <TableContainer
        component={Paper}
        sx={{ display: { xs: "none", sm: "block" } }}
      >
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>User</TableCell>
              <TableCell>Contact</TableCell>
              <TableCell>Role</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Created</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {users?.map((user: any) => (
              <TableRow
                key={user.id}
                hover
              >
                <TableCell>
                  <Stack
                    direction="row"
                    spacing={2}
                    alignItems="center"
                  >
                    <Avatar
                      src={user.profileImage}
                      sx={{ width: 40, height: 40 }}
                    >
                      {user.name?.charAt(0)}
                    </Avatar>
                    <Typography fontWeight="500">
                      {[user.name, user.middleName, user.lastName]
                        .filter(Boolean)
                        .join(" ")}
                    </Typography>
                  </Stack>
                </TableCell>
                <TableCell>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                  >
                    {user.email}
                  </Typography>
                  {user.phoneNumber && (
                    <Typography
                      variant="body2"
                      color="text.secondary"
                    >
                      {user.phoneNumber}
                    </Typography>
                  )}
                </TableCell>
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
                  <Typography
                    variant="body2"
                    color="text.secondary"
                  >
                    {new Date(user.createdAt).toLocaleDateString()}
                  </Typography>
                </TableCell>
                <TableCell align="right">
                  <IconButton
                    size="small"
                    color="primary"
                    onClick={() => handleEdit(user)}
                  >
                    <EditIcon />
                  </IconButton>
                  <Button
                    size="small"
                    color={user.isActive ? "error" : "success"}
                    onClick={() => handleToggleActive(user)}
                  >
                    {user.isActive ? "Disable" : "Enable"}
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {users?.length === 0 && (
        <Card>
          <CardContent>
            <Typography
              textAlign="center"
              color="text.secondary"
              py={6}
            >
              No users yet. Create one to get started!
            </Typography>
          </CardContent>
        </Card>
      )}

      {/* Modal */}
      <Dialog
        open={isModalOpen}
        onClose={resetForm}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>{editingUser ? "Edit User" : "Add User"}</DialogTitle>
        <form onSubmit={handleSubmit}>
          <DialogContent>
            <Stack
              spacing={2.5}
              sx={{ mt: 1 }}
            >
              {/* Profile Image Upload */}
              <Box sx={{ textAlign: "center" }}>
                <Avatar
                  src={imagePreview || formData.profileImage}
                  sx={{ width: 100, height: 100, mx: "auto", mb: 2 }}
                >
                  {formData.name?.charAt(0)}
                </Avatar>
                <Button
                  component="label"
                  variant="outlined"
                  startIcon={<PhotoCameraIcon />}
                  size="small"
                >
                  Upload Photo
                  <input
                    type="file"
                    hidden
                    accept="image/*"
                    onChange={handleImageChange}
                  />
                </Button>
              </Box>

              {/* Name Fields */}
              <TextField
                label="First Name"
                required
                fullWidth
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
              />

              <TextField
                label="Middle Name"
                fullWidth
                value={formData.middleName}
                onChange={(e) =>
                  setFormData({ ...formData, middleName: e.target.value })
                }
              />

              <TextField
                label="Last Name"
                fullWidth
                value={formData.lastName}
                onChange={(e) =>
                  setFormData({ ...formData, lastName: e.target.value })
                }
              />

              {/* Contact Information */}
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
                label="Phone Number"
                type="tel"
                fullWidth
                value={formData.phoneNumber}
                onChange={(e) =>
                  setFormData({ ...formData, phoneNumber: e.target.value })
                }
                placeholder="+1 (555) 123-4567"
              />

              {/* Address Autocomplete with Google Places */}
              <GooglePlacesAutocomplete
                value={formData.address}
                onChange={(newAddress, details) => {
                  setFormData({
                    ...formData,
                    address: newAddress,
                    addressLine1: details?.addressLine1 || "",
                    addressLine2: details?.addressLine2 || "",
                    city: details?.city || "",
                    state: details?.state || "",
                    country: details?.country || "",
                    postalCode: details?.postalCode || "",
                    latitude: details?.latitude || null,
                    longitude: details?.longitude || null,
                  });
                }}
                label="Address"
                placeholder="Start typing to search..."
              />

              {/* Address Details (Auto-populated from Google Places) */}
              <Stack
                direction={{ xs: "column", sm: "row" }}
                spacing={2}
              >
                <TextField
                  label="Address Line 1"
                  fullWidth
                  disabled
                  value={formData.addressLine1}
                  helperText="Auto-populated from address"
                />
                <TextField
                  label="Address Line 2"
                  fullWidth
                  disabled
                  value={formData.addressLine2}
                  helperText="Auto-populated from address"
                />
              </Stack>

              <Stack
                direction={{ xs: "column", sm: "row" }}
                spacing={2}
              >
                <TextField
                  label="City"
                  fullWidth
                  disabled
                  value={formData.city}
                  helperText="Auto-populated from address"
                />
                <TextField
                  label="State"
                  fullWidth
                  disabled
                  value={formData.state}
                  helperText="Auto-populated from address"
                />
              </Stack>

              <Stack
                direction={{ xs: "column", sm: "row" }}
                spacing={2}
              >
                <TextField
                  label="Country"
                  fullWidth
                  disabled
                  value={formData.country}
                  helperText="Auto-populated from address"
                />
                <TextField
                  label="Postal Code"
                  fullWidth
                  disabled
                  value={formData.postalCode}
                  helperText="Auto-populated from address"
                />
              </Stack>

              <Stack
                direction={{ xs: "column", sm: "row" }}
                spacing={2}
              >
                <TextField
                  label="Latitude"
                  fullWidth
                  disabled
                  value={formData.latitude || ""}
                  helperText="Auto-populated from address"
                />
                <TextField
                  label="Longitude"
                  fullWidth
                  disabled
                  value={formData.longitude || ""}
                  helperText="Auto-populated from address"
                />
              </Stack>

              <TextField
                label={
                  editingUser
                    ? "Password (leave blank to keep current)"
                    : "Password"
                }
                type="password"
                required={!editingUser}
                fullWidth
                value={formData.password}
                onChange={(e) =>
                  setFormData({ ...formData, password: e.target.value })
                }
              />

              <Alert
                severity="info"
                sx={{ mb: 2 }}
              >
                All new users are created with USER role. Assign specific
                permissions after creation to control access.
              </Alert>

              <FormControlLabel
                control={
                  <Switch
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
