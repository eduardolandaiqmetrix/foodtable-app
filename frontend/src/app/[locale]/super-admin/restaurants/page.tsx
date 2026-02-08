"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import { useState } from "react";
import Link from "next/link";
import {
  Box,
  Container,
  Typography,
  Button,
  Card,
  CardContent,
  Grid,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  CircularProgress,
  Stack,
  Chip,
  IconButton,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import VisibilityIcon from "@mui/icons-material/Visibility";

export default function SuperAdminRestaurantsPage() {
  const queryClient = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRestaurant, setEditingRestaurant] = useState<any>(null);
  const [formData, setFormData] = useState({ name: "", slug: "" });

  const { data: restaurants, isLoading } = useQuery({
    queryKey: ["super-admin-restaurants"],
    queryFn: async () => {
      const response = await api.get("/super-admin/restaurants");
      return response.data;
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: { name: string; slug: string }) => {
      return await api.post("/super-admin/restaurants", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["super-admin-restaurants"] });
      resetForm();
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: string;
      data: { name?: string; slug?: string };
    }) => {
      return await api.patch(`/super-admin/restaurants/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["super-admin-restaurants"] });
      resetForm();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return await api.delete(`/super-admin/restaurants/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["super-admin-restaurants"] });
    },
  });

  const resetForm = () => {
    setFormData({ name: "", slug: "" });
    setEditingRestaurant(null);
    setIsModalOpen(false);
  };

  const handleEdit = (restaurant: any) => {
    setEditingRestaurant(restaurant);
    setFormData({ name: restaurant.name, slug: restaurant.slug });
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingRestaurant) {
      updateMutation.mutate({ id: editingRestaurant.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const handleDelete = (id: string, name: string) => {
    if (
      confirm(
        `Are you sure you want to delete "${name}"? This will delete all associated data.`,
      )
    ) {
      deleteMutation.mutate(id);
    }
  };

  if (isLoading) {
    return (
      <Box
        display="flex"
        justifyContent="center"
        alignItems="center"
        minHeight="400px"
      >
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Container
      maxWidth="xl"
      sx={{ py: { xs: 2, sm: 3 } }}
    >
      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "flex-start", sm: "center" }}
        mb={{ xs: 2, sm: 3 }}
        spacing={1.5}
      >
        <Typography
          variant="h4"
          component="h1"
          fontWeight="bold"
        >
          Restaurants
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => setIsModalOpen(true)}
          fullWidth={{ xs: true, sm: false }}
        >
          Add Restaurant
        </Button>
      </Stack>

      <Grid
        container
        spacing={{ xs: 1.5, sm: 2 }}
      >
        {restaurants?.map((restaurant: any) => (
          <Grid
            item
            xs={12}
            sm={6}
            lg={4}
            key={restaurant.id}
          >
            <Card>
              <CardContent>
                <Typography
                  variant="h6"
                  fontWeight={600}
                  mb={1}
                >
                  {restaurant.name}
                </Typography>
                <Typography
                  variant="body2"
                  color="text.secondary"
                  mb={2}
                >
                  Slug: {restaurant.slug}
                </Typography>

                <Grid
                  container
                  spacing={1}
                  mb={2}
                >
                  <Grid
                    item
                    xs={6}
                  >
                    <Typography
                      variant="caption"
                      color="text.secondary"
                    >
                      Users: {restaurant._count.users}
                    </Typography>
                  </Grid>
                  <Grid
                    item
                    xs={6}
                  >
                    <Typography
                      variant="caption"
                      color="text.secondary"
                    >
                      Tables: {restaurant._count.tables}
                    </Typography>
                  </Grid>
                  <Grid
                    item
                    xs={6}
                  >
                    <Typography
                      variant="caption"
                      color="text.secondary"
                    >
                      Menu Items: {restaurant._count.menuItems}
                    </Typography>
                  </Grid>
                  <Grid
                    item
                    xs={6}
                  >
                    <Typography
                      variant="caption"
                      color="text.secondary"
                    >
                      Orders: {restaurant._count.orders}
                    </Typography>
                  </Grid>
                </Grid>

                <Stack
                  direction="row"
                  spacing={1}
                >
                  <Button
                    component={Link}
                    href={`/super-admin/restaurants/${restaurant.id}`}
                    variant="outlined"
                    size="small"
                    fullWidth
                    startIcon={<VisibilityIcon />}
                  >
                    View
                  </Button>
                  <IconButton
                    size="small"
                    onClick={() => handleEdit(restaurant)}
                    color="primary"
                  >
                    <EditIcon />
                  </IconButton>
                  <IconButton
                    size="small"
                    onClick={() => handleDelete(restaurant.id, restaurant.name)}
                    color="error"
                  >
                    <DeleteIcon />
                  </IconButton>
                </Stack>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {restaurants?.length === 0 && (
        <Box
          textAlign="center"
          py={6}
        >
          <Typography
            variant="body1"
            color="text.secondary"
          >
            No restaurants yet. Create one to get started!
          </Typography>
        </Box>
      )}

      <Dialog
        open={isModalOpen}
        onClose={resetForm}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>
          {editingRestaurant ? "Edit Restaurant" : "Add Restaurant"}
        </DialogTitle>
        <form onSubmit={handleSubmit}>
          <DialogContent>
            <Stack spacing={3}>
              <TextField
                label="Restaurant Name"
                placeholder="My Restaurant"
                required
                fullWidth
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
              />

              <Box>
                <TextField
                  label="URL Slug"
                  placeholder="my-restaurant"
                  required
                  fullWidth
                  value={formData.slug}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      slug: e.target.value.toLowerCase().replace(/\s+/g, "-"),
                    })
                  }
                  helperText="Used in URLs (lowercase, no spaces)"
                />
              </Box>
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 3 }}>
            <Button
              onClick={resetForm}
              variant="outlined"
              fullWidth
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              fullWidth
            >
              {editingRestaurant ? "Update" : "Create"}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </Container>
  );
}
