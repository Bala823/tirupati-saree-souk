// Server-only Better Auth instance. Import only from server handlers / *.server modules.
import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { eq } from "drizzle-orm";
import { Resend } from "resend";

import { db } from "@/db";
import { user, session, account, verification } from "@/db/auth-schema";

// The only emails allowed to have an account at all. This is a store with no customer
// logins — only the owner/admin signs in. An empty list means no one (prevents escalation).
const ADMIN_EMAILS = (process.env["ADMIN_EMAILS"] ?? "")
  .split(",")
  .map((s) => s.trim().toLowerCase())
  .filter(Boolean);

export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return ADMIN_EMAILS.includes(email.toLowerCase());
}

const resendKey = process.env["RESEND_API_KEY"];
const resend = resendKey ? new Resend(resendKey) : null;
const EMAIL_FROM = process.env["EMAIL_FROM"] ?? "Srivalli Textiles <onboarding@resend.dev>";

async function sendMail(to: string, subject: string, html: string): Promise<void> {
  if (!resend) {
    // No email provider configured yet: log the link so setup/testing is still possible.
    console.warn(`[auth] RESEND_API_KEY not set; email to ${to} not sent.\nSubject: ${subject}\n${html}`);
    return;
  }
  const { error } = await resend.emails.send({ from: EMAIL_FROM, to, subject, html });
  if (error) console.error("[auth] email send failed:", error);
}

function link(url: string, label: string): string {
  return `<p>${label}</p><p><a href="${url}">${url}</a></p><p>If you didn't request this, you can ignore this email.</p>`;
}

const baseURL = process.env["BETTER_AUTH_URL"];
const trusted = process.env["BETTER_AUTH_TRUSTED_ORIGINS"]
  ?.split(",")
  .map((s) => s.trim())
  .filter(Boolean);

export const auth = betterAuth({
  ...(baseURL ? { baseURL } : {}),
  ...(process.env["BETTER_AUTH_SECRET"] ? { secret: process.env["BETTER_AUTH_SECRET"] } : {}),
  ...(trusted && trusted.length > 0 ? { trustedOrigins: trusted } : {}),
  database: drizzleAdapter(db, { provider: "pg", schema: { user, session, account, verification } }),
  // Stay signed in until the admin presses Logout: a long rolling session that refreshes
  // its 30-day expiry whenever it is used, so an active admin is never logged out.
  session: {
    expiresIn: 60 * 60 * 24 * 30, // 30 days
    updateAge: 60 * 60 * 24, // refresh the expiry at most once a day
  },
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    // Signed-up admins can sign in immediately (so setup is never blocked by email
    // delivery); a confirmation email is still sent. Set REQUIRE_EMAIL_VERIFICATION=true
    // to force confirmation before sign-in.
    requireEmailVerification: process.env["REQUIRE_EMAIL_VERIFICATION"] === "true",
    sendResetPassword: async ({ user: u, url }) => {
      await sendMail(u.email, "Reset your Srivalli Textiles password", link(url, "Click to set a new password:"));
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user: u, url }) => {
      await sendMail(u.email, "Confirm your email for Srivalli Textiles", link(url, "Confirm your email address:"));
    },
  },
  databaseHooks: {
    user: {
      create: {
        // Only the owner/admin may ever have an account. Reject any other sign-up so
        // the store never has customer logins.
        before: async (newUser) => {
          if (!isAdminEmail(newUser.email)) {
            throw new APIError("FORBIDDEN", {
              message: "Accounts are for store staff only. This email is not allowed to register.",
            });
          }
          return { data: newUser };
        },
      },
    },
  },
});

// The single admin account, created automatically from env so the owner just signs in
// (no public sign-up). It is created ONCE if missing and then left untouched on every later
// boot — so the admin keeps the same id, stays logged in across restarts, and logins never
// fail during a reseed. To change the password later, use the "Forgot password?" reset flow
// (or, in local dev, delete the .pglite folder to re-seed from ADMIN_PASSWORD).
let adminReady: Promise<void> | undefined;

export function ensureAdminAccount(): Promise<void> {
  if (!adminReady) adminReady = seedAdmin();
  return adminReady;
}

async function seedAdmin(): Promise<void> {
  const email = ADMIN_EMAILS[0];
  const password = process.env["ADMIN_PASSWORD"];
  if (!email || !password) return;
  try {
    const existing = await db.select({ id: user.id }).from(user).where(eq(user.email, email));
    if (existing.length > 0) return; // already created — never delete/recreate (keeps id + sessions)
    await auth.api.signUpEmail({ body: { email, password, name: "Store Admin" } });
    console.log(`[auth] admin account created: ${email}`);
  } catch (err) {
    console.error("[auth] could not seed admin account:", err);
  }
}

// Kick off seeding at module load (auth.server is loaded on the first auth request).
void ensureAdminAccount();
