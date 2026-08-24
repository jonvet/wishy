"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { AdminAuthenticationError, deleteAdminSession, requireAdmin } from "@/lib/auth";
import {
  createItem,
  deleteClaim,
  deleteItem,
  updateItem,
} from "@/lib/gift-store";
import type {
  FormActionState,
  ProductImageLookupState,
} from "@/lib/action-state";
import {
  getGiftStoreErrorMessage,
  getMessages,
  type Locale,
} from "@/lib/i18n";
import { discoverProductImage } from "@/lib/product-image";
import { getRequestLocale } from "@/lib/request-locale";
import { isGiftStoreError } from "@/lib/types";
import {
  MAX_URL_LENGTH,
  parseCreateItemFormData,
  parseUpdateItemFormData,
} from "@/lib/validation";

const idSchema = z.uuid();
const productUrlSchema = z
  .string()
  .trim()
  .max(MAX_URL_LENGTH)
  .url()
  .refine((value) => {
    const protocol = new URL(value).protocol;
    return protocol === "http:" || protocol === "https:";
  });

export async function createItemAction(
  _previousState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const locale = await getRequestLocale();
  const messages = getMessages(locale);
  try {
    await requireAdmin();
    const input = await addDiscoveredImage(parseCreateItemFormData(formData));
    const item = await createItem(input);
    refreshRegistryPages();
    return {
      status: "success",
      message: messages.itemAdded(item.name),
      imageUrl: item.imageUrl,
    };
  } catch (error) {
    return adminActionFailure("Create item failed", error, locale);
  }
}

export async function updateItemAction(
  _previousState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const locale = await getRequestLocale();
  const messages = getMessages(locale);
  try {
    await requireAdmin();
    const itemId = parseId(formData.get("itemId"));
    const input = await addDiscoveredImage(parseUpdateItemFormData(formData));
    const item = await updateItem(itemId, input);
    refreshRegistryPages();
    return {
      status: "success",
      message: messages.itemSaved(item.name),
      imageUrl: item.imageUrl,
    };
  } catch (error) {
    return adminActionFailure("Update item failed", error, locale);
  }
}

export async function deleteItemAction(
  _previousState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const locale = await getRequestLocale();
  const messages = getMessages(locale);
  try {
    await requireAdmin();
    const item = await deleteItem(parseId(formData.get("itemId")));
    refreshRegistryPages();
    return { status: "success", message: messages.itemDeleted(item.name) };
  } catch (error) {
    return adminActionFailure("Delete item failed", error, locale);
  }
}

export async function deleteClaimAction(
  _previousState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const locale = await getRequestLocale();
  const messages = getMessages(locale);
  try {
    await requireAdmin();
    const itemId = parseId(formData.get("itemId"));
    const claimId = parseId(formData.get("claimId"));
    await deleteClaim(itemId, claimId);
    refreshRegistryPages();
    return { status: "success", message: messages.claimRemoved };
  } catch (error) {
    return adminActionFailure("Delete claim failed", error, locale);
  }
}

export async function findProductImageAction(
  productUrl: string,
): Promise<ProductImageLookupState> {
  const messages = getMessages(await getRequestLocale());
  try {
    await requireAdmin();
    const validatedUrl = productUrlSchema.parse(productUrl);
    const imageUrl = await discoverProductImage(validatedUrl);

    if (!imageUrl) {
      return {
        status: "not-found",
        message: messages.imageNotFound,
      };
    }

    return { status: "success", imageUrl };
  } catch (error) {
    if (error instanceof AdminAuthenticationError) {
      return {
        status: "error",
        message: messages.adminSessionExpired,
      };
    }

    if (error instanceof z.ZodError) {
      return {
        status: "error",
        message: messages.invalidProductUrl,
      };
    }

    console.error("Product image discovery failed with an unexpected error.");
    return {
      status: "error",
      message: messages.imageLookupFailed,
    };
  }
}

export async function logoutAction(): Promise<never> {
  await deleteAdminSession();
  redirect("/admin/login");
}

function parseId(value: FormDataEntryValue | null): string {
  const result = idSchema.safeParse(value);
  if (!result.success) {
    throw new Error("The supplied ID is invalid.");
  }
  return result.data;
}

function refreshRegistryPages(): void {
  revalidatePath("/");
  revalidatePath("/admin");
}

async function addDiscoveredImage<
  T extends { imageUrl?: string; url?: string },
>(input: T): Promise<T> {
  if (input.imageUrl || !input.url) {
    return input;
  }

  try {
    const imageUrl = await discoverProductImage(input.url);
    return imageUrl ? { ...input, imageUrl } : input;
  } catch {
    return input;
  }
}

function adminActionFailure(
  context: string,
  error: unknown,
  locale: Locale,
): FormActionState {
  const messages = getMessages(locale);
  if (error instanceof AdminAuthenticationError) {
    return {
      status: "error",
      message: messages.adminSessionExpired,
    };
  }

  if (isGiftStoreError(error)) {
    console.error(`${context}: ${error.code}`);
    return {
      status: "error",
      message: getGiftStoreErrorMessage(locale, error),
    };
  }

  console.error(`${context} with an unexpected error.`);
  return {
    status: "error",
    message: messages.saveChangeFailed,
  };
}
