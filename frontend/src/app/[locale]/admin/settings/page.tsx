"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import { useState, useEffect } from "react";
import { useAuthStore } from "@/store/authStore";
import {
  Box,
  Container,
  Typography,
  Button,
  Card,
  CardContent,
  Stack,
  TextField,
  Alert,
  Divider,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Checkbox,
  FormControlLabel,
  Paper,
} from "@mui/material";
import {
  CloudUpload as CloudUploadIcon,
  Palette as PaletteIcon,
  Payment as PaymentIcon,
  Warning as WarningIcon,
  Language as LanguageIcon,
  AttachMoney as AttachMoneyIcon,
} from "@mui/icons-material";

export default function AdminSettingsPage() {
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const [isStripeKeyModalOpen, setIsStripeKeyModalOpen] = useState(false);
  const [stripePublishableKeyInput, setStripePublishableKeyInput] =
    useState("");
  const [stripeSecretKeyInput, setStripeSecretKeyInput] = useState("");
  const [primaryColor, setPrimaryColor] = useState("#2563eb");
  const [secondaryColor, setSecondaryColor] = useState("#7c3aed");
  const [accentColor, setAccentColor] = useState("#059669");
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [warningThreshold1, setWarningThreshold1] = useState(5);
  const [warningThreshold2, setWarningThreshold2] = useState(10);
  const [warningThreshold3, setWarningThreshold3] = useState(15);
  const [showThresholdsSuccess, setShowThresholdsSuccess] = useState(false);
  const [defaultLanguage, setDefaultLanguage] = useState("en");
  const [showLanguageSuccess, setShowLanguageSuccess] = useState(false);
  const [tipsEnabled, setTipsEnabled] = useState(true);
  const [showTipsSuccess, setShowTipsSuccess] = useState(false);

  const { data: stripeKeyStatus } = useQuery({
    queryKey: ["stripe-key-status"],
    queryFn: async () => {
      const response = await api.get("/admin/stripe-key/status");
      return response.data;
    },
  });

  const { data: themeData, dataUpdatedAt } = useQuery({
    queryKey: ["restaurant-theme"],
    queryFn: async () => {
      const response = await api.get("/admin/theme");
      return response.data;
    },
  });

  // Only update state when theme data is first loaded, not on subsequent refetches
  const [initialLoadComplete, setInitialLoadComplete] = useState(false);

  useEffect(() => {
    if (themeData && !initialLoadComplete) {
      setPrimaryColor(themeData.primaryColor || "#2563eb");
      setSecondaryColor(themeData.secondaryColor || "#7c3aed");
      setAccentColor(themeData.accentColor || "#059669");
      setWarningThreshold1(themeData.warningThreshold1 ?? 5);
      setWarningThreshold2(themeData.warningThreshold2 ?? 10);
      setWarningThreshold3(themeData.warningThreshold3 ?? 15);
      setDefaultLanguage(themeData.defaultLanguage ?? "en");
      setTipsEnabled(themeData.tipsEnabled ?? true);
      setInitialLoadComplete(true);
    }
  }, [themeData, initialLoadComplete]);

  const handleLogoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setLogoFile(e.target.files[0]);
    }
  };

  const handleLogoUpload = async () => {
    if (!logoFile) return;

    setUploadingLogo(true);
    try {
      const formDataLogo = new FormData();
      formDataLogo.append("image", logoFile);

      const uploadResponse = await api.post("/upload/logo", formDataLogo, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      const logoUrl = uploadResponse.data.imageUrl;

      // Update restaurant theme with new logo
      await api.patch("/admin/theme", { logoUrl });

      queryClient.invalidateQueries({ queryKey: ["restaurant-theme"] });
      setLogoFile(null);
    } catch (error) {
      console.error("Logo upload failed:", error);
      alert("Logo upload failed. Please try again.");
    } finally {
      setUploadingLogo(false);
    }
  };

  const updateThemeMutation = useMutation({
    mutationFn: async (data: {
      primaryColor: string;
      secondaryColor: string;
      accentColor: string;
    }) => {
      return await api.patch("/admin/theme", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["restaurant-theme"] });
    },
  });

  const updateWarningThresholdsMutation = useMutation({
    mutationFn: async (data: {
      warningThreshold1: number;
      warningThreshold2: number;
      warningThreshold3: number;
    }) => {
      return await api.patch("/admin/settings/warning-thresholds", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["restaurant-theme"] });
      setShowThresholdsSuccess(true);
      setTimeout(() => setShowThresholdsSuccess(false), 3000);
    },
  });

  const handleThemeUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    updateThemeMutation.mutate({
      primaryColor,
      secondaryColor,
      accentColor,
    });
  };

  const handleWarningThresholdsUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    updateWarningThresholdsMutation.mutate({
      warningThreshold1,
      warningThreshold2,
      warningThreshold3,
    });
  };

  const updateDefaultLanguageMutation = useMutation({
    mutationFn: async (data: { defaultLanguage: string }) => {
      return await api.patch("/admin/settings/default-language", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["restaurant-theme"] });
      setShowLanguageSuccess(true);
      setTimeout(() => setShowLanguageSuccess(false), 3000);
    },
  });

  const handleDefaultLanguageUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    updateDefaultLanguageMutation.mutate({ defaultLanguage });
  };

  const updateTipSettingsMutation = useMutation({
    mutationFn: async (data: { tipsEnabled: boolean }) => {
      return await api.patch("/admin/settings/tips", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["restaurant-theme"] });
      setShowTipsSuccess(true);
      setTimeout(() => setShowTipsSuccess(false), 3000);
    },
  });

  const handleTipSettingsUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    updateTipSettingsMutation.mutate({ tipsEnabled });
  };

  const updateStripeKeyMutation = useMutation({
    mutationFn: async (data: {
      stripePublishableKey: string;
      stripeSecretKey: string;
    }) => {
      return await api.patch("/admin/stripe-key", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["stripe-key-status"] });
      setIsStripeKeyModalOpen(false);
      setStripePublishableKeyInput("");
      setStripeSecretKeyInput("");
    },
  });

  const removeStripeKeyMutation = useMutation({
    mutationFn: async () => {
      return await api.delete("/admin/stripe-key");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["stripe-key-status"] });
    },
  });

  const handleStripeKeyUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (stripePublishableKeyInput.trim() && stripeSecretKeyInput.trim()) {
      updateStripeKeyMutation.mutate({
        stripePublishableKey: stripePublishableKeyInput,
        stripeSecretKey: stripeSecretKeyInput,
      });
    }
  };

  const handleRemoveStripeKey = () => {
    if (
      confirm(
        "Are you sure you want to remove the Stripe keys? This will disable payment processing for your restaurant.",
      )
    ) {
      removeStripeKeyMutation.mutate();
    }
  };

  return (
    <Container
      maxWidth="lg"
      sx={{ py: { xs: 2, sm: 3 } }}
    >
      <Typography
        variant="h4"
        component="h1"
        fontWeight="bold"
        sx={{ mb: 3 }}
      >
        Restaurant Settings
      </Typography>

      {/* Restaurant Info */}
      <Card sx={{ mb: 3 }}>
        <CardContent sx={{ borderBottom: 1, borderColor: "divider" }}>
          <Typography
            variant="h6"
            fontWeight="bold"
          >
            Restaurant Information
          </Typography>
        </CardContent>
        <CardContent>
          <Stack spacing={2}>
            <Box>
              <Typography
                variant="body2"
                color="text.secondary"
                gutterBottom
              >
                Restaurant Name
              </Typography>
              <Typography fontWeight="500">{user?.restaurant?.name}</Typography>
            </Box>
            <Box>
              <Typography
                variant="body2"
                color="text.secondary"
                gutterBottom
              >
                URL Slug
              </Typography>
              <Typography
                fontFamily="monospace"
                variant="body2"
              >
                {user?.restaurant?.slug}
              </Typography>
            </Box>
          </Stack>
        </CardContent>
      </Card>

      {/* Restaurant Logo */}
      <Card sx={{ mb: 3 }}>
        <CardContent sx={{ borderBottom: 1, borderColor: "divider" }}>
          <Typography
            variant="h6"
            fontWeight="bold"
            gutterBottom
          >
            Restaurant Logo
          </Typography>
          <Typography
            variant="body2"
            color="text.secondary"
          >
            Upload a logo to display on your customer-facing pages
          </Typography>
        </CardContent>
        <CardContent>
          {themeData?.logoUrl && !logoFile && (
            <Box sx={{ mb: 2 }}>
              <Typography
                variant="body2"
                fontWeight="500"
                gutterBottom
              >
                Current Logo:
              </Typography>
              <Box
                component="img"
                src={
                  themeData.logoUrl.startsWith("/")
                    ? `http://localhost:4000${themeData.logoUrl}`
                    : themeData.logoUrl
                }
                alt="Restaurant Logo"
                sx={{
                  height: 96,
                  width: "auto",
                  borderRadius: 1,
                  objectFit: "contain",
                  bgcolor: "grey.50",
                  p: 1,
                }}
              />
            </Box>
          )}

          {logoFile && (
            <Box sx={{ mb: 2 }}>
              <Typography
                variant="body2"
                fontWeight="500"
                gutterBottom
              >
                New Logo Preview:
              </Typography>
              <Box
                component="img"
                src={URL.createObjectURL(logoFile)}
                alt="Logo Preview"
                sx={{
                  height: 96,
                  width: "auto",
                  borderRadius: 1,
                  objectFit: "contain",
                  bgcolor: "grey.50",
                  p: 1,
                }}
              />
            </Box>
          )}

          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={2}
          >
            <Button
              component="label"
              variant="outlined"
              startIcon={<CloudUploadIcon />}
              sx={{ flex: 1 }}
            >
              Choose File
              <input
                type="file"
                accept="image/*"
                hidden
                onChange={handleLogoSelect}
              />
            </Button>
            <Button
              onClick={handleLogoUpload}
              disabled={!logoFile || uploadingLogo}
              variant="contained"
            >
              {uploadingLogo ? "Uploading..." : "Upload Logo"}
            </Button>
          </Stack>
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ display: "block", mt: 1 }}
          >
            Recommended: PNG or SVG with transparent background, max 2MB
          </Typography>
        </CardContent>
      </Card>

      {/* Theme Configuration */}
      <Card sx={{ mb: 3 }}>
        <CardContent sx={{ borderBottom: 1, borderColor: "divider" }}>
          <Typography
            variant="h6"
            fontWeight="bold"
            gutterBottom
          >
            Theme Colors
          </Typography>
          <Typography
            variant="body2"
            color="text.secondary"
          >
            Customize the colors for your restaurant's customer-facing pages
          </Typography>
        </CardContent>
        <CardContent>
          <form onSubmit={handleThemeUpdate}>
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", sm: "repeat(3, 1fr)" },
                gap: 2,
                mb: 2,
              }}
            >
              <Box>
                <Typography
                  variant="body2"
                  fontWeight="500"
                  gutterBottom
                >
                  Primary Color
                </Typography>
                <Stack
                  direction="row"
                  spacing={1}
                  sx={{ mb: 0.5 }}
                >
                  <input
                    type="color"
                    value={primaryColor}
                    onChange={(e) => setPrimaryColor(e.target.value)}
                    style={{
                      height: 40,
                      width: 80,
                      borderRadius: 4,
                      border: "1px solid #ccc",
                      cursor: "pointer",
                    }}
                  />
                  <TextField
                    value={primaryColor}
                    onChange={(e) => setPrimaryColor(e.target.value)}
                    placeholder="#2563eb"
                    size="small"
                    fullWidth
                    sx={{ fontFamily: "monospace" }}
                  />
                </Stack>
                <Typography
                  variant="caption"
                  color="text.secondary"
                >
                  Main buttons and highlights
                </Typography>
              </Box>

              <Box>
                <Typography
                  variant="body2"
                  fontWeight="500"
                  gutterBottom
                >
                  Secondary Color
                </Typography>
                <Stack
                  direction="row"
                  spacing={1}
                  sx={{ mb: 0.5 }}
                >
                  <input
                    type="color"
                    value={secondaryColor}
                    onChange={(e) => setSecondaryColor(e.target.value)}
                    style={{
                      height: 40,
                      width: 80,
                      borderRadius: 4,
                      border: "1px solid #ccc",
                      cursor: "pointer",
                    }}
                  />
                  <TextField
                    value={secondaryColor}
                    onChange={(e) => setSecondaryColor(e.target.value)}
                    placeholder="#7c3aed"
                    size="small"
                    fullWidth
                    sx={{ fontFamily: "monospace" }}
                  />
                </Stack>
                <Typography
                  variant="caption"
                  color="text.secondary"
                >
                  Secondary elements
                </Typography>
              </Box>

              <Box>
                <Typography
                  variant="body2"
                  fontWeight="500"
                  gutterBottom
                >
                  Accent Color
                </Typography>
                <Stack
                  direction="row"
                  spacing={1}
                  sx={{ mb: 0.5 }}
                >
                  <input
                    type="color"
                    value={accentColor}
                    onChange={(e) => setAccentColor(e.target.value)}
                    style={{
                      height: 40,
                      width: 80,
                      borderRadius: 4,
                      border: "1px solid #ccc",
                      cursor: "pointer",
                    }}
                  />
                  <TextField
                    value={accentColor}
                    onChange={(e) => setAccentColor(e.target.value)}
                    placeholder="#059669"
                    size="small"
                    fullWidth
                    sx={{ fontFamily: "monospace" }}
                  />
                </Stack>
                <Typography
                  variant="caption"
                  color="text.secondary"
                >
                  Success states and badges
                </Typography>
              </Box>
            </Box>

            <Paper
              sx={{
                bgcolor: "grey.50",
                border: 1,
                borderColor: "divider",
                p: 2,
                mb: 2,
              }}
            >
              <Typography
                variant="body2"
                fontWeight="500"
                gutterBottom
              >
                Preview:
              </Typography>
              <Stack
                direction="row"
                spacing={1}
                flexWrap="wrap"
                useFlexGap
              >
                <Button
                  sx={{
                    bgcolor: primaryColor,
                    color: "white",
                    "&:hover": { bgcolor: primaryColor },
                  }}
                  size="small"
                >
                  Primary Button
                </Button>
                <Button
                  sx={{
                    bgcolor: secondaryColor,
                    color: "white",
                    "&:hover": { bgcolor: secondaryColor },
                  }}
                  size="small"
                >
                  Secondary Button
                </Button>
                <Chip
                  label="Accent Badge"
                  sx={{ bgcolor: accentColor, color: "white" }}
                  size="small"
                />
              </Stack>
            </Paper>

            {updateThemeMutation.isSuccess && (
              <Alert
                severity="success"
                sx={{ mb: 2 }}
              >
                Theme colors updated successfully!
              </Alert>
            )}

            {updateThemeMutation.isError && (
              <Alert
                severity="error"
                sx={{ mb: 2 }}
              >
                Failed to update theme colors. Please try again.
              </Alert>
            )}

            <Button
              type="submit"
              variant="contained"
              disabled={updateThemeMutation.isPending}
              sx={{ width: { xs: "100%", sm: "auto" } }}
            >
              {updateThemeMutation.isPending
                ? "Saving..."
                : "Save Theme Colors"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Stripe Configuration */}
      <Card sx={{ mb: 3 }}>
        <CardContent sx={{ borderBottom: 1, borderColor: "divider" }}>
          <Typography
            variant="h6"
            fontWeight="bold"
          >
            Payment Configuration
          </Typography>
        </CardContent>
        <CardContent>
          <Stack spacing={2}>
            <Stack
              direction={{ xs: "column", sm: "row" }}
              justifyContent="space-between"
              alignItems={{ xs: "stretch", sm: "center" }}
              spacing={2}
            >
              <Box sx={{ flex: 1 }}>
                <Typography
                  fontWeight="500"
                  gutterBottom
                >
                  Stripe Keys
                </Typography>
                <Box>
                  {stripeKeyStatus?.hasStripeKeys ? (
                    <Stack spacing={1}>
                      <Box>
                        <Chip
                          label="✓ Configured"
                          color="success"
                          size="small"
                        />
                      </Box>
                      <Stack spacing={0.5}>
                        <Stack
                          direction="row"
                          spacing={1}
                          alignItems="center"
                        >
                          <Typography
                            variant="caption"
                            color="text.secondary"
                            sx={{ width: 96 }}
                          >
                            Publishable:
                          </Typography>
                          <Typography
                            variant="caption"
                            fontFamily="monospace"
                          >
                            {stripeKeyStatus.publishableKeyMasked}
                          </Typography>
                        </Stack>
                        <Stack
                          direction="row"
                          spacing={1}
                          alignItems="center"
                        >
                          <Typography
                            variant="caption"
                            color="text.secondary"
                            sx={{ width: 96 }}
                          >
                            Secret:
                          </Typography>
                          <Typography
                            variant="caption"
                            fontFamily="monospace"
                          >
                            {stripeKeyStatus.secretKeyMasked}
                          </Typography>
                        </Stack>
                      </Stack>
                    </Stack>
                  ) : (
                    <Chip
                      label="Not configured"
                      color="warning"
                      size="small"
                    />
                  )}
                </Box>
              </Box>
              <Stack
                direction="row"
                spacing={1}
              >
                <Button
                  variant="contained"
                  color="error"
                  onClick={() => setIsStripeKeyModalOpen(true)}
                  sx={{ width: { xs: "100%", sm: "auto" } }}
                >
                  {stripeKeyStatus?.hasStripeKeys ? "Update Keys" : "Add Keys"}
                </Button>
                {stripeKeyStatus?.hasStripeKeys && (
                  <Button
                    variant="outlined"
                    color="error"
                    onClick={handleRemoveStripeKey}
                  >
                    Remove
                  </Button>
                )}
              </Stack>
            </Stack>

            <Paper sx={{ bgcolor: "grey.50", p: 2 }}>
              <Stack spacing={1.5}>
                <Box>
                  <Typography
                    variant="caption"
                    fontWeight="600"
                    gutterBottom
                    display="block"
                  >
                    ⚠️ Security Notice:
                  </Typography>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                  >
                    The Stripe keys are encrypted and stored securely. Only
                    restaurant admins can manage these keys.
                  </Typography>
                </Box>
                <Box>
                  <Typography
                    variant="caption"
                    fontWeight="600"
                    gutterBottom
                    display="block"
                  >
                    📘 Where to find your Stripe keys:
                  </Typography>
                  <Box
                    component="ol"
                    sx={{ pl: 2.5, m: 0 }}
                  >
                    <Typography
                      component="li"
                      variant="caption"
                      color="text.secondary"
                    >
                      Log in to your Stripe Dashboard
                    </Typography>
                    <Typography
                      component="li"
                      variant="caption"
                      color="text.secondary"
                    >
                      Go to Developers → API keys
                    </Typography>
                    <Typography
                      component="li"
                      variant="caption"
                      color="text.secondary"
                    >
                      Copy the "Publishable key" (starts with pk_test_ or
                      pk_live_)
                    </Typography>
                    <Typography
                      component="li"
                      variant="caption"
                      color="text.secondary"
                    >
                      Copy the "Secret key" (starts with sk_test_ or sk_live_)
                    </Typography>
                    <Typography
                      component="li"
                      variant="caption"
                      color="text.secondary"
                    >
                      Paste both here to enable payment processing
                    </Typography>
                  </Box>
                </Box>
              </Stack>
            </Paper>
          </Stack>
        </CardContent>
      </Card>

      {/* Stripe Key Modal */}
      <Dialog
        open={isStripeKeyModalOpen}
        onClose={() => {
          setIsStripeKeyModalOpen(false);
          setStripePublishableKeyInput("");
          setStripeSecretKeyInput("");
        }}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>
          {stripeKeyStatus?.hasStripeKeys ? "Update" : "Add"} Stripe Keys
        </DialogTitle>
        <form onSubmit={handleStripeKeyUpdate}>
          <DialogContent>
            <Stack spacing={2.5}>
              <TextField
                label="Publishable Key"
                type="text"
                required
                fullWidth
                value={stripePublishableKeyInput}
                onChange={(e) => setStripePublishableKeyInput(e.target.value)}
                placeholder="pk_test_... or pk_live_..."
                InputProps={{ sx: { fontFamily: "monospace" } }}
                helperText="Enter your Stripe publishable key (starts with pk_test_ or pk_live_)"
              />

              <TextField
                label="Secret Key"
                type="password"
                required
                fullWidth
                value={stripeSecretKeyInput}
                onChange={(e) => setStripeSecretKeyInput(e.target.value)}
                placeholder="sk_test_... or sk_live_..."
                InputProps={{ sx: { fontFamily: "monospace" } }}
                helperText="Enter your Stripe secret key (starts with sk_test_ or sk_live_)"
              />

              <Alert
                severity="warning"
                icon={<WarningIcon />}
              >
                <Typography
                  variant="caption"
                  fontWeight="600"
                >
                  Security:
                </Typography>
                <Typography
                  variant="caption"
                  display="block"
                >
                  Both keys will be encrypted before storage. Both keys must be
                  from the same environment (test or live). Never share your
                  secret key with anyone.
                </Typography>
              </Alert>

              {updateStripeKeyMutation.isError && (
                <Alert severity="error">
                  {updateStripeKeyMutation.error?.message ||
                    "Failed to update Stripe keys. Please check the key formats and ensure both are from the same environment."}
                </Alert>
              )}
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button
              onClick={() => {
                setIsStripeKeyModalOpen(false);
                setStripePublishableKeyInput("");
                setStripeSecretKeyInput("");
              }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={updateStripeKeyMutation.isPending}
            >
              {updateStripeKeyMutation.isPending
                ? "Saving..."
                : stripeKeyStatus?.hasStripeKey
                  ? "Update Key"
                  : "Add Key"}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Order Warning Thresholds */}
      <Card sx={{ mb: 3 }}>
        <CardContent sx={{ borderBottom: 1, borderColor: "divider" }}>
          <Typography
            variant="h6"
            fontWeight="bold"
            gutterBottom
          >
            Order Warning Thresholds
          </Typography>
          <Typography
            variant="body2"
            color="text.secondary"
          >
            Configure time thresholds to show warning indicators for orders that
            have been waiting too long
          </Typography>
        </CardContent>
        <CardContent>
          <form onSubmit={handleWarningThresholdsUpdate}>
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", md: "repeat(3, 1fr)" },
                gap: 2,
                mb: 2,
              }}
            >
              <Box>
                <TextField
                  label="First Warning (minutes)"
                  type="number"
                  fullWidth
                  inputProps={{ min: 1, max: 60 }}
                  value={warningThreshold1}
                  onChange={(e) => setWarningThreshold1(Number(e.target.value))}
                  helperText="Yellow indicator"
                />
              </Box>

              <Box>
                <TextField
                  label="Second Warning (minutes)"
                  type="number"
                  fullWidth
                  inputProps={{ min: 1, max: 60 }}
                  value={warningThreshold2}
                  onChange={(e) => setWarningThreshold2(Number(e.target.value))}
                  helperText="Orange indicator"
                />
              </Box>

              <Box>
                <TextField
                  label="Third Warning (minutes)"
                  type="number"
                  fullWidth
                  inputProps={{ min: 1, max: 60 }}
                  value={warningThreshold3}
                  onChange={(e) => setWarningThreshold3(Number(e.target.value))}
                  helperText="Red indicator"
                />
              </Box>
            </Box>

            {showThresholdsSuccess && (
              <Alert
                severity="success"
                sx={{ mb: 2 }}
              >
                Warning thresholds updated successfully!
              </Alert>
            )}

            <Button
              type="submit"
              variant="contained"
              disabled={updateWarningThresholdsMutation.isPending}
              sx={{ width: { xs: "100%", sm: "auto" } }}
            >
              {updateWarningThresholdsMutation.isPending
                ? "Saving..."
                : "Save Warning Thresholds"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Default Language */}
      <Card sx={{ mb: 3 }}>
        <CardContent sx={{ borderBottom: 1, borderColor: "divider" }}>
          <Typography
            variant="h6"
            fontWeight="bold"
            gutterBottom
          >
            Customer Default Language
          </Typography>
          <Typography
            variant="body2"
            color="text.secondary"
          >
            Set the default language for customer-facing pages (menu, orders)
          </Typography>
        </CardContent>
        <CardContent>
          <form onSubmit={handleDefaultLanguageUpdate}>
            <FormControl
              fullWidth
              sx={{ mb: 3 }}
            >
              <InputLabel>Default Language</InputLabel>
              <Select
                value={defaultLanguage}
                label="Default Language"
                onChange={(e) => setDefaultLanguage(e.target.value)}
              >
                <MenuItem value="en">English</MenuItem>
                <MenuItem value="es">Español</MenuItem>
                <MenuItem value="fr">Français</MenuItem>
                <MenuItem value="ja">日本語</MenuItem>
              </Select>
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{ mt: 1 }}
              >
                Customers will see the menu and orders in this language
              </Typography>
            </FormControl>

            {showLanguageSuccess && (
              <Alert
                severity="success"
                sx={{ mb: 2 }}
              >
                Default language updated successfully!
              </Alert>
            )}

            <Button
              type="submit"
              variant="contained"
              disabled={updateDefaultLanguageMutation.isPending}
              sx={{ width: { xs: "100%", sm: "auto" } }}
            >
              {updateDefaultLanguageMutation.isPending
                ? "Saving..."
                : "Save Default Language"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Tip Settings */}
      <Card sx={{ mb: 3 }}>
        <CardContent sx={{ borderBottom: 1, borderColor: "divider" }}>
          <Typography
            variant="h6"
            fontWeight="bold"
            gutterBottom
          >
            Tip Settings
          </Typography>
          <Typography
            variant="body2"
            color="text.secondary"
          >
            Enable or disable customer tips for your restaurant
          </Typography>
        </CardContent>
        <CardContent>
          <form onSubmit={handleTipSettingsUpdate}>
            <Box sx={{ mb: 3 }}>
              <FormControlLabel
                control={
                  <Checkbox
                    checked={tipsEnabled}
                    onChange={(e) => setTipsEnabled(e.target.checked)}
                  />
                }
                label={
                  <Box>
                    <Typography fontWeight="500">
                      Allow customers to add tips
                    </Typography>
                    <Typography
                      variant="body2"
                      color="text.secondary"
                    >
                      When enabled, customers will see a tip option before
                      payment with preset percentages (0%, 10%, 15%, 18%) or
                      custom amount
                    </Typography>
                  </Box>
                }
              />
            </Box>

            {showTipsSuccess && (
              <Alert
                severity="success"
                sx={{ mb: 2 }}
              >
                Tip settings updated successfully!
              </Alert>
            )}

            <Button
              type="submit"
              variant="contained"
              disabled={updateTipSettingsMutation.isPending}
              sx={{ width: { xs: "100%", sm: "auto" } }}
            >
              {updateTipSettingsMutation.isPending
                ? "Saving..."
                : "Save Tip Settings"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </Container>
  );
}
