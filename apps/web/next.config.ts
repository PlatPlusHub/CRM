import path from "node:path";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const development = process.env.NODE_ENV === "development";

// The app talks only to its own server; the browser reaches Supabase for two things, a company's logo and a document's
// file on its way in, each by a signed address, and may send only to the address such a file has. Static on purpose: a
// nonce would switch partial prerendering off (Next's Content Security Policy guide), so inline scripts and styles stay
// allowed and every other origin is refused. 'wasm-unsafe-eval' is for the passport reader, which runs in the browser from
// the app's own files; data: is for the two-step sign-in picture.
const storage = process.env.SUPABASE_URL ? ` ${new URL(process.env.SUPABASE_URL).origin}` : "";
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'${development ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob:${storage}`,
  `connect-src 'self'${storage && `${storage}/storage/v1/object/upload/sign/documents/`}${development ? " ws:" : ""}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  headers: async () => [
    {
      source: "/(.*)",
      headers: [
        { key: "Content-Security-Policy", value: contentSecurityPolicy },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "same-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        { key: "Strict-Transport-Security", value: "max-age=63072000" },
      ],
    },
  ],
  cacheComponents: true,
  partialPrefetching: true,
  // The dev route indicator sat over the sidebar footer and the phone tab bar in both directions; build and runtime
  // errors still open the overlay without it (next.config devIndicators).
  devIndicators: false,
  // The largest post is a CSV import: 1 MiB (lib/csv) plus the multipart overhead, just over the default of 1 MB. A
  // document's file never passes through the app, so every post stays under a host's own limit of about 4.5 MB.
  experimental: { serverActions: { bodySizeLimit: "2mb" } },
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
