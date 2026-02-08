"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { Permission } from "@/lib/permissions";
import { PermissionsEditor } from "@/components/PermissionsEditor";
import {
  Box,
  Container,
  Card,
  CardContent,
  Typography,
  Button,
  Stack,
  Chip,
  CircularProgress,
} from "@mui/material";

interface User {
  id: string;
  email: string;
  name: string;
  role: string;
  isActive: boolean;
  createdAt: string;
  restaurantId: string | null;
  restaurant?: {
    id: string;
    name: string;
  };
  permissions?: Permission[];
}

export default function SuperAdminPermissionsPage() {
  const router = useRouter();
  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);
  const [users, setUsers] = useState<User[]>([]);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [userPermissions, setUserPermissions] = useState<Permission[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user?.role !== "SUPER_ADMIN") {
      router.push("/login");
      return;
    }
    fetchAllUsers();
  }, []);

  const fetchAllUsers = async () => {
    try {
      const response = await fetch("http://localhost:4000/super-admin/users", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        console.log("Fetched users:", data);
        setUsers(data);
      } else {
        const error = await response.json();
        console.error("Error response:", error);
        alert(`Failed to fetch users: ${error.message || response.statusText}`);
      }
    } catch (error) {
      console.error("Error fetching users:", error);
      alert("Failed to fetch users. Check console for details.");
    } finally {
      setLoading(false);
    }
  };

  const fetchUserPermissions = async (userId: string) => {
    try {
      const response = await fetch(
        `http://localhost:4000/super-admin/users/${userId}/permissions`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      if (response.ok) {
        const data = await response.json();
        setUserPermissions(data.permissions || []);
      }
    } catch (error) {
      console.error("Error fetching user permissions:", error);
    }
  };

  const handleSelectUser = async (user: User) => {
    setSelectedUser(user);
    await fetchUserPermissions(user.id);
  };

  const savePermissions = async () => {
    if (!selectedUser) return;

    setSaving(true);
    try {
      const response = await fetch(
        `http://localhost:4000/super-admin/users/${selectedUser.id}/permissions`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ permissions: userPermissions }),
        },
      );

      if (response.ok) {
        alert("Permissions updated successfully!");
        await fetchAllUsers();
      } else {
        const error = await response.json();
        alert(`Error: ${error.message}`);
      }
    } catch (error) {
      console.error("Error saving permissions:", error);
      alert("Failed to save permissions");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          minHeight: "100vh",
        }}
      >
        <CircularProgress size={64} />
      </Box>
    );
  }

  return (
    <Container
      maxWidth="xl"
      sx={{ py: 4 }}
    >
      <Typography
        variant="h4"
        fontWeight="bold"
        sx={{ mb: 3 }}
      >
        User Permissions Management (All Restaurants)
      </Typography>

      <Stack
        direction={{ xs: "column", md: "row" }}
        spacing={3}
      >
        {/* Users List */}
        <Box sx={{ width: { xs: "100%", md: "33.33%" } }}>
          <Card>
            <CardContent>
              <Typography
                variant="h6"
                fontWeight="semibold"
                sx={{ mb: 2 }}
              >
                All Users
              </Typography>
              <Stack
                spacing={1}
                sx={{ maxHeight: 600, overflowY: "auto" }}
              >
                {users.map((u) => (
                  <Button
                    key={u.id}
                    onClick={() => handleSelectUser(u)}
                    variant={
                      selectedUser?.id === u.id ? "contained" : "outlined"
                    }
                    sx={{
                      justifyContent: "flex-start",
                      textAlign: "left",
                      p: 1.5,
                      textTransform: "none",
                      bgcolor:
                        selectedUser?.id === u.id ? "primary.main" : "grey.100",
                      color:
                        selectedUser?.id === u.id ? "white" : "text.primary",
                      "&:hover": {
                        bgcolor:
                          selectedUser?.id === u.id
                            ? "primary.dark"
                            : "grey.200",
                      },
                    }}
                  >
                    <Box sx={{ width: "100%" }}>
                      <Typography fontWeight="medium">{u.name}</Typography>
                      <Typography
                        variant="body2"
                        sx={{ opacity: 0.75 }}
                      >
                        {u.email}
                      </Typography>
                      <Stack
                        direction="row"
                        spacing={1}
                        sx={{ mt: 0.5 }}
                      >
                        <Chip
                          label={u.role}
                          size="small"
                          sx={{
                            bgcolor:
                              selectedUser?.id === u.id
                                ? "primary.dark"
                                : "grey.300",
                            color:
                              selectedUser?.id === u.id
                                ? "white"
                                : "text.primary",
                            fontSize: "0.75rem",
                          }}
                        />
                        {u.restaurant && (
                          <Chip
                            label={u.restaurant.name}
                            size="small"
                            sx={{
                              bgcolor:
                                selectedUser?.id === u.id
                                  ? "primary.dark"
                                  : "info.light",
                              color:
                                selectedUser?.id === u.id
                                  ? "white"
                                  : "text.primary",
                              fontSize: "0.75rem",
                            }}
                          />
                        )}
                      </Stack>
                    </Box>
                  </Button>
                ))}
              </Stack>
            </CardContent>
          </Card>
        </Box>

        {/* Permissions Editor */}
        <Box sx={{ width: { xs: "100%", md: "66.67%" }, flexGrow: 1 }}>
          <Card>
            <CardContent>
              <PermissionsEditor
                selectedUser={selectedUser}
                userPermissions={userPermissions}
                onPermissionsChange={setUserPermissions}
                onSave={savePermissions}
                saving={saving}
              />
            </CardContent>
          </Card>
        </Box>
      </Stack>
    </Container>
  );
}
