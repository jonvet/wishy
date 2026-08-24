import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createAdminSessionToken } from "@/lib/auth-token";

const { cookieStore } = vi.hoisted(() => ({
  cookieStore: {
    get: vi.fn(),
    set: vi.fn(),
  },
}));

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => cookieStore),
}));

import {
  ADMIN_SESSION_COOKIE_NAME,
  AdminAuthenticationError,
  createAdminSession,
  deleteAdminSession,
  hasAdminSession,
  requireAdmin,
  verifyAdminPassword,
} from "@/lib/auth";

const PASSWORD = "a-long-random-admin-password";
const SECRET = "a-secure-session-secret-with-32-bytes";

describe("admin authentication", () => {
  beforeEach(() => {
    cookieStore.get.mockReset();
    cookieStore.set.mockReset();
    vi.stubEnv("ADMIN_PASSWORD", PASSWORD);
    vi.stubEnv("SESSION_SECRET", SECRET);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("checks the configured password", () => {
    expect(verifyAdminPassword(PASSWORD)).toBe(true);
    expect(verifyAdminPassword("incorrect")).toBe(false);
  });

  it("reports a missing password configuration", () => {
    vi.stubEnv("ADMIN_PASSWORD", "");

    expect(() => verifyAdminPassword(PASSWORD)).toThrow(
      "ADMIN_PASSWORD is not configured.",
    );
  });

  it("creates a secure development session cookie", async () => {
    await createAdminSession();

    expect(cookieStore.set).toHaveBeenCalledWith(
      ADMIN_SESSION_COOKIE_NAME,
      expect.any(String),
      expect.objectContaining({
        httpOnly: true,
        maxAge: 30 * 24 * 60 * 60,
        path: "/",
        sameSite: "lax",
        secure: false,
      }),
    );
    expect(cookieStore.set.mock.calls[0]?.[2]).not.toHaveProperty("domain");
  });

  it("recognizes a valid admin session", async () => {
    const token = await createAdminSessionToken(SECRET);
    cookieStore.get.mockReturnValue({ value: token });

    await expect(hasAdminSession()).resolves.toBe(true);
    await expect(requireAdmin()).resolves.toBeUndefined();
  });

  it("rejects an invalid admin session", async () => {
    cookieStore.get.mockReturnValue({ value: "invalid" });

    await expect(hasAdminSession()).resolves.toBe(false);
    await expect(requireAdmin()).rejects.toBeInstanceOf(
      AdminAuthenticationError,
    );
  });

  it("clears the session cookie with the original path", async () => {
    await deleteAdminSession();

    expect(cookieStore.set).toHaveBeenCalledWith(
      ADMIN_SESSION_COOKIE_NAME,
      "",
      expect.objectContaining({
        expires: new Date(0),
        httpOnly: true,
        maxAge: 0,
        path: "/",
        sameSite: "lax",
        secure: false,
      }),
    );
    expect(cookieStore.set.mock.calls[0]?.[2]).not.toHaveProperty("domain");
  });
});
