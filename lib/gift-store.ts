import "server-only";

import {
  BlobPreconditionFailedError,
  get,
  put,
} from "@vercel/blob";

import {
  createGiftStore,
  StateConflictError,
  type GiftStateBackend,
  type StoredGiftState,
} from "@/lib/gift-store-core";

export const GIFT_STATE_PATHNAME = "state/gifts.json";
const MAX_GIFT_STATE_BYTES = 1_000_000;

export class VercelBlobGiftStateBackend implements GiftStateBackend {
  async read(): Promise<StoredGiftState | null> {
    const result = await get(GIFT_STATE_PATHNAME, {
      access: "private",
      useCache: false,
    });

    if (!result) {
      return null;
    }

    if (result.statusCode !== 200) {
      throw new Error(`Unexpected Blob response status: ${result.statusCode}`);
    }

    if (result.blob.size > MAX_GIFT_STATE_BYTES) {
      await result.stream.cancel();
      throw new Error("The saved gift state is larger than the supported limit.");
    }

    return {
      contents: await new Response(result.stream).text(),
      version: result.blob.etag,
    };
  }

  async write(
    contents: string,
    expectedVersion: string | null,
  ): Promise<{ version: string }> {
    try {
      const result = await put(GIFT_STATE_PATHNAME, contents, {
        access: "private",
        addRandomSuffix: false,
        allowOverwrite: expectedVersion !== null,
        cacheControlMaxAge: 60,
        ...(expectedVersion !== null ? { ifMatch: expectedVersion } : {}),
        contentType: "application/json",
      });

      return { version: result.etag };
    } catch (error) {
      if (error instanceof BlobPreconditionFailedError) {
        throw new StateConflictError();
      }

      // Blob has no specific exported error for a create-only pathname that
      // already exists. Confirm that case with a consistent read before the
      // core retries. If the read also fails, preserve the original error.
      if (expectedVersion === null && (await this.documentNowExists())) {
        throw new StateConflictError();
      }

      throw error;
    }
  }

  private async documentNowExists(): Promise<boolean> {
    try {
      const existing = await get(GIFT_STATE_PATHNAME, {
        access: "private",
        useCache: false,
      });
      if (!existing) {
        return false;
      }

      if (existing.statusCode === 200) {
        await existing.stream.cancel();
      }
      return true;
    } catch {
      return false;
    }
  }
}

const giftStore = createGiftStore(new VercelBlobGiftStateBackend());

export const getGiftState = giftStore.getGiftState;
export const getPublicItems = giftStore.getPublicItems;
export const createItem = giftStore.createItem;
export const updateItem = giftStore.updateItem;
export const deleteItem = giftStore.deleteItem;
export const createClaim = giftStore.createClaim;
export const deleteClaim = giftStore.deleteClaim;

export type {
  Claim,
  CreateClaimInput,
  CreateItemInput,
  GiftItem,
  GiftState,
  PublicGiftItem,
  UpdateItemInput,
} from "@/lib/types";
