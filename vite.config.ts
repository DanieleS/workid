import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// base "./" so the build works from any sub-path of whatever host it ends up on.
export default defineConfig({
  base: "./",
  plugins: [react()],
  build: { chunkSizeWarningLimit: 1500 }, // three.js is big; fine for a single-page toy
});
