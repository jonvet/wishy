import { z } from "zod";

import {
  GIFT_STATE_SCHEMA_VERSION,
  GiftStoreError,
  type CreateClaimInput,
  type CreateItemInput,
  type GiftState,
  type UpdateItemInput,
} from "@/lib/types";

export const MAX_ITEM_NAME_LENGTH = 120;
export const MAX_DESCRIPTION_LENGTH = 1_000;
export const MAX_URL_LENGTH = 2_048;
export const MAX_CLAIMANT_NAME_LENGTH = 100;
export const MAX_ITEM_QUANTITY = 999;

export const itemIdSchema = z.uuid("The gift ID is invalid.");
export const claimIdSchema = z.uuid("The claim ID is invalid.");

const optionalDescriptionInputSchema = z.preprocess(
  emptyStringToUndefined,
  z
    .string()
    .trim()
    .max(
      MAX_DESCRIPTION_LENGTH,
      `Description must have at most ${MAX_DESCRIPTION_LENGTH} characters.`,
    )
    .optional(),
);

const optionalNameInputSchema = z.preprocess(
  emptyStringToUndefined,
  z
    .string()
    .trim()
    .max(
      MAX_CLAIMANT_NAME_LENGTH,
      `Your name must have at most ${MAX_CLAIMANT_NAME_LENGTH} characters.`,
    )
    .optional(),
);

const optionalUrlInputSchema = z.preprocess(
  emptyStringToUndefined,
  z
    .string()
    .trim()
    .max(MAX_URL_LENGTH, `URL must have at most ${MAX_URL_LENGTH} characters.`)
    .url("Enter a valid URL.")
    .refine(hasSafeWebProtocol, "URL must start with http:// or https://.")
    .optional(),
);

const itemInputShape = {
  name: z
    .string()
    .trim()
    .min(1, "Name is required.")
    .max(
      MAX_ITEM_NAME_LENGTH,
      `Name must have at most ${MAX_ITEM_NAME_LENGTH} characters.`,
    ),
  description: optionalDescriptionInputSchema,
  url: optionalUrlInputSchema,
  imageUrl: optionalUrlInputSchema,
  wanted: z.coerce
    .number()
    .int("Quantity wanted must be a whole number.")
    .min(1, "Quantity wanted must be at least 1.")
    .max(
      MAX_ITEM_QUANTITY,
      `Quantity wanted must not exceed ${MAX_ITEM_QUANTITY}.`,
    ),
};

export const createItemInputSchema: z.ZodType<CreateItemInput> = z
  .object(itemInputShape)
  .strict();

export const updateItemInputSchema: z.ZodType<UpdateItemInput> = z
  .object(itemInputShape)
  .strict();

export const createClaimInputSchema: z.ZodType<CreateClaimInput> = z
  .object({
    id: z.uuid("The claim request ID is invalid."),
    quantity: z.coerce
      .number()
      .int("Claim quantity must be a whole number.")
      .min(1, "Claim quantity must be at least 1.")
      .max(
        MAX_ITEM_QUANTITY,
        `Claim quantity must not exceed ${MAX_ITEM_QUANTITY}.`,
      ),
    name: optionalNameInputSchema,
  })
  .strict();

const storedClaimSchema = z
  .object({
    id: z.uuid(),
    quantity: z.number().int().min(1).max(MAX_ITEM_QUANTITY),
    name: z.string().max(MAX_CLAIMANT_NAME_LENGTH).optional(),
    createdAt: z.iso.datetime(),
  })
  .strict();

const storedItemSchema = z
  .object({
    id: z.uuid(),
    name: z.string().min(1).max(MAX_ITEM_NAME_LENGTH),
    description: z.string().max(MAX_DESCRIPTION_LENGTH).optional(),
    url: z
      .url()
      .max(MAX_URL_LENGTH)
      .refine(hasSafeWebProtocol)
      .optional(),
    imageUrl: z
      .url()
      .max(MAX_URL_LENGTH)
      .refine(hasSafeWebProtocol)
      .optional(),
    wanted: z.number().int().min(1).max(MAX_ITEM_QUANTITY),
    claims: z.array(storedClaimSchema),
    createdAt: z.iso.datetime(),
    updatedAt: z.iso.datetime(),
  })
  .strict();

export const giftStateSchema: z.ZodType<GiftState> = z
  .object({
    schemaVersion: z.literal(GIFT_STATE_SCHEMA_VERSION),
    items: z.array(storedItemSchema),
  })
  .strict()
  .superRefine((state, context) => {
    const itemIds = new Set<string>();
    const claimIds = new Set<string>();

    state.items.forEach((item, itemIndex) => {
      if (itemIds.has(item.id)) {
        context.addIssue({
          code: "custom",
          message: "Item IDs must be unique.",
          path: ["items", itemIndex, "id"],
        });
      }
      itemIds.add(item.id);

      const claimed = item.claims.reduce(
        (total, claim) => total + claim.quantity,
        0,
      );
      if (claimed > item.wanted) {
        context.addIssue({
          code: "custom",
          message: "Claimed quantity must not exceed quantity wanted.",
          path: ["items", itemIndex, "wanted"],
        });
      }

      item.claims.forEach((claim, claimIndex) => {
        if (claimIds.has(claim.id)) {
          context.addIssue({
            code: "custom",
            message: "Claim IDs must be unique.",
            path: ["items", itemIndex, "claims", claimIndex, "id"],
          });
        }
        claimIds.add(claim.id);
      });
    });
  });

export function parseCreateItemInput(input: unknown): CreateItemInput {
  return parseInput(createItemInputSchema, input);
}

export function parseUpdateItemInput(input: unknown): UpdateItemInput {
  return parseInput(updateItemInputSchema, input);
}

export function parseCreateClaimInput(input: unknown): CreateClaimInput {
  return parseInput(createClaimInputSchema, input);
}

export function parseItemId(input: unknown): string {
  return parseInput(itemIdSchema, input);
}

export function parseClaimId(input: unknown): string {
  return parseInput(claimIdSchema, input);
}

export function parseCreateItemFormData(formData: FormData): CreateItemInput {
  return parseCreateItemInput(itemInputFromFormData(formData));
}

export function parseUpdateItemFormData(formData: FormData): UpdateItemInput {
  return parseUpdateItemInput(itemInputFromFormData(formData));
}

export function parseCreateClaimFormData(formData: FormData): CreateClaimInput {
  return parseCreateClaimInput({
    id: formData.get("claimId") ?? formData.get("id"),
    quantity: formData.get("quantity"),
    name: formData.get("name"),
  });
}

export function parseGiftState(input: unknown): GiftState {
  const result = giftStateSchema.safeParse(input);
  if (!result.success) {
    throw new GiftStoreError(
      "INVALID_STATE",
      "The saved gift list is invalid. Restore a valid backup before you make changes.",
      { cause: result.error },
    );
  }

  return result.data;
}

function parseInput<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (!result.success) {
    const issue = result.error.issues[0];
    const field = issue?.path.length ? `${String(issue.path[0])}: ` : "";
    throw new GiftStoreError(
      "INVALID_INPUT",
      `${field}${issue?.message ?? "Check the form values."}`,
      { cause: result.error },
    );
  }

  return result.data;
}

function itemInputFromFormData(formData: FormData): Record<string, FormDataEntryValue | null> {
  return {
    name: formData.get("name"),
    description: formData.get("description"),
    url: formData.get("url"),
    imageUrl: formData.get("imageUrl"),
    wanted: formData.get("wanted"),
  };
}

function emptyStringToUndefined(value: unknown): unknown {
  return value === null ||
    (typeof value === "string" && value.trim() === "")
    ? undefined
    : value;
}

function hasSafeWebProtocol(value: string): boolean {
  try {
    const protocol = new URL(value).protocol;
    return protocol === "http:" || protocol === "https:";
  } catch {
    return false;
  }
}
