import path from "node:path";

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Pin the workspace root so a stray lockfile higher up the tree is ignored.
  turbopack: { root: path.resolve(__dirname) },
  poweredByHeader: false,
};

export default nextConfig;
