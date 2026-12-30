import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { loadEnvFile } from "node:process";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

// Server secrets for dev and preview come from the repository-root .env; the shell wins over it.
try {
  loadEnvFile(fileURLToPath(new URL("../../.env", import.meta.url)));
} catch (error) {
  if (!(error instanceof Error && "code" in error && error.code === "ENOENT")) throw error;
}

export default defineConfig({
  server: {
    port: 3000,
  },
  plugins: [tanstackStart({ importProtection: { behavior: "error", client: { files: ["**/src/server/**"] } } }), viteReact(), tailwindcss()],
});
