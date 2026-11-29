import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Same build setup as the first site: DuckDB-WASM ships its own workers and .wasm files.
export default defineConfig({
  plugins: [react()],
  base: "./",
  optimizeDeps: { exclude: ["@duckdb/duckdb-wasm", "maplibre-gl"] },
  server: { port: 5199, strictPort: true },
  worker: { format: "es" },
  build: { chunkSizeWarningLimit: 2000 },
});
