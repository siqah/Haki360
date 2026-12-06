import Box from "@mui/material/Box";
import { AppRouterCacheProvider } from "@mui/material-nextjs/v16-appRouter";
import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { Suspense } from "react";

import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteHeaderFallback } from "@/components/layout/SiteHeaderFallback";

import "./globals.css";
import { Providers } from "./providers";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: {
    default: "HAKI 360 | Access to justice",
    template: "%s | HAKI 360",
  },
  description:
    "Report an injustice, follow your case and see it through to a decision with HAKI 360.",
};

export const viewport: Viewport = {
  themeColor: "#242C3B",
  colorScheme: "light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={inter.variable}>
      <body>
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <AppRouterCacheProvider>
          <Providers>
            <Box sx={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}>
              <Suspense fallback={<SiteHeaderFallback />}>
                <SiteHeader />
              </Suspense>
              <Box component="main" id="main-content" sx={{ flex: 1 }}>
                {children}
              </Box>
              <SiteFooter />
            </Box>
          </Providers>
        </AppRouterCacheProvider>
      </body>
    </html>
  );
}
