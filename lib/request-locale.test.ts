import { beforeEach, describe, expect, it, vi } from "vitest";

const { cookies, headers } = vi.hoisted(() => ({
  cookies: vi.fn(),
  headers: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ cookies, headers }));

import { getRequestLocale } from "@/lib/request-locale";

describe("request locale", () => {
  beforeEach(() => {
    cookies.mockReset();
    headers.mockReset();
    cookies.mockResolvedValue({ get: vi.fn().mockReturnValue(undefined) });
    headers.mockResolvedValue(new Headers({ "x-vercel-ip-country": "US" }));
  });

  it("uses the saved manual locale before country detection", async () => {
    cookies.mockResolvedValue({
      get: vi.fn().mockReturnValue({ value: "de" }),
    });

    await expect(getRequestLocale()).resolves.toBe("de");
  });

  it("uses country detection when the saved value is invalid", async () => {
    cookies.mockResolvedValue({
      get: vi.fn().mockReturnValue({ value: "fr" }),
    });
    headers.mockResolvedValue(new Headers({ "x-vercel-ip-country": "DE" }));

    await expect(getRequestLocale()).resolves.toBe("de");
  });
});
