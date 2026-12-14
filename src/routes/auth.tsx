import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { PasswordInput } from "@/components/auth/password-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Admin Login | Srivalli Textiles" },
      { name: "description", content: "Sign in to manage Srivalli Textiles products." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Admin Login | Srivalli Textiles" },
      { property: "og:description", content: "Sign in to manage Srivalli Textiles products." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

type Mode = "signin" | "forgot";

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  // If already signed in, skip the login form and go straight to the admin area.
  useEffect(() => {
    void authClient.getSession().then(({ data }) => {
      if (data?.user) void navigate({ to: "/admin", replace: true });
    });
  }, [navigate]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      if (mode === "signin") {
        const { error } = await authClient.signIn.email({ email, password });
        if (error) throw new Error(error.message);
        await navigate({ to: "/admin", replace: true });
      } else {
        const { error } = await authClient.requestPasswordReset({
          email,
          redirectTo: "/reset-password",
        });
        if (error) throw new Error(error.message);
        setNotice("If that email has an account, a password reset link is on its way.");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const titles: Record<Mode, string> = {
    signin: "Admin Login",
    forgot: "Reset password",
  };
  const actions: Record<Mode, string> = {
    signin: "Sign in",
    forgot: "Send reset link",
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-sm">
        <p className="text-center font-display text-4xl font-bold text-primary">Srivalli Textiles</p>
        <div className="mt-8 rounded-lg border border-border bg-card p-6 shadow-soft">
          <h1 className="text-2xl font-semibold">{titles[mode]}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {mode === "forgot"
              ? "Enter the admin email to receive a reset link."
              : "For store staff only."}
          </p>
          <form onSubmit={submit} className="mt-6 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            {mode !== "forgot" && (
              <div className="space-y-1.5">
                <Label htmlFor="password">Password</Label>
                <PasswordInput
                  id="password"
                  autoComplete="current-password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            )}
            {notice && (
              <p role="status" className="rounded-md bg-success-soft p-3 text-sm text-success">
                {notice}
              </p>
            )}
            <Button type="submit" className="h-10 w-full" disabled={busy}>
              {busy ? "Please wait…" : actions[mode]}
            </Button>
          </form>
          <div className="mt-5 flex flex-col gap-2 text-sm">
            {mode !== "signin" && (
              <button type="button" className="cursor-pointer text-left text-primary hover:underline" onClick={() => { setMode("signin"); setNotice(null); }}>
                Back to sign in
              </button>
            )}
            {mode === "signin" && (
              <button type="button" className="cursor-pointer text-left text-primary hover:underline" onClick={() => { setMode("forgot"); setNotice(null); }}>
                Forgot password?
              </button>
            )}
          </div>
        </div>
        <p className="mt-6 text-center text-sm">
          <Link to="/" className="text-muted-foreground hover:text-primary hover:underline">
            ← Back to the store
          </Link>
        </p>
      </div>
    </div>
  );
}
