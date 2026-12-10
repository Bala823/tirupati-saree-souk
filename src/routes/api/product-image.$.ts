import { createFileRoute } from "@tanstack/react-router";

// Serves product photos from the private product-images bucket at a stable, cacheable URL.
// The bucket has no public read rule, so this route is the only public way to a photo:
// it reads one file by exact path with the server-only client and never lists files.
export const Route = createFileRoute("/api/product-image/$")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const path = params._splat ?? "";
        if (!/^[A-Za-z0-9_-]+(\/[A-Za-z0-9_.-]+)+$/.test(path) || path.includes("..") || path.length > 300) {
          return new Response("Not found", { status: 404 });
        }
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data, error } = await supabaseAdmin.storage
          .from("product-images")
          .download(path);
        if (error || !data) return new Response("Not found", { status: 404 });
        return new Response(data, {
          headers: {
            "Content-Type": data.type.startsWith("image/") ? data.type : "image/jpeg",
            "X-Content-Type-Options": "nosniff",
            "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
          },
        });
      },
    },
  },
});
