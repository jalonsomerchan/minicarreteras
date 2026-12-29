import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "prompt",
      manifest: {
        name: "MINICARRETERAS",
        short_name: "Minicarreteras",
        display: "fullscreen",
        theme_color: "#c5e3b4",
        background_color: "#c5e3b4",
        icons: [{ src: "/favicon.svg", sizes: "any", type: "image/svg+xml" }],
      },
      workbox: {
        globPatterns: ["**/*.{html,css,js,svg,png}"],
        skipWaiting: false,
        clientsClaim: false,
      },
    }),
  ],
});
