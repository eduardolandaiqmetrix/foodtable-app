"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import { useEffect, useState } from "react";
import { PermissionGate } from "@/components/PermissionGate";
import { Permission } from "@/lib/permissions";
import {
  Box,
  Container,
  Typography,
  Button,
  Card,
  CardContent,
  Stack,
  TextField,
  Paper,
  Divider,
  Alert,
  Tabs,
  Tab,
  Slider,
} from "@mui/material";
import {
  Palette as PaletteIcon,
  Save as SaveIcon,
  Refresh as RefreshIcon,
  Visibility as VisibilityIcon,
} from "@mui/icons-material";
import { createTheme, ThemeProvider } from "@mui/material/styles";

// Preset theme palettes
const THEME_PRESETS = [
  {
    name: "Classic Italian",
    description: "Traditional red, green, and white for Italian cuisine",
    primaryColor: "#d32f2f",
    secondaryColor: "#2e7d32",
    accentColor: "#ffa726",
    errorColor: "#c62828",
    warningColor: "#f57c00",
    infoColor: "#1976d2",
    successColor: "#388e3c",
    backgroundColor: "#ffffff",
    surfaceColor: "#fff8f0",
  },
  {
    name: "Modern Japanese",
    description: "Minimalist with traditional Japanese aesthetic",
    primaryColor: "#c62828",
    secondaryColor: "#1a1a1a",
    accentColor: "#ffd54f",
    errorColor: "#d32f2f",
    warningColor: "#ff6f00",
    infoColor: "#0288d1",
    successColor: "#388e3c",
    backgroundColor: "#ffffff",
    surfaceColor: "#f5f5f5",
  },
  {
    name: "Vibrant Mexican",
    description: "Bold and colorful fiesta atmosphere",
    primaryColor: "#d84315",
    secondaryColor: "#fbc02d",
    accentColor: "#7cb342",
    errorColor: "#c62828",
    warningColor: "#f57c00",
    infoColor: "#0288d1",
    successColor: "#689f38",
    backgroundColor: "#fff8e1",
    surfaceColor: "#fffde7",
  },
  {
    name: "Coastal Seafood",
    description: "Fresh ocean blues and aqua tones",
    primaryColor: "#0277bd",
    secondaryColor: "#00acc1",
    accentColor: "#26c6da",
    errorColor: "#d32f2f",
    warningColor: "#f57c00",
    infoColor: "#0288d1",
    successColor: "#00897b",
    backgroundColor: "#ffffff",
    surfaceColor: "#e0f7fa",
  },
  {
    name: "Premium Steakhouse",
    description: "Rich, sophisticated dark tones",
    primaryColor: "#3e2723",
    secondaryColor: "#8d6e63",
    accentColor: "#d4af37",
    errorColor: "#c62828",
    warningColor: "#f57c00",
    infoColor: "#455a64",
    successColor: "#558b2f",
    backgroundColor: "#1a1a1a",
    surfaceColor: "#2c2c2c",
  },
  {
    name: "Fresh Café",
    description: "Warm, inviting coffee shop vibes",
    primaryColor: "#5d4037",
    secondaryColor: "#8d6e63",
    accentColor: "#ff8a65",
    errorColor: "#d32f2f",
    warningColor: "#f57c00",
    infoColor: "#0288d1",
    successColor: "#689f38",
    backgroundColor: "#faf8f3",
    surfaceColor: "#f5f0e8",
  },
  {
    name: "Mediterranean Bistro",
    description: "Sunny yellows and Mediterranean blues",
    primaryColor: "#1976d2",
    secondaryColor: "#fdd835",
    accentColor: "#26a69a",
    errorColor: "#d32f2f",
    warningColor: "#f9a825",
    infoColor: "#0288d1",
    successColor: "#66bb6a",
    backgroundColor: "#ffffff",
    surfaceColor: "#fffde7",
  },
  {
    name: "Thai Spice",
    description: "Exotic reds and golds of Thai cuisine",
    primaryColor: "#c62828",
    secondaryColor: "#d4af37",
    accentColor: "#f57f17",
    errorColor: "#b71c1c",
    warningColor: "#ff6f00",
    infoColor: "#0277bd",
    successColor: "#388e3c",
    backgroundColor: "#ffffff",
    surfaceColor: "#fff9c4",
  },
  {
    name: "French Elegance",
    description: "Sophisticated burgundy and cream tones",
    primaryColor: "#880e4f",
    secondaryColor: "#4a148c",
    accentColor: "#d4af37",
    errorColor: "#c62828",
    warningColor: "#f57c00",
    infoColor: "#5e35b1",
    successColor: "#388e3c",
    backgroundColor: "#fffbf5",
    surfaceColor: "#f3e5f5",
  },
  {
    name: "BBQ Smokehouse",
    description: "Rustic browns and smoky reds",
    primaryColor: "#bf360c",
    secondaryColor: "#4e342e",
    accentColor: "#ff6f00",
    errorColor: "#c62828",
    warningColor: "#e65100",
    infoColor: "#455a64",
    successColor: "#558b2f",
    backgroundColor: "#fff8e1",
    surfaceColor: "#efebe9",
  },
  {
    name: "Vegan Garden",
    description: "Fresh greens and natural earth tones",
    primaryColor: "#558b2f",
    secondaryColor: "#7cb342",
    accentColor: "#9ccc65",
    errorColor: "#c62828",
    warningColor: "#f9a825",
    infoColor: "#0288d1",
    successColor: "#66bb6a",
    backgroundColor: "#ffffff",
    surfaceColor: "#f1f8e9",
  },
  {
    name: "Urban Fast Casual",
    description: "Modern, energetic with bold accents",
    primaryColor: "#e91e63",
    secondaryColor: "#9c27b0",
    accentColor: "#ff9800",
    errorColor: "#d32f2f",
    warningColor: "#f57c00",
    infoColor: "#00bcd4",
    successColor: "#4caf50",
    backgroundColor: "#ffffff",
    surfaceColor: "#fafafa",
  },
];

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;
  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      {...other}
    >
      {value === index && <Box sx={{ py: 3 }}>{children}</Box>}
    </div>
  );
}

export default function ThemeSettingsPage() {
  const queryClient = useQueryClient();
  const [tabValue, setTabValue] = useState(0);
  const [showPreview, setShowPreview] = useState(true);

  // Color states
  const [primaryColor, setPrimaryColor] = useState("#2563eb");
  const [secondaryColor, setSecondaryColor] = useState("#7c3aed");
  const [accentColor, setAccentColor] = useState("#059669");
  const [errorColor, setErrorColor] = useState("#dc2626");
  const [warningColor, setWarningColor] = useState("#f59e0b");
  const [infoColor, setInfoColor] = useState("#3b82f6");
  const [successColor, setSuccessColor] = useState("#10b981");
  const [backgroundColor, setBackgroundColor] = useState("#ffffff");
  const [surfaceColor, setSurfaceColor] = useState("#f9fafb");

  // Typography states
  const [fontFamily, setFontFamily] = useState("Roboto, Arial, sans-serif");
  const [fontSize, setFontSize] = useState(14);
  const [h1Size, setH1Size] = useState(32);
  const [h2Size, setH2Size] = useState(28);
  const [h3Size, setH3Size] = useState(24);

  // Layout states
  const [borderRadius, setBorderRadius] = useState(8);
  const [elevation, setElevation] = useState(2);
  const [borderWidth, setBorderWidth] = useState(1);
  const [borderColor, setBorderColor] = useState("#e5e7eb");

  const { data: theme } = useQuery({
    queryKey: ["restaurant-theme"],
    queryFn: async () => {
      const response = await api.get("/admin/restaurant/theme");
      return response.data;
    },
  });

  useEffect(() => {
    if (theme) {
      setPrimaryColor(theme.primaryColor || "#2563eb");
      setSecondaryColor(theme.secondaryColor || "#7c3aed");
      setAccentColor(theme.accentColor || "#059669");
      setErrorColor(theme.errorColor || "#dc2626");
      setWarningColor(theme.warningColor || "#f59e0b");
      setInfoColor(theme.infoColor || "#3b82f6");
      setSuccessColor(theme.successColor || "#10b981");
      setBackgroundColor(theme.backgroundColor || "#ffffff");
      setSurfaceColor(theme.surfaceColor || "#f9fafb");
      setFontFamily(theme.fontFamily || "Roboto, Arial, sans-serif");
      setFontSize(theme.fontSize || 14);
      setH1Size(theme.h1Size || 32);
      setH2Size(theme.h2Size || 28);
      setH3Size(theme.h3Size || 24);
      setBorderRadius(theme.borderRadius || 8);
      setElevation(theme.elevation || 2);
      setBorderWidth(theme.borderWidth || 1);
      setBorderColor(theme.borderColor || "#e5e7eb");
    }
  }, [theme]);

  const updateThemeMutation = useMutation({
    mutationFn: async (themeData: any) => {
      const response = await api.patch("/admin/restaurant/theme", themeData);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["restaurant-theme"] });
      queryClient.invalidateQueries({ queryKey: ["restaurant-settings"] });
    },
  });

  const handleSaveTheme = () => {
    updateThemeMutation.mutate({
      primaryColor,
      secondaryColor,
      accentColor,
      errorColor,
      warningColor,
      infoColor,
      successColor,
      backgroundColor,
      surfaceColor,
      fontFamily,
      fontSize,
      h1Size,
      h2Size,
      h3Size,
      borderRadius,
      elevation,
      borderWidth,
      borderColor,
    });
  };

  const handleResetToDefaults = () => {
    setPrimaryColor("#2563eb");
    setSecondaryColor("#7c3aed");
    setAccentColor("#059669");
    setErrorColor("#dc2626");
    setWarningColor("#f59e0b");
    setInfoColor("#3b82f6");
    setSuccessColor("#10b981");
    setBackgroundColor("#ffffff");
    setSurfaceColor("#f9fafb");
    setFontFamily("Roboto, Arial, sans-serif");
    setFontSize(14);
    setH1Size(32);
    setH2Size(28);
    setH3Size(24);
    setBorderRadius(8);
    setElevation(2);
    setBorderWidth(1);
    setBorderColor("#e5e7eb");
  };

  const applyPreset = (preset: (typeof THEME_PRESETS)[0]) => {
    setPrimaryColor(preset.primaryColor);
    setSecondaryColor(preset.secondaryColor);
    setAccentColor(preset.accentColor);
    setErrorColor(preset.errorColor);
    setWarningColor(preset.warningColor);
    setInfoColor(preset.infoColor);
    setSuccessColor(preset.successColor);
    setBackgroundColor(preset.backgroundColor);
    setSurfaceColor(preset.surfaceColor);
  };

  const previewTheme = createTheme({
    palette: {
      primary: { main: primaryColor },
      secondary: { main: secondaryColor },
      success: { main: successColor },
      error: { main: errorColor },
      warning: { main: warningColor },
      info: { main: infoColor },
      background: {
        default: backgroundColor,
        paper: surfaceColor,
      },
    },
    typography: {
      fontFamily: fontFamily,
      fontSize: fontSize,
      h1: { fontSize: `${h1Size}px` },
      h2: { fontSize: `${h2Size}px` },
      h3: { fontSize: `${h3Size}px` },
    },
    shape: {
      borderRadius: borderRadius,
    },
  });

  const ColorPicker = ({ label, value, onChange, description }: any) => (
    <Stack spacing={1}>
      <Typography
        variant="subtitle2"
        fontWeight="bold"
      >
        {label}
      </Typography>
      <Typography
        variant="caption"
        color="text.secondary"
      >
        {description}
      </Typography>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={2}
        alignItems={{ xs: "stretch", sm: "center" }}
      >
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          style={{
            width: "100%",
            maxWidth: 60,
            height: 60,
            border: "2px solid #ccc",
            borderRadius: 8,
            cursor: "pointer",
          }}
        />
        <TextField
          value={value}
          onChange={(e) => onChange(e.target.value)}
          size="small"
          fullWidth
          placeholder="#000000"
        />
      </Stack>
    </Stack>
  );

  return (
    <PermissionGate permission={Permission.EDIT_THEME}>
      <Container
        maxWidth="xl"
        sx={{ py: 4 }}
      >
        <Stack
          spacing={3}
          sx={{ mb: 3 }}
        >
          <Box>
            <Typography
              variant="h4"
              component="h1"
              fontWeight="bold"
            >
              Theme Settings
            </Typography>
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ mt: 0.5 }}
            >
              Customize your restaurant's appearance for customer-facing pages
            </Typography>
          </Box>
          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={2}
            sx={{ width: "100%" }}
          >
            <Button
              variant="outlined"
              startIcon={<VisibilityIcon />}
              onClick={() => setShowPreview(!showPreview)}
              fullWidth={{ xs: true, sm: false }}
              sx={{ minWidth: { sm: 150 } }}
            >
              {showPreview ? "Hide" : "Show"} Preview
            </Button>
            <Button
              variant="outlined"
              startIcon={<RefreshIcon />}
              onClick={handleResetToDefaults}
              fullWidth={{ xs: true, sm: false }}
              sx={{ minWidth: { sm: 180 } }}
            >
              Reset to Defaults
            </Button>
            <Button
              variant="contained"
              startIcon={<SaveIcon />}
              onClick={handleSaveTheme}
              disabled={updateThemeMutation.isPending}
              fullWidth={{ xs: true, sm: false }}
              sx={{ minWidth: { sm: 150 } }}
            >
              {updateThemeMutation.isPending ? "Saving..." : "Save Theme"}
            </Button>
          </Stack>
        </Stack>

        {updateThemeMutation.isSuccess && (
          <Alert
            severity="success"
            sx={{ mb: 3 }}
          >
            Theme updated successfully!
          </Alert>
        )}
        {updateThemeMutation.isError && (
          <Alert
            severity="error"
            sx={{ mb: 3 }}
          >
            Failed to update theme. Please try again.
          </Alert>
        )}

        <Box sx={{ borderBottom: 1, borderColor: "divider", mb: 3 }}>
          <Tabs
            value={tabValue}
            onChange={(e, newValue) => setTabValue(newValue)}
          >
            <Tab label="Colors" />
            <Tab label="Typography" />
            <Tab label="Layout & Borders" />
          </Tabs>
        </Box>

        <TabPanel
          value={tabValue}
          index={0}
        >
          <Stack spacing={4}>
            <Card>
              <CardContent>
                <Typography
                  variant="h6"
                  fontWeight="bold"
                  sx={{ mb: 2 }}
                >
                  Theme Presets
                </Typography>
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ mb: 3 }}
                >
                  Choose from pre-made color combinations or customize your own
                  below
                </Typography>
                <Box
                  sx={{
                    display: "grid",
                    gridTemplateColumns: {
                      xs: "1fr",
                      sm: "repeat(2, 1fr)",
                      md: "repeat(3, 1fr)",
                      lg: "repeat(4, 1fr)",
                    },
                    gap: 2,
                  }}
                >
                  {THEME_PRESETS.map((preset) => (
                    <Card
                      key={preset.name}
                      sx={{
                        cursor: "pointer",
                        transition: "all 0.2s",
                        border: "2px solid",
                        borderColor: "transparent",
                        "&:hover": {
                          borderColor: "primary.main",
                          transform: "translateY(-2px)",
                          boxShadow: 3,
                        },
                      }}
                      onClick={() => applyPreset(preset)}
                    >
                      <CardContent>
                        <Typography
                          variant="subtitle2"
                          fontWeight="bold"
                          sx={{ mb: 0.5 }}
                        >
                          {preset.name}
                        </Typography>
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          sx={{ mb: 2, display: "block" }}
                        >
                          {preset.description}
                        </Typography>
                        <Stack
                          direction="row"
                          spacing={0.5}
                          sx={{ mb: 1 }}
                        >
                          <Box
                            sx={{
                              width: 24,
                              height: 24,
                              borderRadius: 1,
                              backgroundColor: preset.primaryColor,
                              border: "1px solid #ddd",
                            }}
                          />
                          <Box
                            sx={{
                              width: 24,
                              height: 24,
                              borderRadius: 1,
                              backgroundColor: preset.secondaryColor,
                              border: "1px solid #ddd",
                            }}
                          />
                          <Box
                            sx={{
                              width: 24,
                              height: 24,
                              borderRadius: 1,
                              backgroundColor: preset.accentColor,
                              border: "1px solid #ddd",
                            }}
                          />
                          <Box
                            sx={{
                              width: 24,
                              height: 24,
                              borderRadius: 1,
                              backgroundColor: preset.successColor,
                              border: "1px solid #ddd",
                            }}
                          />
                        </Stack>
                      </CardContent>
                    </Card>
                  ))}
                </Box>
              </CardContent>
            </Card>

            <Card>
              <CardContent>
                <Typography
                  variant="h6"
                  fontWeight="bold"
                  sx={{ mb: 3 }}
                >
                  Primary Colors
                </Typography>
                <Stack
                  direction={{ xs: "column", md: "row" }}
                  spacing={3}
                >
                  <Box sx={{ flex: 1 }}>
                    <ColorPicker
                      label="Primary Color"
                      value={primaryColor}
                      onChange={setPrimaryColor}
                      description="Main brand color for buttons and key elements"
                    />
                  </Box>
                  <Box sx={{ flex: 1 }}>
                    <ColorPicker
                      label="Secondary Color"
                      value={secondaryColor}
                      onChange={setSecondaryColor}
                      description="Supporting color for secondary actions"
                    />
                  </Box>
                  <Box sx={{ flex: 1 }}>
                    <ColorPicker
                      label="Accent Color"
                      value={accentColor}
                      onChange={setAccentColor}
                      description="Highlight color for special elements"
                    />
                  </Box>
                </Stack>
              </CardContent>
            </Card>

            <Card>
              <CardContent>
                <Typography
                  variant="h6"
                  fontWeight="bold"
                  sx={{ mb: 3 }}
                >
                  Semantic Colors
                </Typography>
                <Stack
                  direction={{ xs: "column", md: "row" }}
                  spacing={3}
                  sx={{ mb: 3 }}
                >
                  <Box sx={{ flex: 1 }}>
                    <ColorPicker
                      label="Success Color"
                      value={successColor}
                      onChange={setSuccessColor}
                      description="For success messages and confirmations"
                    />
                  </Box>
                  <Box sx={{ flex: 1 }}>
                    <ColorPicker
                      label="Error Color"
                      value={errorColor}
                      onChange={setErrorColor}
                      description="For error messages and alerts"
                    />
                  </Box>
                </Stack>
                <Stack
                  direction={{ xs: "column", md: "row" }}
                  spacing={3}
                >
                  <Box sx={{ flex: 1 }}>
                    <ColorPicker
                      label="Warning Color"
                      value={warningColor}
                      onChange={setWarningColor}
                      description="For warnings and cautions"
                    />
                  </Box>
                  <Box sx={{ flex: 1 }}>
                    <ColorPicker
                      label="Info Color"
                      value={infoColor}
                      onChange={setInfoColor}
                      description="For informational messages"
                    />
                  </Box>
                </Stack>
              </CardContent>
            </Card>

            <Card>
              <CardContent>
                <Typography
                  variant="h6"
                  fontWeight="bold"
                  sx={{ mb: 3 }}
                >
                  Background Colors
                </Typography>
                <Stack
                  direction={{ xs: "column", md: "row" }}
                  spacing={3}
                >
                  <Box sx={{ flex: 1 }}>
                    <ColorPicker
                      label="Background Color"
                      value={backgroundColor}
                      onChange={setBackgroundColor}
                      description="Main page background color"
                    />
                  </Box>
                  <Box sx={{ flex: 1 }}>
                    <ColorPicker
                      label="Surface Color"
                      value={surfaceColor}
                      onChange={setSurfaceColor}
                      description="Card and panel background color"
                    />
                  </Box>
                </Stack>
              </CardContent>
            </Card>
          </Stack>
        </TabPanel>

        <TabPanel
          value={tabValue}
          index={1}
        >
          <Card>
            <CardContent>
              <Typography
                variant="h6"
                fontWeight="bold"
                sx={{ mb: 3 }}
              >
                Typography Settings
              </Typography>
              <Stack spacing={3}>
                <Box>
                  <Typography
                    variant="subtitle2"
                    fontWeight="bold"
                    sx={{ mb: 1 }}
                  >
                    Font Family
                  </Typography>
                  <TextField
                    fullWidth
                    value={fontFamily}
                    onChange={(e) => setFontFamily(e.target.value)}
                    placeholder="Roboto, Arial, sans-serif"
                    helperText="Enter font family names separated by commas"
                  />
                </Box>

                <Box>
                  <Typography
                    variant="subtitle2"
                    fontWeight="bold"
                    sx={{ mb: 1 }}
                  >
                    Base Font Size: {fontSize}px
                  </Typography>
                  <Slider
                    value={fontSize}
                    onChange={(e, value) => setFontSize(value as number)}
                    min={12}
                    max={18}
                    step={1}
                    marks
                    valueLabelDisplay="auto"
                  />
                </Box>

                <Divider />

                <Typography
                  variant="subtitle1"
                  fontWeight="bold"
                >
                  Heading Sizes
                </Typography>

                <Box>
                  <Typography
                    variant="subtitle2"
                    fontWeight="bold"
                    sx={{ mb: 1 }}
                  >
                    H1 Size: {h1Size}px
                  </Typography>
                  <Slider
                    value={h1Size}
                    onChange={(e, value) => setH1Size(value as number)}
                    min={24}
                    max={48}
                    step={2}
                    marks
                    valueLabelDisplay="auto"
                  />
                </Box>

                <Box>
                  <Typography
                    variant="subtitle2"
                    fontWeight="bold"
                    sx={{ mb: 1 }}
                  >
                    H2 Size: {h2Size}px
                  </Typography>
                  <Slider
                    value={h2Size}
                    onChange={(e, value) => setH2Size(value as number)}
                    min={20}
                    max={40}
                    step={2}
                    marks
                    valueLabelDisplay="auto"
                  />
                </Box>

                <Box>
                  <Typography
                    variant="subtitle2"
                    fontWeight="bold"
                    sx={{ mb: 1 }}
                  >
                    H3 Size: {h3Size}px
                  </Typography>
                  <Slider
                    value={h3Size}
                    onChange={(e, value) => setH3Size(value as number)}
                    min={18}
                    max={36}
                    step={2}
                    marks
                    valueLabelDisplay="auto"
                  />
                </Box>
              </Stack>
            </CardContent>
          </Card>
        </TabPanel>

        <TabPanel
          value={tabValue}
          index={2}
        >
          <Card>
            <CardContent>
              <Typography
                variant="h6"
                fontWeight="bold"
                sx={{ mb: 3 }}
              >
                Layout & Border Settings
              </Typography>
              <Stack spacing={3}>
                <Box>
                  <Typography
                    variant="subtitle2"
                    fontWeight="bold"
                    sx={{ mb: 1 }}
                  >
                    Border Radius: {borderRadius}px
                  </Typography>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{ mb: 2, display: "block" }}
                  >
                    Roundness of corners for cards, buttons, and inputs
                  </Typography>
                  <Slider
                    value={borderRadius}
                    onChange={(e, value) => setBorderRadius(value as number)}
                    min={0}
                    max={24}
                    step={2}
                    marks
                    valueLabelDisplay="auto"
                  />
                </Box>

                <Box>
                  <Typography
                    variant="subtitle2"
                    fontWeight="bold"
                    sx={{ mb: 1 }}
                  >
                    Border Width: {borderWidth}px
                  </Typography>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{ mb: 2, display: "block" }}
                  >
                    Thickness of borders
                  </Typography>
                  <Slider
                    value={borderWidth}
                    onChange={(e, value) => setBorderWidth(value as number)}
                    min={1}
                    max={4}
                    step={1}
                    marks
                    valueLabelDisplay="auto"
                  />
                </Box>

                <Box>
                  <ColorPicker
                    label="Border Color"
                    value={borderColor}
                    onChange={setBorderColor}
                    description="Default border color for elements"
                  />
                </Box>

                <Box>
                  <Typography
                    variant="subtitle2"
                    fontWeight="bold"
                    sx={{ mb: 1 }}
                  >
                    Elevation: {elevation}
                  </Typography>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{ mb: 2, display: "block" }}
                  >
                    Shadow depth for cards and elevated elements
                  </Typography>
                  <Slider
                    value={elevation}
                    onChange={(e, value) => setElevation(value as number)}
                    min={0}
                    max={24}
                    step={1}
                    marks
                    valueLabelDisplay="auto"
                  />
                </Box>
              </Stack>
            </CardContent>
          </Card>
        </TabPanel>

        {showPreview && (
          <Card sx={{ mt: 3 }}>
            <CardContent>
              <Typography
                variant="h6"
                fontWeight="bold"
                sx={{ mb: 3 }}
              >
                Live Preview
              </Typography>
              <ThemeProvider theme={previewTheme}>
                <Paper
                  elevation={elevation}
                  sx={{ p: 3, bgcolor: surfaceColor }}
                >
                  <Stack spacing={3}>
                    <Box
                      sx={{
                        bgcolor: primaryColor,
                        color: "white",
                        p: 2,
                        borderRadius: `${borderRadius}px`,
                      }}
                    >
                      <Typography variant="h1">
                        {theme?.name || "Restaurant Name"}
                      </Typography>
                      <Typography>Welcome to our menu</Typography>
                    </Box>

                    <Stack
                      direction={{ xs: "column", sm: "row" }}
                      spacing={2}
                    >
                      <Paper
                        elevation={elevation}
                        sx={{
                          flex: 1,
                          p: 2,
                          borderRadius: `${borderRadius}px`,
                          border: `${borderWidth}px solid ${borderColor}`,
                        }}
                      >
                        <Typography
                          variant="h3"
                          sx={{ color: secondaryColor, mb: 1 }}
                        >
                          Sample Menu Item
                        </Typography>
                        <Typography
                          variant="body2"
                          color="text.secondary"
                          sx={{ mb: 2 }}
                        >
                          This is how menu items will appear
                        </Typography>
                        <Stack
                          direction="row"
                          justifyContent="space-between"
                          alignItems="center"
                        >
                          <Typography
                            variant="h6"
                            sx={{ color: successColor }}
                          >
                            $12.99
                          </Typography>
                          <Button
                            variant="contained"
                            size="small"
                          >
                            Add to Order
                          </Button>
                        </Stack>
                      </Paper>

                      <Paper
                        elevation={elevation}
                        sx={{
                          flex: 1,
                          p: 2,
                          borderRadius: `${borderRadius}px`,
                          border: `${borderWidth}px solid ${borderColor}`,
                        }}
                      >
                        <Typography
                          variant="h3"
                          sx={{ color: secondaryColor, mb: 1 }}
                        >
                          Featured Item
                        </Typography>
                        <Typography
                          variant="body2"
                          color="text.secondary"
                          sx={{ mb: 2 }}
                        >
                          Special of the day
                        </Typography>
                        <Stack
                          direction="row"
                          justifyContent="space-between"
                          alignItems="center"
                        >
                          <Typography
                            variant="h6"
                            sx={{ color: successColor }}
                          >
                            $18.99
                          </Typography>
                          <Button
                            variant="outlined"
                            size="small"
                            color="secondary"
                          >
                            Details
                          </Button>
                        </Stack>
                      </Paper>
                    </Stack>

                    <Stack
                      direction={{ xs: "column", sm: "row" }}
                      spacing={2}
                    >
                      <Button
                        variant="contained"
                        fullWidth
                      >
                        Primary Button
                      </Button>
                      <Button
                        variant="outlined"
                        fullWidth
                        color="secondary"
                      >
                        Secondary
                      </Button>
                      <Button
                        variant="contained"
                        fullWidth
                        color="success"
                      >
                        Success
                      </Button>
                    </Stack>

                    <Stack
                      direction={{ xs: "column", sm: "row" }}
                      spacing={{ xs: 2, sm: 1 }}
                    >
                      <Alert
                        severity="success"
                        sx={{ flex: 1 }}
                      >
                        Success message
                      </Alert>
                      <Alert
                        severity="error"
                        sx={{ flex: 1 }}
                      >
                        Error message
                      </Alert>
                      <Alert
                        severity="warning"
                        sx={{ flex: 1 }}
                      >
                        Warning message
                      </Alert>
                      <Alert
                        severity="info"
                        sx={{ flex: 1 }}
                      >
                        Info message
                      </Alert>
                    </Stack>
                  </Stack>
                </Paper>
              </ThemeProvider>
            </CardContent>
          </Card>
        )}
      </Container>
    </PermissionGate>
  );
}
