import { beforeEach, describe, expect, it, vi } from "vitest";

const { createAdminSession, getRequestLocale, verifyAdminPassword } = vi.hoisted(
  () => ({
    createAdminSession: vi.fn(),
    getRequestLocale: vi.fn(),
    verifyAdminPassword: vi.fn(),
  }),
);

vi.mock("next/navigation", () => ({
  redirect: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  createAdminSession,
  verifyAdminPassword,
}));

vi.mock("@/lib/request-locale", () => ({
  getRequestLocale,
}));

import { loginAction } from "./actions";

describe("login Server Action", () => {
  beforeEach(() => {
    createAdminSession.mockReset();
    getRequestLocale.mockReset();
    getRequestLocale.mockResolvedValue("en");
    verifyAdminPassword.mockReset();
  });

  it("exports only an async Server Action", async () => {
    const actionModule = await import("./actions");

    expect(Object.keys(actionModule)).toEqual(["loginAction"]);
    expect(loginAction.constructor.name).toBe("AsyncFunction");
  });

  it("returns the English password error by default", async () => {
    verifyAdminPassword.mockReturnValue(false);
    const formData = new FormData();
    formData.set("password", "wrong");

    await expect(loginAction({ status: "idle" }, formData)).resolves.toEqual({
      status: "error",
      message: "The password is not correct.",
    });
  });

  it("returns the German password error for Germany", async () => {
    getRequestLocale.mockResolvedValue("de");
    verifyAdminPassword.mockReturnValue(false);
    const formData = new FormData();
    formData.set("password", "falsch");

    await expect(loginAction({ status: "idle" }, formData)).resolves.toEqual({
      status: "error",
      message: "Das Passwort ist nicht korrekt.",
    });
  });
});
