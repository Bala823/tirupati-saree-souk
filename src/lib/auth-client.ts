import { createAuthClient } from "better-auth/react";

// No baseURL: the client talks to the same origin it is served from (/api/auth/*).
export const authClient = createAuthClient();
