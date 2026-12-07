"use client";

import CloseIcon from "@mui/icons-material/Close";
import LoginIcon from "@mui/icons-material/Login";
import LogoutIcon from "@mui/icons-material/Logout";
import MenuIcon from "@mui/icons-material/Menu";
import AppBar from "@mui/material/AppBar";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Container from "@mui/material/Container";
import Drawer from "@mui/material/Drawer";
import IconButton from "@mui/material/IconButton";
import Link from "@mui/material/Link";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemText from "@mui/material/ListItemText";
import Toolbar from "@mui/material/Toolbar";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";

import { useAuth } from "@/lib/auth/AuthProvider";

import { BrandMark } from "./BrandMark";

const NAV_LINKS = [
  { href: "/submit", label: "Report a case" },
  { href: "/track", label: "Track a case" },
] as const;

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { status, user, logout } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  const handleLogout = () => {
    logout();
    setDrawerOpen(false);
    router.push("/");
  };

  return (
    <AppBar position="sticky">
      <Container maxWidth="lg">
        <Toolbar disableGutters sx={{ gap: 2, minHeight: { xs: 60, md: 68 } }}>
          <Link href="/" underline="none" color="inherit" aria-label="HAKI 360 home">
            <BrandMark />
          </Link>

          <Box
            component="nav"
            aria-label="Main"
            sx={{ display: { xs: "none", md: "flex" }, gap: 0.5, ml: 4, flex: 1 }}
          >
            {NAV_LINKS.map((link) => (
              <Button
                key={link.href}
                href={link.href}
                color="inherit"
                aria-current={isActive(link.href) ? "page" : undefined}
                sx={{
                  borderBottom: 2,
                  borderRadius: 0,
                  borderColor: isActive(link.href) ? "secondary.main" : "transparent",
                }}
              >
                {link.label}
              </Button>
            ))}
          </Box>

          <Box sx={{ display: { xs: "none", md: "flex" }, alignItems: "center", gap: 1.5 }}>
            {status === "authenticated" && user ? (
              <>
                {user.role !== "complainant" && <Button href="/cases" color="inherit">Staff workspace</Button>}
                <Button
                  variant="outlined"
                  color="inherit"
                  startIcon={<LogoutIcon />}
                  onClick={handleLogout}
                >
                  Sign out
                </Button>
              </>
            ) : (
              <Button
                href="/login"
                variant="contained"
                color="secondary"
                startIcon={<LoginIcon />}
              >
                Staff sign in
              </Button>
            )}
          </Box>

          <IconButton
            color="inherit"
            edge="end"
            aria-label="Open menu"
            onClick={() => setDrawerOpen(true)}
            sx={{ display: { xs: "inline-flex", md: "none" }, ml: "auto" }}
          >
            <MenuIcon />
          </IconButton>
        </Toolbar>
      </Container>

      <Drawer anchor="right" open={drawerOpen} onClose={() => setDrawerOpen(false)}>
        <Box sx={{ width: 280, p: 2 }} role="navigation" aria-label="Mobile">
          <Box sx={{ display: "flex", justifyContent: "flex-end" }}>
            <IconButton aria-label="Close menu" onClick={() => setDrawerOpen(false)}>
              <CloseIcon />
            </IconButton>
          </Box>
          <List>
            {NAV_LINKS.map((link) => (
              <ListItemButton
                key={link.href}
                href={link.href}
                selected={isActive(link.href)}
                onClick={() => setDrawerOpen(false)}
              >
                <ListItemText primary={link.label} />
              </ListItemButton>
            ))}
            {status === "authenticated" ? (
              <>
                {user && user.role !== "complainant" &&
                  <ListItemButton href="/cases" selected={isActive("/cases")} onClick={() => setDrawerOpen(false)}>
                    <ListItemText primary="Staff workspace" />
                  </ListItemButton>}
                <ListItemButton onClick={handleLogout}>
                  <ListItemText primary="Sign out" />
                </ListItemButton>
              </>
            ) : (
              <ListItemButton href="/login" onClick={() => setDrawerOpen(false)}>
                <ListItemText primary="Staff sign in" />
              </ListItemButton>
            )}
          </List>
        </Box>
      </Drawer>
    </AppBar>
  );
}
