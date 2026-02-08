"use client";

import { useState } from "react";
import {
  Permission,
  PERMISSION_LABELS,
  PERMISSION_GROUPS,
} from "@/lib/permissions";
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Checkbox,
  Alert,
  Stack,
} from "@mui/material";

interface User {
  id: string;
  email: string;
  name: string;
  role: string;
  isActive: boolean;
  createdAt: string;
  restaurantId?: string | null;
  restaurant?: {
    id: string;
    name: string;
  };
  permissions?: Permission[];
}

interface PermissionsEditorProps {
  selectedUser: User | null;
  userPermissions: Permission[];
  onPermissionsChange: (permissions: Permission[]) => void;
  onSave: () => void;
  saving: boolean;
  permissionGroups?: Record<string, Permission[]>;
}

export function PermissionsEditor({
  selectedUser,
  userPermissions,
  onPermissionsChange,
  onSave,
  saving,
  permissionGroups = PERMISSION_GROUPS,
}: PermissionsEditorProps) {
  const togglePermission = (permission: Permission) => {
    if (userPermissions.includes(permission)) {
      onPermissionsChange(userPermissions.filter((p) => p !== permission));
    } else {
      onPermissionsChange([...userPermissions, permission]);
    }
  };

  const toggleAllInGroup = (groupPermissions: Permission[]) => {
    const allSelected = groupPermissions.every((p) =>
      userPermissions.includes(p),
    );

    if (allSelected) {
      onPermissionsChange(
        userPermissions.filter((p) => !groupPermissions.includes(p)),
      );
    } else {
      const newPermissions = [...userPermissions];
      groupPermissions.forEach((p) => {
        if (!newPermissions.includes(p)) {
          newPermissions.push(p);
        }
      });
      onPermissionsChange(newPermissions);
    }
  };

  if (!selectedUser) {
    return (
      <Box sx={{ textAlign: "center", py: 6 }}>
        <Typography color="text.secondary">
          Select a user to manage their permissions
        </Typography>
      </Box>
    );
  }

  return (
    <>
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="center"
        mb={3}
      >
        <Box>
          <Typography
            variant="h6"
            fontWeight="600"
          >
            Permissions for {selectedUser.name}
          </Typography>
          <Typography
            variant="body2"
            color="text.secondary"
          >
            Role: {selectedUser.role}
            {selectedUser.restaurant && (
              <Typography
                component="span"
                color="primary.main"
                sx={{ ml: 1 }}
              >
                ({selectedUser.restaurant.name})
              </Typography>
            )}
          </Typography>
        </Box>
        <Button
          variant="contained"
          onClick={onSave}
          disabled={saving || selectedUser.role === "SUPER_ADMIN"}
        >
          {saving ? "Saving..." : "Save Permissions"}
        </Button>
      </Stack>

      {selectedUser.role === "SUPER_ADMIN" ? (
        <Alert severity="warning">
          Super Admins automatically have all permissions and cannot be
          modified.
        </Alert>
      ) : (
        <div
          style={{
            padding: "20px",
            backgroundColor: "#ffffff",
          }}
        >
          {Object.entries(permissionGroups).map(
            ([groupName, groupPermissions]) => {
              if (groupPermissions.length === 0) return null;

              const allSelected = groupPermissions.every((p) =>
                userPermissions.includes(p),
              );

              return (
                <Card
                  key={groupName}
                  variant="outlined"
                  sx={{ mb: 2, bgcolor: "#f9f9f9" }}
                >
                  <CardContent>
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                      mb={2}
                    >
                      <Typography
                        variant="subtitle1"
                        fontWeight="600"
                        sx={{ color: "#000", fontSize: "16px" }}
                      >
                        {groupName} ({groupPermissions.length} permissions)
                      </Typography>
                      <Button
                        size="small"
                        onClick={() => toggleAllInGroup(groupPermissions)}
                      >
                        {allSelected ? "Deselect All" : "Select All"}
                      </Button>
                    </Stack>
                    <div>
                      {groupPermissions.map((permission) => {
                        const label =
                          PERMISSION_LABELS[permission as Permission] ||
                          String(permission);
                        const isChecked = userPermissions.includes(permission);

                        return (
                          <div
                            key={permission}
                            style={{
                              padding: "12px 16px",
                              marginBottom: "8px",
                              border: "1px solid #e0e0e0",
                              borderRadius: "6px",
                              backgroundColor: isChecked
                                ? "#e3f2fd"
                                : "#ffffff",
                              cursor: "pointer",
                              transition: "all 0.2s",
                              display: "flex",
                              alignItems: "center",
                            }}
                            onClick={() => togglePermission(permission)}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.backgroundColor = isChecked
                                ? "#bbdefb"
                                : "#f5f5f5";
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.backgroundColor = isChecked
                                ? "#e3f2fd"
                                : "#ffffff";
                            }}
                          >
                            <Checkbox
                              checked={isChecked}
                              onChange={() => togglePermission(permission)}
                              onClick={(e) => e.stopPropagation()}
                            />
                            <span
                              style={{
                                marginLeft: "12px",
                                fontSize: "14px",
                                color: "#333",
                              }}
                            >
                              {label}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              );
            },
          )}
        </div>
      )}
    </>
  );
}
