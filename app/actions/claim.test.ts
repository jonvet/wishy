import { beforeEach, describe, expect, it, vi } from "vitest";

const { createClaim, getRequestLocale } = vi.hoisted(() => ({
  createClaim: vi.fn(),
  getRequestLocale: vi.fn(),
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/gift-store", () => ({
  createClaim,
}));

vi.mock("@/lib/request-locale", () => ({
  getRequestLocale,
}));

import { claimGiftAction } from "./claim";

describe("claim Server Action", () => {
  beforeEach(() => {
    createClaim.mockReset();
    getRequestLocale.mockReset();
    getRequestLocale.mockResolvedValue("en");
  });

  it("exports only an async Server Action", async () => {
    const actionModule = await import("./claim");

    expect(Object.keys(actionModule)).toEqual(["claimGiftAction"]);
    expect(claimGiftAction.constructor.name).toBe("AsyncFunction");
  });

  it("returns invalid claim details without opening the gift store", async () => {
    const formData = new FormData();
    formData.set("itemId", "d0308fe2-ac73-4aa0-a9f7-0fbe43a9b6e9");
    formData.set("claimId", "3f10d9cb-f5ee-4296-a0d3-a8a28096cb38");
    formData.set("quantity", "0");
    formData.set("name", "");

    await expect(
      claimGiftAction({ status: "idle" }, formData),
    ).resolves.toMatchObject({
      status: "error",
      message: "Please check the claim details.",
      fieldErrors: {
        quantity: ["Claim quantity must be at least 1."],
      },
    });
    expect(createClaim).not.toHaveBeenCalled();
  });

  it("returns a success state for a valid claim", async () => {
    createClaim.mockResolvedValue({
      id: "3f10d9cb-f5ee-4296-a0d3-a8a28096cb38",
      quantity: 1,
      name: "Auntie",
      createdAt: "2026-08-24T14:30:00.000Z",
    });
    const formData = new FormData();
    formData.set("itemId", "d0308fe2-ac73-4aa0-a9f7-0fbe43a9b6e9");
    formData.set("claimId", "3f10d9cb-f5ee-4296-a0d3-a8a28096cb38");
    formData.set("quantity", "1");
    formData.set("name", "Auntie");

    await expect(
      claimGiftAction({ status: "idle" }, formData),
    ).resolves.toEqual({
      status: "success",
      message: "Your gift is claimed. Thank you!",
      quantity: 1,
    });
    expect(createClaim).toHaveBeenCalledWith(
      "d0308fe2-ac73-4aa0-a9f7-0fbe43a9b6e9",
      {
        id: "3f10d9cb-f5ee-4296-a0d3-a8a28096cb38",
        quantity: 1,
        name: "Auntie",
      },
    );
  });

  it("returns German action and validation messages for Germany", async () => {
    getRequestLocale.mockResolvedValue("de");
    const formData = new FormData();
    formData.set("itemId", "d0308fe2-ac73-4aa0-a9f7-0fbe43a9b6e9");
    formData.set("claimId", "3f10d9cb-f5ee-4296-a0d3-a8a28096cb38");
    formData.set("quantity", "0");
    formData.set("name", "");

    await expect(
      claimGiftAction({ status: "idle" }, formData),
    ).resolves.toMatchObject({
      status: "error",
      message: "Prüfe bitte die Angaben zur Reservierung.",
      fieldErrors: {
        quantity: ["Gib eine gültige ganze Anzahl ein."],
      },
    });
  });
});
