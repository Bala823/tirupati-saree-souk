import { createFileRoute } from "@tanstack/react-router";

// Serves one product photo from Postgres by its image id, at a stable cacheable URL.
// Reads a single row by exact id with the server-only DB client; never lists.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const Route = createFileRoute("/api/product-image/$")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const id = params._splat ?? "";
        if (!UUID.test(id)) return new Response("Not found", { status: 404 });

        const { db } = await import("@/db");
        const { productImages } = await import("@/db/schema");
        const { eq } = await import("drizzle-orm");

        const row = (
          await db
            .select({ data: productImages.data, mime: productImages.mime })
            .from(productImages)
            .where(eq(productImages.id, id))
        )[0];
        if (!row) return new Response("Not found", { status: 404 });

        // row.data is a Uint8Array of image bytes — a valid Response body at runtime.
        return new Response(row.data as unknown as BodyInit, {
          headers: {
            "Content-Type": row.mime.startsWith("image/") ? row.mime : "image/jpeg",
            "X-Content-Type-Options": "nosniff",
            "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
          },
        });
      },
    },
  },
});
