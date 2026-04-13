import { fileURLToPath, URL } from "node:url";

import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vite";

import { resolveBuildOutDir } from "./src/utils/business/runtime";

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url))
    }
  },
  build: {
    outDir: resolveBuildOutDir(),
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules/element-plus")) {
            return "element-plus";
          }

          if (id.includes("node_modules/vue")) {
            return "vue-vendor";
          }

          if (id.includes("node_modules")) {
            return "vendor-libs";
          }
        }
      }
    }
  },
  server: {
    host: "127.0.0.1"
  }
});
