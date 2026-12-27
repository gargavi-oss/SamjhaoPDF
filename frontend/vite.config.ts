import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  server: {
    // The browser calls /api on this server, which passes it to FastAPI.
    proxy: { "/api": "http://127.0.0.1:8000" },
    // Google's sign-in button needs this when the site runs on http://localhost.
    headers: { "Referrer-Policy": "no-referrer-when-downgrade" },
  },
});
