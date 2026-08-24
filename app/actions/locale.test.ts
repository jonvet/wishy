import { beforeEach, describe, expect, it, vi } from "vitest";

const { cookies, redirect } = vi.hoisted(() => ({
  cookies: vi.fn(),
  redirect: vi.fn(),
}));

vi.mock("next/headers", () => ({ cookies }));
vi.mock("next/navigation", () => ({ redirect }));

import { setLocaleAction } from "./locale";

describe("locale Server Action", () => {
  const setCookie = vi.fn();

  beforeEach(() => {
    cookies.mockReset();
    cookies.mockResolvedValue({ set: setCookie });
    redirect.mockReset();
    redirect.mockImplementation(() => {
      throw new Error("NEXT_REDIRECT");
    });
    setCookie.mockReset();
  });

  it("exports only an async Server Action", async () => {
    const actionModule = await import("./locale");

    expect(Object.keys(actionModule)).toEqual(["setLocaleAction"]);
    expect(setLocaleAction.constructor.name).toBe("AsyncFunction");
  });

  it("stores a valid manual locale and returns to the home page", async () => {
    const formData = new FormData();
    formData.set("locale", "de");

    await expect(setLocaleAction(formData)).rejects.toThrow("NEXT_REDIRECT");
    expect(setCookie).toHaveBeenCalledWith("wishy-locale", "de", {
      httpOnly: true,
      maxAge: 31_536_000,
      path: "/",
      sameSite: "lax",
      secure: false,
    });
    expect(redirect).toHaveBeenCalledWith("/");
  });

  it("does not store an invalid locale", async () => {
    const formData = new FormData();
    formData.set("locale", "fr");

    await expect(setLocaleAction(formData)).rejects.toThrow("NEXT_REDIRECT");
    expect(setCookie).not.toHaveBeenCalled();
  });
});
