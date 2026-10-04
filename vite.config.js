import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  // Keep the browser's Host header so the API's same-origin (CSRF) check sees the real origin.
  server: { proxy: { "/api": { target: "http://127.0.0.1:3001", changeOrigin: false } } },
  preview: { proxy: { "/api": { target: "http://127.0.0.1:3001", changeOrigin: false } } },
  plugins: [
    react(),
    VitePWA({
      registerType: "prompt",
      includeAssets: ["rove-icon.svg", "apple-touch-icon-180x180.png"],
      manifest: {
        id: "/",
        name: "Rove — Save as you spend",
        short_name: "Rove",
        description:
          "Round up every UPI payment into real savings, keep credit cards interest-free, and get rewarded for good money habits.",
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
        // Emoji load on demand and are cached on first use, not all at install.
        globIgnores: ["emoji/**"],
        navigateFallback: "index.html",
        navigateFallbackDenylist: [
          /^\/api(?:\/|$)/,
          /^\/auth(?:\/|$)/,
          /^\/oauth(?:\/|$)/,
        ],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        // Never cache API (financial) responses; only static emoji artwork.
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.startsWith("/emoji/"),
            handler: "CacheFirst",
            options: { cacheName: "rove-emoji", expiration: { maxEntries: 150, maxAgeSeconds: 60 * 60 * 24 * 90 } },
          },
        ],
      },
      devOptions: { enabled: false },
    }),
  ],
  build: { target: ["es2020", "safari15.4", "chrome100", "firefox100"] },
});
