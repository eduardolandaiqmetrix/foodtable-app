"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import {
  Box,
  Container,
  Paper,
  Typography,
  Button,
  Divider,
  Stack,
} from "@mui/material";

export default function HomePage() {
  const router = useRouter();

  useEffect(() => {
    // Redirect to default locale login page
    router.replace("/en/login");
  }, [router]);

  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "linear-gradient(to bottom right, var(--mui-palette-primary-main), var(--mui-palette-primary-dark))",
      }}
    >
      <Container maxWidth="sm">
        <Paper
          elevation={8}
          sx={{
            p: 4,
            borderRadius: 2,
          }}
        >
          <Typography
            variant="h3"
            component="h1"
            fontWeight="bold"
            textAlign="center"
            sx={{ mb: 1 }}
          >
            FoodTable
          </Typography>
          <Typography
            variant="body1"
            textAlign="center"
            color="text.secondary"
            sx={{ mb: 4 }}
          >
            QR Restaurant Ordering Platform
          </Typography>

          <Stack spacing={2}>
            <Button
              href="/en/login"
              variant="contained"
              size="large"
              fullWidth
              sx={{ py: 1.5, fontWeight: "semibold" }}
            >
              Staff Login
            </Button>

            <Box sx={{ pt: 2 }}>
              <Divider sx={{ mb: 2 }} />
              <Typography
                variant="body2"
                textAlign="center"
                color="text.secondary"
                sx={{ mb: 1 }}
              >
                Customer? Scan the QR code on your table
              </Typography>
              <Typography
                variant="caption"
                textAlign="center"
                color="text.secondary"
                display="block"
              >
                Or use test link: /r/[restaurantId]/t/[qrToken]
              </Typography>
            </Box>
          </Stack>

          <Box sx={{ mt: 4, pt: 3 }}>
            <Divider sx={{ mb: 2 }} />
            <Typography
              variant="caption"
              textAlign="center"
              color="text.secondary"
              display="block"
              sx={{ mb: 1 }}
            >
              Test Credentials:
            </Typography>
            <Stack spacing={0.5}>
              <Typography variant="caption" color="text.secondary">
                <strong>Admin:</strong> admin@restaurant.com
              </Typography>
              <Typography variant="caption" color="text.secondary">
                <strong>Kitchen:</strong> kitchen@restaurant.com
              </Typography>
              <Typography variant="caption" color="text.secondary">
                <strong>Staff:</strong> staff@restaurant.com
              </Typography>
              <Typography variant="caption" color="text.secondary">
                <strong>Password:</strong> password123
              </Typography>
            </Stack>
          </Box>
        </Paper>
      </Container>
    </Box>
  );
}
  );
}
