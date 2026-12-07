import path from "node:path";

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Pin the workspace root so a stray lockfile higher up the tree is ignored.
  turbopack: { root: path.resolve(__dirname) },
  poweredByHeader: false,
  // Self-contained server bundle for the Docker image (frontend/Dockerfile).
  output: "standalone",
  // Dev server only: allow opening the app at http://127.0.0.1:3000 as well as localhost.
  allowedDevOrigins: ["127.0.0.1"],
};

export default nextConfig;
