import { defineConfig, type PluginOption } from "vite";
import tsConfigPaths from "vite-tsconfig-paths";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";

// DEV ONLY. Vite 8's dev server routes requests to the SSR handler only when they look
// like a page navigation (Sec-Fetch-Dest: document). A browser <img> sends
// Sec-Fetch-Dest: image, so Vite treats /api/product-image/* as a static-file lookup,
// finds nothing, and returns its own 404 before our route runs — which breaks every
// product photo in dev (production has no Vite, so Nitro serves these fine). Clearing the
// hint for our dynamic /api/* routes makes Vite hand them to SSR, exactly like a fetch.
function devApiRoutingFix(): PluginOption {
  return {
    name: "dev-api-routing-fix",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        if (req.url?.startsWith("/api/")) delete req.headers["sec-fetch-dest"];
        next();
      });
    },
  };
}

// Standalone TanStack Start + Nitro config (no Lovable wrapper).
// Nitro auto-detects the host at build time: `node-server` locally / on preview,
// and the `vercel` preset automatically when building on Vercel (VERCEL env set).
// src/server.ts stays the server entry (our SSR error wrapper).
export default defineConfig({
  plugins: [
    devApiRoutingFix(),
    tsConfigPaths(),
    tailwindcss(),
    tanstackStart({ server: { entry: "server" } }),
    viteReact(),
    nitro(),
  ],
  resolve: {
    dedupe: ["react", "react-dom"],
  },
});
