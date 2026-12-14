import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

import { authClient } from "@/lib/auth-client";

// Client-only gate: the admin stays signed in via the session cookie (7 days) until they
// press Logout. Opening the admin area only needs a valid session — no re-entering the
// password, and switching to the live store and back does not sign them out.
export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await authClient.getSession();
    if (!data?.user) throw redirect({ to: "/auth" });
    return { userId: data.user.id, userEmail: data.user.email ?? "" };
  },
  component: () => <Outlet />,
});
