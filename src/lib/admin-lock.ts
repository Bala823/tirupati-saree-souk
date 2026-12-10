// The admin must type the password every time they open the admin area. A sign-in
// only counts while this browser tab stays inside the admin area: the mark below is
// kept per tab and removed as soon as the admin goes anywhere else on the site.
const KEY = "srivalli-admin-unlocked";

export function markAdminUnlocked(): void {
  try {
    window.sessionStorage.setItem(KEY, "1");
  } catch {
    // Storage unavailable: the admin will simply be asked for the password again.
  }
}

export function isAdminUnlocked(): boolean {
  try {
    return window.sessionStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

export function clearAdminUnlock(): void {
  try {
    window.sessionStorage.removeItem(KEY);
  } catch {
    // Nothing to clear.
  }
}

/** Every page except the admin area ends the admin's sign-in. */
export function pageEndsAdminSignIn(pathname: string): boolean {
  return pathname.replace(/\/+$/, "") !== "/admin";
}
