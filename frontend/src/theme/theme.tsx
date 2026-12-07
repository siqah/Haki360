"use client";

import { createTheme, alpha } from "@mui/material/styles";
import NextLink from "next/link";
import type { ComponentProps } from "react";

/**
 * HAKI 360 brand palette (light mode only).
 *  - Navy  #242C3B  primary: headers, primary actions, body text
 *  - Tan   #B59C73  secondary: accents, highlights, decorative fills
 *  - Ivory #F5F5EF  page background
 *
 * Tan on ivory fails WCAG AA for text (about 2.4:1), so tan is only used for
 * fills and borders. Text accents use `secondary.dark`.
 */
export const brand = {
  navy: "#242C3B",
  navyLight: "#3A4558",
  navyDark: "#161B25",
  tan: "#B59C73",
  tanLight: "#D3C2A4",
  tanDark: "#76603C",
  ivory: "#F5F5EF",
  white: "#FFFFFF",
} as const;

/** Routes MUI's `href` props through Next.js client-side navigation. */
function LinkBehavior(props: ComponentProps<typeof NextLink>) {
  return <NextLink {...props} />;
}

export const theme = createTheme({
  palette: {
    mode: "light",
    primary: {
      main: brand.navy,
      light: brand.navyLight,
      dark: brand.navyDark,
      contrastText: brand.ivory,
    },
    secondary: {
      main: brand.tan,
      light: brand.tanLight,
      dark: brand.tanDark,
      contrastText: brand.navy,
    },
    background: {
      default: brand.ivory,
      paper: brand.white,
    },
    text: {
      primary: brand.navy,
      secondary: "#555E6E",
    },
    divider: alpha(brand.navy, 0.12),
  },
  shape: { borderRadius: 10 },
  typography: {
    fontFamily: "var(--font-inter), system-ui, -apple-system, Segoe UI, Roboto, sans-serif",
    h1: { fontWeight: 700, letterSpacing: "-0.02em" },
    h2: { fontWeight: 700, letterSpacing: "-0.01em" },
    h3: { fontWeight: 700 },
    h4: { fontWeight: 600 },
    h5: { fontWeight: 600 },
    h6: { fontWeight: 600 },
    button: { textTransform: "none", fontWeight: 600 },
  },
  components: {
    MuiButtonBase: {
      defaultProps: { LinkComponent: LinkBehavior },
    },
    MuiLink: {
      defaultProps: { component: LinkBehavior },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: { borderRadius: 8, paddingInline: 20 },
        sizeLarge: { paddingBlock: 12 },
      },
    },
    MuiPaper: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        outlined: { borderColor: alpha(brand.navy, 0.12) },
      },
    },
    MuiCard: {
      defaultProps: { variant: "outlined" },
    },
    MuiTextField: {
      defaultProps: { fullWidth: true },
    },
    MuiAppBar: {
      defaultProps: { elevation: 0, color: "primary" },
    },
  },
});
