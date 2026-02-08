"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { Permission, PERMISSION_GROUPS } from "@/lib/permissions";
import { usePermissions } from "@/hooks/usePermissions";
import { PermissionGate } from "@/components/PermissionGate";
import { PermissionsEditor } from "@/components/PermissionsEditor";
import {
  Box,
  Container,
  Typography,
  Card,
  CardContent,
  CircularProgress,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  Chip,
  Stack,
} from "@mui/material";

interface User {
  id: string;
  email: string;
  name: string;
  role: string;
  isActive: boolean;
  createdAt: string;
  permissions?: Permission[];
}

export default function PermissionsPage() {
  const router = useRouter();
  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);
  const { hasPermission } = usePermissions();
  const [users, setUsers] = useState<User[]>([]);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [userPermissions, setUserPermissions] = useState<Permission[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Filter permission groups - only Super Admins can assign restaurant creation/deletion
  const getFilteredPermissionGroups = () => {
    const groups = { ...PERMISSION_GROUPS };

    if (user?.role !== "SUPER_ADMIN") {
      // Remove CREATE_RESTAURANT and DELETE_RESTAURANT from Restaurant Management
      groups["Restaurant Management"] = groups["Restaurant Management"].filter(
        (p) =>
          p !== Permission.CREATE_RESTAURANT &&
          p !== Permission.DELETE_RESTAURANT,
      );
    }

    return groups;
  };

  useEffect(() => {
    if (!hasPermission(Permission.MANAGE_PERMISSIONS)) {
      router.push("/admin");
      return;
    }
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const response = await fetch("http://localhost:4000/admin/users", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setUsers(data);
      }
    } catch (error) {
      console.error("Error fetching users:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchUserPermissions = async (userId: string) => {
    try {
      const response = await fetch(
        `http://localhost:4000/admin/users/${userId}/permissions`,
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
        `http://localhost:4000/admin/users/${selectedUser.id}/permissions`,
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
        await fetchUsers();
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
        <CircularProgress size={60} />
      </Box>
    );
  }

  return (
    <PermissionGate permission={Permission.MANAGE_PERMISSIONS}>
      <Container
        maxWidth="xl"
        sx={{ py: 4 }}
      >
        <Typography
          variant="h4"
          component="h1"
          fontWeight="bold"
          mb={3}
        >
          User Permissions Management
        </Typography>

        <Stack
          direction={{ xs: "column", md: "row" }}
          spacing={3}
        >
          {/* Users List */}
          <Box sx={{ width: { xs: "100%", md: "33%" } }}>
            <Card>
              <CardContent>
                <Typography
                  variant="h6"
                  fontWeight="600"
                  mb={2}
                >
                  Users
                </Typography>
                <List sx={{ maxHeight: 600, overflowY: "auto" }}>
                  {users.map((user) => (
                    <ListItem
                      key={user.id}
                      disablePadding
                    >
                      <ListItemButton
                        onClick={() => handleSelectUser(user)}
                        selected={selectedUser?.id === user.id}
                        sx={{
                          borderRadius: 1,
                          mb: 0.5,
                          "&.Mui-selected": {
                            bgcolor: "primary.main",
                            color: "white",
                            "&:hover": {
                              bgcolor: "primary.dark",
                            },
                          },
                        }}
                      >
                        <ListItemText
                          primary={
                            <Typography fontWeight="500">
                              {user.name}
                            </Typography>
                          }
                          secondary={
                            <Box>
                              <Typography
                                variant="body2"
                                sx={{
                                  color:
                                    selectedUser?.id === user.id
                                      ? "rgba(255,255,255,0.8)"
                                      : "text.secondary",
                                }}
                              >
                                {user.email}
                              </Typography>
                              <Chip
                                label={user.role}
                                size="small"
                                sx={{
                                  mt: 0.5,
                                  height: 20,
                                  fontSize: "0.7rem",
                                  bgcolor:
                                    selectedUser?.id === user.id
                                      ? "primary.dark"
                                      : "grey.200",
                                  color:
                                    selectedUser?.id === user.id
                                      ? "white"
                                      : "text.primary",
                                }}
                              />
                            </Box>
                          }
                        />
                      </ListItemButton>
                    </ListItem>
                  ))}
                </List>
              </CardContent>
            </Card>
          </Box>

          {/* Permissions Editor */}
          <Box sx={{ width: { xs: "100%", md: "67%" } }}>
            <Card>
              <CardContent>
                <PermissionsEditor
                  selectedUser={selectedUser}
                  userPermissions={userPermissions}
                  onPermissionsChange={setUserPermissions}
                  onSave={savePermissions}
                  saving={saving}
                  permissionGroups={getFilteredPermissionGroups()}
                />
              </CardContent>
            </Card>
          </Box>
        </Stack>
      </Container>
    </PermissionGate>
  );
}
