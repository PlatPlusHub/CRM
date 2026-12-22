import type { MetadataRoute } from "next";

/** Makes ORVION installable from the browser. It opens on the dashboard; the proxy adds the reader's language. No offline mode. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/app",
    name: "ORVION",
    short_name: "ORVION",
    start_url: "/app",
    scope: "/",
    display: "standalone",
    background_color: "#1e293b",
    theme_color: "#1e293b",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
