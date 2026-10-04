import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  server: { proxy: { "/api": "http://127.0.0.1:3001" } },
  preview: { proxy: { "/api": "http://127.0.0.1:3001" } },
  plugins: [
    react(),
    VitePWA({
      registerType: "prompt",
      includeAssets: ["rove-icon.svg", "apple-touch-icon-180x180.png"],
      manifest: {
        id: "/",
        name: "Rove - Your next move",
        short_name: "Rove",
        description:
          "Private money planning and simulated goal saving. No real money moves.",
        lang: "en-IN",
        start_url: "/",
        scope: "/",
        display: "standalone",
        background_color: "#F8F6F1",
        theme_color: "#F8F6F1",
        icons: [
          {
            src: "pwa-192x192.png",
            sizes: "192x192",
            type: "image/png",
            purpose: "any",
          },
          {
            src: "pwa-512x512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any",
          },
          {
            src: "maskable-icon-512x512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,woff2,png,svg}"],
        navigateFallback: "index.html",
        navigateFallbackDenylist: [
          /^\/api(?:\/|$)/,
          /^\/auth(?:\/|$)/,
          /^\/oauth(?:\/|$)/,
        ],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        // Only the build's static files are cached. No financial response caching or background queue.
        runtimeCaching: [],
      },
      devOptions: { enabled: false },
    }),
  ],
  build: { target: ["es2020", "safari15.4", "chrome100", "firefox100"] },
});
