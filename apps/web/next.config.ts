import path from "node:path";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // The dev route indicator sat over the sidebar footer and the phone tab bar in both directions; build and runtime
  // errors still open the overlay without it (next.config devIndicators).
  devIndicators: false,
  // A document upload is one Server Action post of at most 10 MiB (the documents bucket's limit) plus the multipart
  // overhead; the proxy buffers the same body (serverActions.bodySizeLimit, proxyClientMaxBodySize; both default lower).
  experimental: {
    serverActions: { bodySizeLimit: "11mb" },
    proxyClientMaxBodySize: "11mb",
  },
  turbopack: {
    // The CRM root has its own package-lock.json; pin the app as the Turbopack root.
    root: path.join(__dirname),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default createNextIntlPlugin()(nextConfig);
