import { createFileRoute } from "@tanstack/react-router";

import { createPublicSupabase } from "@/lib/public-supabase.server";

// Serves product photos from the private product-images bucket at a stable, cacheable URL.
export const Route = createFileRoute("/api/product-image/$")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const path = params._splat ?? "";
        if (!path || path.includes("..") || path.length > 300) {
          return new Response("Not found", { status: 404 });
        }
        const { data, error } = await createPublicSupabase()
          .storage.from("product-images")
          .download(path);
        if (error || !data) return new Response("Not found", { status: 404 });
        return new Response(data, {
          headers: {
            "Content-Type": data.type || "image/jpeg",
            "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
          },
        });
      },
    },
  },
});
