import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// base: "./" so the built site works on any static host (Netlify, Vercel,
// GitHub Pages) without path configuration.
export default defineConfig({
  base: "./",
  plugins: [react()],
});
