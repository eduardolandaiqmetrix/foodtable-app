"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import Link from "next/link";
import LanguagePicker from "@/components/LanguagePicker";
import DarkModeToggle from "@/components/DarkModeToggle";
import {
  Box,
  Drawer,
  AppBar,
  Toolbar,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  IconButton,
  Typography,
  Stack,
} from "@mui/material";
import {
  Menu as MenuIcon,
  Logout as LogoutIcon,
  Close as CloseIcon,
} from "@mui/icons-material";

interface NavLink {
  href: string;
  label: string;
  icon: React.ReactNode;
}

interface AppLayoutProps {
  children: React.ReactNode;
  title: string;
  userName: string;
  userRole: string;
  navLinks: NavLink[];
  onLogout: () => void;
}

export default function AppLayout({
  children,
  title,
  userName,
  userRole,
  navLinks,
  onLogout,
}: AppLayoutProps) {
  const tCommon = useTranslations("common");
  const pathname = usePathname();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Set sidebar state based on screen size on mount
  useEffect(() => {
    const handleResize = () => {
      // Open sidebar on desktop (>= 1024px), closed on mobile
      if (window.innerWidth >= 1024) {
        setIsSidebarOpen(true);
      } else {
        setIsSidebarOpen(false);
      }
    };

    // Set initial state
    handleResize();

    // Add event listener for window resize
    window.addEventListener("resize", handleResize);

    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const drawerWidth = isSidebarOpen ? 240 : 64;

  return (
    <Box sx={{ display: "flex", height: "100vh", overflow: "hidden" }}>
      {/* Desktop Drawer */}
      <Drawer
        variant="permanent"
        sx={{
          display: { xs: "none", md: "block" },
          width: drawerWidth,
          flexShrink: 0,
          "& .MuiDrawer-paper": {
            width: drawerWidth,
            boxSizing: "border-box",
            transition: "width 0.3s",
            bgcolor: "background.paper",
            borderRight: 1,
            borderColor: "divider",
          },
        }}
      >
        <Box sx={{ display: "flex", flexDirection: "column", height: "100%" }}>
          {/* Header */}
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              p: 2,
              minHeight: 64,
              borderBottom: 1,
              borderColor: "divider",
            }}
          >
            {isSidebarOpen && (
              <Typography
                variant="h6"
                noWrap
                sx={{ fontWeight: "bold" }}
              >
                {title}
              </Typography>
            )}
            <IconButton onClick={() => setIsSidebarOpen(!isSidebarOpen)}>
              <MenuIcon />
            </IconButton>
          </Box>

          {/* Navigation */}
          <List sx={{ flexGrow: 1, py: 2 }}>
            {navLinks.map((link) => (
              <ListItem
                key={link.href}
                disablePadding
              >
                <ListItemButton
                  component={Link}
                  href={link.href}
                  selected={pathname === link.href}
                  sx={{
                    borderLeft: 4,
                    borderColor:
                      pathname === link.href ? "primary.main" : "transparent",
                    "&:hover": {
                      bgcolor: "action.hover",
                    },
                    "&.Mui-selected": {
                      bgcolor: "action.selected",
                      "&:hover": {
                        bgcolor: "action.selected",
                      },
                    },
                  }}
                >
                  <ListItemIcon
                    sx={{
                      minWidth: isSidebarOpen ? 56 : "auto",
                      justifyContent: "center",
                      color:
                        pathname === link.href
                          ? "primary.main"
                          : "text.secondary",
                    }}
                  >
                    {link.icon}
                  </ListItemIcon>
                  {isSidebarOpen && (
                    <ListItemText
                      primary={link.label}
                      primaryTypographyProps={{
                        fontWeight: pathname === link.href ? 600 : 400,
                      }}
                    />
                  )}
                </ListItemButton>
              </ListItem>
            ))}
          </List>

          {/* Footer */}
          <Box
            sx={{
              borderTop: 1,
              borderColor: "divider",
              p: 2,
            }}
          >
            {isSidebarOpen ? (
              <Stack spacing={2}>
                <Stack
                  direction="row"
                  spacing={1}
                >
                  <DarkModeToggle />
                  <LanguagePicker />
                </Stack>
                <Box>
                  <Typography
                    variant="body2"
                    fontWeight={600}
                    noWrap
                  >
                    {userName}
                  </Typography>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    noWrap
                  >
                    {userRole}
                  </Typography>
                </Box>
                <ListItemButton
                  onClick={onLogout}
                  sx={{
                    color: "error.main",
                    borderRadius: 1,
                    "&:hover": { bgcolor: "error.light", color: "error.dark" },
                  }}
                >
                  <ListItemIcon sx={{ minWidth: 40, color: "error.main" }}>
                    <LogoutIcon />
                  </ListItemIcon>
                  <ListItemText primary={tCommon("logout")} />
                </ListItemButton>
              </Stack>
            ) : (
              <Stack
                spacing={1}
                alignItems="center"
              >
                <DarkModeToggle />
                <IconButton
                  onClick={onLogout}
                  color="error"
                  title={tCommon("logout")}
                >
                  <LogoutIcon />
                </IconButton>
              </Stack>
            )}
          </Box>
        </Box>
      </Drawer>

      {/* Mobile Drawer */}
      <Drawer
        variant="temporary"
        open={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        ModalProps={{ keepMounted: true }}
        sx={{
          display: { xs: "block", md: "none" },
          "& .MuiDrawer-paper": {
            width: 240,
            bgcolor: "background.paper",
          },
        }}
      >
        <Box sx={{ display: "flex", flexDirection: "column", height: "100%" }}>
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              p: 2,
              minHeight: 64,
              borderBottom: 1,
              borderColor: "divider",
            }}
          >
            <Typography
              variant="h6"
              noWrap
              sx={{ fontWeight: "bold" }}
            >
              {title}
            </Typography>
            <IconButton onClick={() => setIsSidebarOpen(false)}>
              <CloseIcon />
            </IconButton>
          </Box>

          <List sx={{ flexGrow: 1, py: 2 }}>
            {navLinks.map((link) => (
              <ListItem
                key={link.href}
                disablePadding
              >
                <ListItemButton
                  component={Link}
                  href={link.href}
                  selected={pathname === link.href}
                  onClick={() => setIsSidebarOpen(false)}
                  sx={{
                    borderLeft: 4,
                    borderColor:
                      pathname === link.href ? "primary.main" : "transparent",
                    "&:hover": {
                      bgcolor: "action.hover",
                    },
                    "&.Mui-selected": {
                      bgcolor: "action.selected",
                      "&:hover": {
                        bgcolor: "action.selected",
                      },
                    },
                  }}
                >
                  <ListItemIcon
                    sx={{
                      color:
                        pathname === link.href
                          ? "primary.main"
                          : "text.secondary",
                    }}
                  >
                    {link.icon}
                  </ListItemIcon>
                  <ListItemText
                    primary={link.label}
                    primaryTypographyProps={{
                      fontWeight: pathname === link.href ? 600 : 400,
                    }}
                  />
                </ListItemButton>
              </ListItem>
            ))}
          </List>

          <Box
            sx={{
              borderTop: 1,
              borderColor: "divider",
              p: 2,
            }}
          >
            <Stack spacing={2}>
              <Stack
                direction="row"
                spacing={1}
              >
                <DarkModeToggle />
                <LanguagePicker />
              </Stack>
              <Box>
                <Typography
                  variant="body2"
                  fontWeight={600}
                >
                  {userName}
                </Typography>
                <Typography
                  variant="caption"
                  color="text.secondary"
                >
                  {userRole}
                </Typography>
              </Box>
              <ListItemButton
                onClick={onLogout}
                sx={{
                  color: "error.main",
                  borderRadius: 1,
                  "&:hover": { bgcolor: "error.light", color: "error.dark" },
                }}
              >
                <ListItemIcon sx={{ minWidth: 40, color: "error.main" }}>
                  <LogoutIcon />
                </ListItemIcon>
                <ListItemText primary={tCommon("logout")} />
              </ListItemButton>
            </Stack>
          </Box>
        </Box>
      </Drawer>

      {/* Main Content */}
      <Box
        component="main"
        sx={{ flexGrow: 1, display: "flex", flexDirection: "column" }}
      >
        {/* Mobile Top Bar */}
        <AppBar
          position="sticky"
          elevation={2}
          sx={{
            display: { xs: "block", md: "none" },
            bgcolor: "primary.main",
            color: "primary.contrastText",
          }}
        >
          <Toolbar>
            <Stack
              direction="row"
              alignItems="center"
              spacing={1}
              sx={{ flexGrow: 1 }}
            >
              <IconButton
                edge="start"
                onClick={() => setIsSidebarOpen(true)}
                sx={{ color: "inherit" }}
              >
                <MenuIcon />
              </IconButton>
              <Box>
                <Typography
                  variant="body2"
                  noWrap
                  sx={{ color: "inherit", fontWeight: 600, lineHeight: 1.2 }}
                >
                  {userName}
                </Typography>
                <Typography
                  variant="caption"
                  noWrap
                  sx={{ color: "inherit", opacity: 0.9 }}
                >
                  {userRole}
                </Typography>
              </Box>
            </Stack>
          </Toolbar>
        </AppBar>

        {/* Page Content */}
        <Box sx={{ p: { xs: 2, sm: 3 }, flexGrow: 1, overflow: "auto" }}>
          {children}
        </Box>
      </Box>
    </Box>
  );
}
