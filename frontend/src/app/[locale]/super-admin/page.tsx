"use client";

import { useAuthStore } from "@/store/authStore";
import { useQuery } from "@tanstack/react-query";
import api from "@/lib/api";
import Link from "next/link";
import { useTranslations } from "next-intl";
import LanguagePicker from "@/components/LanguagePicker";
import {
  Box,
  Container,
  Typography,
  Button,
  Card,
  CardContent,
  Stack,
} from "@mui/material";
import BusinessIcon from "@mui/icons-material/Business";
import PeopleIcon from "@mui/icons-material/People";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";

export default function SuperAdminPage() {
  const t = useTranslations("superAdmin");
  const user = useAuthStore((state) => state.user);

  const { data: restaurants } = useQuery({
    queryKey: ["super-admin-restaurants"],
    queryFn: async () => {
      const response = await api.get("/super-admin/restaurants");
      return response.data;
    },
  });

  const { data: users } = useQuery({
    queryKey: ["super-admin-users"],
    queryFn: async () => {
      const response = await api.get("/super-admin/users");
      return response.data;
    },
  });

  const totalRestaurants = restaurants?.length || 0;
  const totalUsers = users?.length || 0;
  const activeUsers = users?.filter((u: any) => u.isActive).length || 0;

  return (
    <Container
      maxWidth="xl"
      sx={{ py: { xs: 3, sm: 4 } }}
    >
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="center"
        mb={{ xs: 3, sm: 4 }}
      >
        <Typography
          variant="h4"
          component="h1"
          fontWeight="bold"
        >
          {t("dashboard")}
        </Typography>
        <LanguagePicker />
      </Stack>

      {/* Stats Grid */}
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={2}
        mb={4}
      >
        <Box sx={{ flex: 1 }}>
          <Card sx={{ boxShadow: 3 }}>
            <CardContent>
              <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="center"
              >
                <Box>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    mb={0.5}
                  >
                    {t("totalRestaurants")}
                  </Typography>
                  <Typography
                    variant="h3"
                    fontWeight="bold"
                    color="primary"
                  >
                    {totalRestaurants}
                  </Typography>
                </Box>
                <Box
                  sx={{
                    p: 1.5,
                    bgcolor: "primary.light",
                    borderRadius: 2,
                    color: "primary.main",
                  }}
                >
                  <BusinessIcon sx={{ fontSize: 32 }} />
                </Box>
              </Stack>
            </CardContent>
          </Card>
        </Box>

        <Box sx={{ flex: 1 }}>
          <Card sx={{ boxShadow: 3 }}>
            <CardContent>
              <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="center"
              >
                <Box>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    mb={0.5}
                  >
                    {t("totalUsers")}
                  </Typography>
                  <Typography
                    variant="h3"
                    fontWeight="bold"
                    sx={{ color: "primary.main" }}
                  >
                    {totalUsers}
                  </Typography>
                </Box>
                <Box
                  sx={{
                    p: 1.5,
                    bgcolor: "primary.light",
                    borderRadius: 2,
                    color: "primary.dark",
                  }}
                >
                  <PeopleIcon sx={{ fontSize: 32 }} />
                </Box>
              </Stack>
            </CardContent>
          </Card>
        </Box>

        <Box sx={{ flex: 1 }}>
          <Card sx={{ boxShadow: 3 }}>
            <CardContent>
              <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="center"
              >
                <Box>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    mb={0.5}
                  >
                    Active Users
                  </Typography>
                  <Typography
                    variant="h3"
                    fontWeight="bold"
                    color="success.main"
                  >
                    {activeUsers}
                  </Typography>
                </Box>
                <Box
                  sx={{
                    p: 1.5,
                    bgcolor: "success.light",
                    borderRadius: 2,
                    color: "success.main",
                  }}
                >
                  <CheckCircleIcon sx={{ fontSize: 32 }} />
                </Box>
              </Stack>
            </CardContent>
          </Card>
        </Box>
      </Stack>

      {/* Quick Actions */}
      <Typography
        variant="h5"
        fontWeight="bold"
        mb={2}
      >
        Quick Actions
      </Typography>
      <Stack
        direction={{ xs: "column", md: "row" }}
        spacing={{ xs: 2, sm: 3 }}
      >
        <Box sx={{ flex: 1 }}>
          <Card
            component={Link}
            href="/super-admin/restaurants"
            sx={{
              boxShadow: 3,
              transition: "all 0.2s",
              textDecoration: "none",
              "&:hover": {
                boxShadow: 6,
                transform: "scale(1.02)",
              },
              "&:active": {
                transform: "scale(1)",
              },
            }}
          >
            <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
              <Stack
                direction="row"
                spacing={2}
                alignItems="center"
              >
                <Box
                  sx={{
                    p: 1.5,
                    bgcolor: "primary.light",
                    borderRadius: 2,
                    color: "primary.main",
                  }}
                >
                  <BusinessIcon sx={{ fontSize: 32 }} />
                </Box>
                <Box>
                  <Typography
                    variant="h6"
                    fontWeight="bold"
                    color="text.primary"
                  >
                    Manage Restaurants
                  </Typography>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    mt={0.5}
                  >
                    Create and manage restaurants
                  </Typography>
                </Box>
              </Stack>
            </CardContent>
          </Card>
        </Box>

        <Box sx={{ flex: 1 }}>
          <Card
            component={Link}
            href="/super-admin/users"
            sx={{
              boxShadow: 3,
              transition: "all 0.2s",
              textDecoration: "none",
              "&:hover": {
                boxShadow: 6,
                transform: "scale(1.02)",
              },
              "&:active": {
                transform: "scale(1)",
              },
            }}
          >
            <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
              <Stack
                direction="row"
                spacing={2}
                alignItems="center"
              >
                <Box
                  sx={{
                    p: 1.5,
                    bgcolor: "primary.light",
                    borderRadius: 2,
                    color: "primary.dark",
                  }}
                >
                  <PeopleIcon sx={{ fontSize: 32 }} />
                </Box>
                <Box>
                  <Typography
                    variant="h6"
                    fontWeight="bold"
                    color="text.primary"
                  >
                    Manage Users
                  </Typography>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    mt={0.5}
                  >
                    Create and manage all users
                  </Typography>
                </Box>
              </Stack>
            </CardContent>
          </Card>
        </Box>
      </Stack>

      <Card sx={{ mt: { xs: 4, sm: 6 }, boxShadow: 2 }}>
        <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
          <Typography
            variant="h6"
            fontWeight="bold"
            mb={2}
          >
            Welcome, {user?.name}!
          </Typography>
          <Typography
            variant="body1"
            color="text.secondary"
          >
            You have super admin access to manage all restaurants and users in
            the system.
          </Typography>
        </CardContent>
      </Card>
    </Container>
  );
}
