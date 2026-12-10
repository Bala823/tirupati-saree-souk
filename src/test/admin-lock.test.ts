import { beforeEach, describe, expect, it } from "vitest";

import {
  clearAdminUnlock,
  isAdminUnlocked,
  markAdminUnlocked,
  pageEndsAdminSignIn,
} from "@/lib/admin-lock";

describe("admin password is asked every time", () => {
  beforeEach(() => window.sessionStorage.clear());

  it("is locked until the password has been entered", () => {
    expect(isAdminUnlocked()).toBe(false);
    markAdminUnlocked();
    expect(isAdminUnlocked()).toBe(true);
  });

  it("locks again once the admin leaves", () => {
    markAdminUnlocked();
    clearAdminUnlock();
    expect(isAdminUnlocked()).toBe(false);
  });

  it("ends the sign-in on the store and the login page, but not inside the admin area", () => {
    expect(pageEndsAdminSignIn("/")).toBe(true);
    expect(pageEndsAdminSignIn("/auth")).toBe(true);
    expect(pageEndsAdminSignIn("/wishlist")).toBe(true);
    expect(pageEndsAdminSignIn("/admin")).toBe(false);
    expect(pageEndsAdminSignIn("/admin/")).toBe(false);
  });
});
