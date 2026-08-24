import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  createItem,
  discoverProductImage,
  getRequestLocale,
  requireAdmin,
  updateItem,
} = vi.hoisted(() => ({
  createItem: vi.fn(),
  discoverProductImage: vi.fn(),
  getRequestLocale: vi.fn(),
  requireAdmin: vi.fn(),
  updateItem: vi.fn(),
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  redirect: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  AdminAuthenticationError: class AdminAuthenticationError extends Error {},
  deleteAdminSession: vi.fn(),
  requireAdmin,
}));

vi.mock("@/lib/gift-store", () => ({
  createItem,
  deleteClaim: vi.fn(),
  deleteItem: vi.fn(),
  updateItem,
}));

vi.mock("@/lib/product-image", () => ({
  discoverProductImage,
}));

vi.mock("@/lib/request-locale", () => ({
  getRequestLocale,
}));

import {
  createItemAction,
  findProductImageAction,
  updateItemAction,
} from "./actions";

const ITEM_ID = "d0308fe2-ac73-4aa0-a9f7-0fbe43a9b6e9";
const PRODUCT_URL = "https://shop.example/rattle";
const FOUND_IMAGE_URL = "https://cdn.example/rattle.jpg";
const MANUAL_IMAGE_URL = "https://images.example/custom.jpg";

describe("admin item Server Actions", () => {
  beforeEach(() => {
    createItem.mockReset();
    discoverProductImage.mockReset();
    getRequestLocale.mockReset();
    getRequestLocale.mockResolvedValue("en");
    requireAdmin.mockReset();
    updateItem.mockReset();
  });

  it("exports only async Server Actions", async () => {
    const actionModule = await import("./actions");

    for (const exportedValue of Object.values(actionModule)) {
      expect(exportedValue).toBeTypeOf("function");
      expect(exportedValue.constructor.name).toBe("AsyncFunction");
    }
  });

  it("keeps a manual image URL without running discovery", async () => {
    createItem.mockResolvedValue({
      name: "Wooden rattle",
      imageUrl: MANUAL_IMAGE_URL,
    });

    const result = await createItemAction(
      { status: "idle" },
      itemFormData({ imageUrl: MANUAL_IMAGE_URL }),
    );

    expect(discoverProductImage).not.toHaveBeenCalled();
    expect(createItem).toHaveBeenCalledWith(
      expect.objectContaining({ imageUrl: MANUAL_IMAGE_URL }),
    );
    expect(result).toMatchObject({
      status: "success",
      imageUrl: MANUAL_IMAGE_URL,
    });
  });

  it("discovers an image before it creates an item", async () => {
    discoverProductImage.mockResolvedValue(FOUND_IMAGE_URL);
    createItem.mockResolvedValue({
      name: "Wooden rattle",
      imageUrl: FOUND_IMAGE_URL,
    });

    await createItemAction({ status: "idle" }, itemFormData());

    expect(discoverProductImage).toHaveBeenCalledWith(PRODUCT_URL);
    expect(createItem).toHaveBeenCalledWith(
      expect.objectContaining({ imageUrl: FOUND_IMAGE_URL }),
    );
  });

  it("still creates an item when image discovery fails", async () => {
    discoverProductImage.mockRejectedValue(new Error("request failed"));
    createItem.mockResolvedValue({ name: "Wooden rattle" });

    await createItemAction({ status: "idle" }, itemFormData());

    expect(createItem).toHaveBeenCalledWith(
      expect.objectContaining({ url: PRODUCT_URL, imageUrl: undefined }),
    );
  });

  it("discovers an image before it updates an item", async () => {
    discoverProductImage.mockResolvedValue(FOUND_IMAGE_URL);
    updateItem.mockResolvedValue({
      name: "Wooden rattle",
      imageUrl: FOUND_IMAGE_URL,
    });

    const formData = itemFormData();
    formData.set("itemId", ITEM_ID);
    const result = await updateItemAction({ status: "idle" }, formData);

    expect(updateItem).toHaveBeenCalledWith(
      ITEM_ID,
      expect.objectContaining({ imageUrl: FOUND_IMAGE_URL }),
    );
    expect(result).toMatchObject({ imageUrl: FOUND_IMAGE_URL });
  });

  it("returns a found image for an authenticated preview request", async () => {
    discoverProductImage.mockResolvedValue(FOUND_IMAGE_URL);

    await expect(findProductImageAction(PRODUCT_URL)).resolves.toEqual({
      status: "success",
      imageUrl: FOUND_IMAGE_URL,
    });
    expect(requireAdmin).toHaveBeenCalledOnce();
  });

  it("returns a useful result when no image can be found", async () => {
    discoverProductImage.mockResolvedValue(undefined);

    await expect(findProductImageAction(PRODUCT_URL)).resolves.toEqual({
      status: "not-found",
      message: "No image was found. You can paste an image URL instead.",
    });
  });

  it("returns German item and image messages for Germany", async () => {
    getRequestLocale.mockResolvedValue("de");
    discoverProductImage.mockResolvedValue(undefined);
    createItem.mockResolvedValue({ name: "Holzrassel" });

    await expect(
      createItemAction({ status: "idle" }, itemFormData()),
    ).resolves.toMatchObject({
      status: "success",
      message: "„Holzrassel“ wurde hinzugefügt.",
    });
    await expect(findProductImageAction(PRODUCT_URL)).resolves.toEqual({
      status: "not-found",
      message:
        "Es wurde kein Bild gefunden. Du kannst stattdessen eine Bild-URL einfügen.",
    });
  });
});

function itemFormData({ imageUrl = "" }: { imageUrl?: string } = {}): FormData {
  const formData = new FormData();
  formData.set("name", "Wooden rattle");
  formData.set("description", "Soft colors");
  formData.set("url", PRODUCT_URL);
  formData.set("imageUrl", imageUrl);
  formData.set("wanted", "1");
  return formData;
}
