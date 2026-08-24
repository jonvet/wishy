export const GIFT_STATE_SCHEMA_VERSION = 1 as const;

export interface Claim {
  id: string;
  quantity: number;
  name?: string;
  createdAt: string;
}

export interface GiftItem {
  id: string;
  name: string;
  description?: string;
  url?: string;
  imageUrl?: string;
  wanted: number;
  claims: Claim[];
  createdAt: string;
  updatedAt: string;
}

export interface GiftState {
  schemaVersion: typeof GIFT_STATE_SCHEMA_VERSION;
  items: GiftItem[];
}

/**
 * The only item shape that public pages can use. It intentionally contains no
 * claim IDs, names, timestamps, or quantities from individual claims.
 */
export interface PublicGiftItem {
  id: string;
  name: string;
  description?: string;
  url?: string;
  imageUrl?: string;
  wanted: number;
  claimed: number;
  remaining: number;
}

export interface CreateItemInput {
  name: string;
  description?: string;
  url?: string;
  imageUrl?: string;
  wanted: number;
}

export type UpdateItemInput = CreateItemInput;

export interface CreateClaimInput {
  /** A UUID that the client creates once and reuses for request retries. */
  id: string;
  quantity: number;
  name?: string;
}

export type GiftStoreErrorCode =
  | "INVALID_INPUT"
  | "INVALID_STATE"
  | "ITEM_NOT_FOUND"
  | "CLAIM_NOT_FOUND"
  | "CLAIM_ID_CONFLICT"
  | "CLAIM_EXCEEDS_REMAINING"
  | "WANTED_BELOW_CLAIMED"
  | "WRITE_CONFLICT"
  | "PERSISTENCE_READ_FAILED"
  | "PERSISTENCE_WRITE_FAILED";

export class GiftStoreError extends Error {
  readonly name = "GiftStoreError";

  constructor(
    readonly code: GiftStoreErrorCode,
    message: string,
    options?: ErrorOptions,
  ) {
    super(message, options);
  }
}

export function isGiftStoreError(error: unknown): error is GiftStoreError {
  return error instanceof GiftStoreError;
}
