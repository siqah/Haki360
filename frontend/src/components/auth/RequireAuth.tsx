"use client";

import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import CircularProgress from "@mui/material/CircularProgress";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";

import { useAuth } from "@/lib/auth/AuthProvider";
import type { Role } from "@/lib/api/types";

/**
 * Client-side guard for staff pages. The backend still enforces every
 * permission; this only avoids rendering staff UI to signed-out visitors.
 */
export function RequireAuth({ children, roles }: { children: ReactNode; roles?: readonly Role[] }) {
  const { status, user } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace(`/login?next=${encodeURIComponent(pathname + window.location.search)}`);
    }
  }, [status, router, pathname]);

  if (status !== "authenticated") {
    return (
      <Box sx={{ display: "grid", placeItems: "center", py: 12 }}>
        <CircularProgress aria-label="Checking your session" />
      </Box>
    );
  }
  if (roles && (!user || !roles.includes(user.role))) {
    return <Alert severity="error">Your account does not have access to this staff page.</Alert>;
  }
  return <>{children}</>;
}
