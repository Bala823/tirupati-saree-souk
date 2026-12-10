import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

import { supabase } from "@/integrations/supabase/client";
import { isAdminUnlocked } from "@/lib/admin-lock";

// Client-only gate: the session lives in the browser, so the server cannot check it.
export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
    // A remembered sign-in is not enough: the password must have been typed in this visit.
    if (!isAdminUnlocked()) {
      await supabase.auth.signOut({ scope: "local" });
      throw redirect({ to: "/auth" });
    }
    return { userId: data.user.id, userEmail: data.user.email ?? "" };
  },
  component: () => <Outlet />,
});
