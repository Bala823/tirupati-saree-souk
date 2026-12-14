import { createFileRoute } from "@tanstack/react-router";

// Better Auth HTTP endpoints (sign-in, sign-up, sign-out, reset, verify, session).
// auth.server is imported lazily so the server-only DB/auth code never enters the client bundle.
export const Route = createFileRoute("/api/auth/$")({
  server: {
    handlers: {
      // Make sure the single admin account has been created (idempotent, memoised) BEFORE
      // handling any auth request, so the very first sign-in after a fresh deploy never
      // races the one-time seeding and fails.
      GET: async ({ request }) => {
        const mod = await import("@/lib/auth.server");
        await mod.ensureAdminAccount();
        return mod.auth.handler(request);
      },
      POST: async ({ request }) => {
        const mod = await import("@/lib/auth.server");
        await mod.ensureAdminAccount();
        return mod.auth.handler(request);
      },
    },
  },
});
