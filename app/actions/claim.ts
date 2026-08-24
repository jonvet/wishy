"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { createClaim } from "@/lib/gift-store";
import {
  getGiftStoreErrorMessage,
  getMessages,
  type Locale,
} from "@/lib/i18n";
import { getRequestLocale } from "@/lib/request-locale";
import type { GiftStoreError } from "@/lib/types";
import { isGiftStoreError } from "@/lib/types";
import { createClaimInputSchema } from "@/lib/validation";

export type ClaimActionState = {
  status: "idle" | "success" | "error";
  message?: string;
  quantity?: number;
  fieldErrors?: Record<string, string[] | undefined>;
};

const itemIdSchema = z.uuid();

export async function claimGiftAction(
  _previousState: ClaimActionState,
  formData: FormData,
): Promise<ClaimActionState> {
  const locale = await getRequestLocale();
  const messages = getMessages(locale);
  const honeypot = formData.get("website");
  if (typeof honeypot === "string" && honeypot.length > 0) {
    return {
      status: "error",
      message: messages.claimSaveRefresh,
    };
  }

  const itemIdResult = itemIdSchema.safeParse(formData.get("itemId"));
  const claimResult = createClaimInputSchema.safeParse({
    id: formData.get("claimId"),
    quantity: formData.get("quantity"),
    name: formData.get("name"),
  });

  if (!itemIdResult.success || !claimResult.success) {
    const originalFieldErrors = claimResult.success
      ? undefined
      : claimResult.error.flatten().fieldErrors;
    const fieldErrors = localizeClaimFieldErrors(locale, originalFieldErrors);

    return {
      status: "error",
      message: messages.claimDetailsInvalid,
      fieldErrors,
    };
  }

  try {
    const claim = await createClaim(itemIdResult.data, claimResult.data);
    revalidatePath("/");
    revalidatePath("/admin");

    return {
      status: "success",
      message: messages.claimActionSuccess,
      quantity: claim.quantity,
    };
  } catch (error) {
    if (isGiftStoreError(error)) {
      logStoreFailure("Public claim failed", error);
      return {
        status: "error",
        message: publicStoreErrorMessage(locale, error),
      };
    }

    console.error("Public claim failed with an unexpected error.");
    return {
      status: "error",
      message: messages.claimSaveGeneric,
    };
  }
}

function publicStoreErrorMessage(
  locale: Locale,
  error: GiftStoreError,
): string {
  switch (error.code) {
    case "INVALID_INPUT":
    case "ITEM_NOT_FOUND":
    case "CLAIM_ID_CONFLICT":
    case "CLAIM_EXCEEDS_REMAINING":
    case "WRITE_CONFLICT":
      return getGiftStoreErrorMessage(locale, error);
    default:
      return getMessages(locale).claimSaveMoment;
  }
}

function localizeClaimFieldErrors(
  locale: Locale,
  fieldErrors: Record<string, string[] | undefined> | undefined,
): Record<string, string[] | undefined> | undefined {
  if (locale === "en" || !fieldErrors) {
    return fieldErrors;
  }

  const messages = getMessages(locale);
  return {
    ...(fieldErrors.quantity
      ? { quantity: [messages.claimQuantityInvalid] }
      : {}),
    ...(fieldErrors.name ? { name: [messages.claimNameInvalid] } : {}),
  };
}

function logStoreFailure(context: string, error: GiftStoreError): void {
  console.error(`${context}: ${error.code}`);
}
