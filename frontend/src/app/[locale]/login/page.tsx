"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import api from "@/lib/api";
import { useTranslations } from "next-intl";
import LanguagePicker from "@/components/LanguagePicker";
import {
  Box,
  Container,
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  Alert,
  Stack,
  Divider,
} from "@mui/material";
import LoginIcon from "@mui/icons-material/Login";

export default function LoginPage() {
  const t = useTranslations("login");
  const router = useRouter();
  const setAuth = useAuthStore((state) => state.setAuth);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      console.log("Attempting login with:", email);
      const response = await api.post("/auth/login", { email, password });
      console.log("Login response:", response.data);
      const { user, access_token } = response.data;

      setAuth(user, access_token);

      // Redirect based on role
      console.log("User role:", user.role);
      if (user.role === "SUPER_ADMIN") {
        console.log("Redirecting to /super-admin");
        router.push("/super-admin");
      } else {
        // All USER roles go to admin dashboard
        // Kitchen staff will see different permissions/features based on their assigned permissions
        console.log("Redirecting to /admin");
        router.push("/admin");
      }
    } catch (err: any) {
      console.error("Login error:", err);
      console.error("Error response:", err.response);
      setError(err.response?.data?.message || err.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        bgcolor: "primary.main",
      }}
    >
      <Container maxWidth="sm">
        <Card elevation={6}>
          <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
            <Box
              display="flex"
              justifyContent="flex-end"
              mb={2}
            >
              <LanguagePicker />
            </Box>

            <Typography
              variant="h4"
              component="h1"
              textAlign="center"
              fontWeight="bold"
              mb={4}
            >
              {t("title")}
            </Typography>

            {error && (
              <Alert
                severity="error"
                sx={{ mb: 3 }}
              >
                {error}
              </Alert>
            )}

            <form onSubmit={handleSubmit}>
              <Stack spacing={3}>
                <TextField
                  fullWidth
                  label={t("email")}
                  type="email"
                  id="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                />

                <TextField
                  fullWidth
                  label={t("password")}
                  type="password"
                  id="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                />

                <Button
                  type="submit"
                  variant="contained"
                  size="large"
                  fullWidth
                  disabled={loading}
                  startIcon={<LoginIcon />}
                  sx={{ py: 1.5 }}
                >
                  {loading ? t("loggingIn") : t("loginButton")}
                </Button>
              </Stack>
            </form>

            <Divider sx={{ my: 3 }} />

            <Box>
              <Typography
                variant="caption"
                color="text.secondary"
                display="block"
                textAlign="center"
                mb={1}
              >
                Test Accounts:
              </Typography>
              <Stack spacing={0.5}>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ fontFamily: "monospace" }}
                >
                  superadmin@foodtable.com / password123
                </Typography>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ fontFamily: "monospace" }}
                >
                  admin@restaurant.com / password123
                </Typography>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ fontFamily: "monospace" }}
                >
                  kitchen@restaurant.com / password123
                </Typography>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ fontFamily: "monospace" }}
                >
                  staff@restaurant.com / password123
                </Typography>
              </Stack>
            </Box>
          </CardContent>
        </Card>
      </Container>
    </Box>
  );
}
