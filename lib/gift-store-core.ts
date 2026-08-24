import {
  GIFT_STATE_SCHEMA_VERSION,
  GiftStoreError,
  type Claim,
  type CreateClaimInput,
  type CreateItemInput,
  type GiftItem,
  type GiftState,
  type PublicGiftItem,
  type UpdateItemInput,
} from "@/lib/types";
import {
  giftStateSchema,
  parseClaimId,
  parseCreateClaimInput,
  parseCreateItemInput,
  parseGiftState,
  parseItemId,
  parseUpdateItemInput,
} from "@/lib/validation";

export interface StoredGiftState {
  contents: string;
  version: string;
}

/**
 * A backend must implement compare-and-set writes. A null expected version
 * means "create only if no document exists".
 */
export interface GiftStateBackend {
  read(): Promise<StoredGiftState | null>;
  write(contents: string, expectedVersion: string | null): Promise<{ version: string }>;
}

export class StateConflictError extends Error {
  readonly name = "StateConflictError";

  constructor(message = "The saved gift list changed before this write completed.") {
    super(message);
  }
}

export interface GiftStoreOptions {
  now?: () => Date;
  createId?: () => string;
  /** Includes the first write attempt. */
  maxWriteAttempts?: number;
}

export interface GiftStore {
  getGiftState(): Promise<GiftState>;
  getPublicItems(): Promise<PublicGiftItem[]>;
  createItem(input: CreateItemInput): Promise<GiftItem>;
  updateItem(id: string, input: UpdateItemInput): Promise<GiftItem>;
  deleteItem(id: string): Promise<GiftItem>;
  createClaim(itemId: string, input: CreateClaimInput): Promise<Claim>;
  deleteClaim(itemId: string, claimId: string): Promise<Claim>;
}

interface MutationResult<T> {
  state: GiftState;
  result: T;
  changed?: boolean;
}

const DEFAULT_MAX_WRITE_ATTEMPTS = 4;

export function createGiftStore(
  backend: GiftStateBackend,
  options: GiftStoreOptions = {},
): GiftStore {
  const now = options.now ?? (() => new Date());
  const createId = options.createId ?? (() => globalThis.crypto.randomUUID());
  const maxWriteAttempts =
    options.maxWriteAttempts ?? DEFAULT_MAX_WRITE_ATTEMPTS;

  if (!Number.isInteger(maxWriteAttempts) || maxWriteAttempts < 1) {
    throw new TypeError("maxWriteAttempts must be a positive integer.");
  }

  async function getGiftState(): Promise<GiftState> {
    for (let attempt = 0; attempt < maxWriteAttempts; attempt += 1) {
      const stored = await readDocument();
      if (stored) {
        return decodeState(stored.contents);
      }

      const emptyState = createEmptyState();
      try {
        await writeDocument(encodeState(emptyState), null);
        return emptyState;
      } catch (error) {
        if (error instanceof StateConflictError) {
          continue;
        }
        throw error;
      }
    }

    throw writeConflictError();
  }

  async function getPublicItems(): Promise<PublicGiftItem[]> {
    const state = await getGiftState();
    return state.items.map(toPublicGiftItem);
  }

  async function createItem(input: CreateItemInput): Promise<GiftItem> {
    const values = parseCreateItemInput(input);
    const id = createId();

    return mutate((state) => {
      const timestamp = now().toISOString();
      const item: GiftItem = {
        id,
        ...values,
        claims: [],
        createdAt: timestamp,
        updatedAt: timestamp,
      };

      return {
        state: { ...state, items: [...state.items, item] },
        result: item,
      };
    });
  }

  async function updateItem(
    id: string,
    input: UpdateItemInput,
  ): Promise<GiftItem> {
    const itemId = parseItemId(id);
    const values = parseUpdateItemInput(input);

    return mutate((state) => {
      const itemIndex = state.items.findIndex((item) => item.id === itemId);
      if (itemIndex < 0) {
        throw itemNotFoundError();
      }

      const currentItem = state.items[itemIndex];
      const claimed = getClaimedQuantity(currentItem);
      if (values.wanted < claimed) {
        throw new GiftStoreError(
          "WANTED_BELOW_CLAIMED",
          `This item already has ${claimed} claimed ${claimed === 1 ? "unit" : "units"}, so the desired quantity cannot be less than ${claimed}.`,
        );
      }

      const updatedItem: GiftItem = {
        ...currentItem,
        ...values,
        updatedAt: now().toISOString(),
      };
      const items = [...state.items];
      items[itemIndex] = updatedItem;

      return { state: { ...state, items }, result: updatedItem };
    });
  }

  async function deleteItem(id: string): Promise<GiftItem> {
    const itemId = parseItemId(id);

    return mutate((state) => {
      const itemIndex = state.items.findIndex((item) => item.id === itemId);
      if (itemIndex < 0) {
        throw itemNotFoundError();
      }

      const item = state.items[itemIndex];
      return {
        state: {
          ...state,
          items: state.items.filter((candidate) => candidate.id !== itemId),
        },
        result: item,
      };
    });
  }

  async function createClaim(
    itemId: string,
    input: CreateClaimInput,
  ): Promise<Claim> {
    const validatedItemId = parseItemId(itemId);
    const values = parseCreateClaimInput(input);

    return mutate((state) => {
      const existingClaim = findClaim(state, values.id);
      if (existingClaim) {
        if (existingClaim.itemId !== validatedItemId) {
          throw new GiftStoreError(
            "CLAIM_ID_CONFLICT",
            "This claim request ID is already in use for another gift.",
          );
        }

        return { state, result: existingClaim.claim, changed: false };
      }

      const itemIndex = state.items.findIndex(
        (item) => item.id === validatedItemId,
      );
      if (itemIndex < 0) {
        throw itemNotFoundError();
      }

      const currentItem = state.items[itemIndex];
      const remaining = getRemainingQuantity(currentItem);
      if (values.quantity > remaining) {
        throw new GiftStoreError(
          "CLAIM_EXCEEDS_REMAINING",
          remaining === 0
            ? "This gift is already fully claimed."
            : `Only ${remaining} ${remaining === 1 ? "unit is" : "units are"} still available.`,
        );
      }

      const timestamp = now().toISOString();
      const claim: Claim = {
        id: values.id,
        quantity: values.quantity,
        ...(values.name ? { name: values.name } : {}),
        createdAt: timestamp,
      };
      const updatedItem: GiftItem = {
        ...currentItem,
        claims: [...currentItem.claims, claim],
        updatedAt: timestamp,
      };
      const items = [...state.items];
      items[itemIndex] = updatedItem;

      return { state: { ...state, items }, result: claim };
    });
  }

  async function deleteClaim(
    itemId: string,
    claimId: string,
  ): Promise<Claim> {
    const validatedItemId = parseItemId(itemId);
    const validatedClaimId = parseClaimId(claimId);

    return mutate((state) => {
      const itemIndex = state.items.findIndex(
        (item) => item.id === validatedItemId,
      );
      if (itemIndex < 0) {
        throw itemNotFoundError();
      }

      const currentItem = state.items[itemIndex];
      const claim = currentItem.claims.find(
        (candidate) => candidate.id === validatedClaimId,
      );
      if (!claim) {
        throw new GiftStoreError(
          "CLAIM_NOT_FOUND",
          "This claim no longer exists. Refresh the page and try again.",
        );
      }

      const updatedItem: GiftItem = {
        ...currentItem,
        claims: currentItem.claims.filter(
          (candidate) => candidate.id !== validatedClaimId,
        ),
        updatedAt: now().toISOString(),
      };
      const items = [...state.items];
      items[itemIndex] = updatedItem;

      return { state: { ...state, items }, result: claim };
    });
  }

  async function mutate<T>(
    applyMutation: (state: GiftState) => MutationResult<T>,
  ): Promise<T> {
    for (let attempt = 0; attempt < maxWriteAttempts; attempt += 1) {
      const stored = await readDocument();
      const state = stored
        ? decodeState(stored.contents)
        : createEmptyState();
      const mutation = applyMutation(state);

      if (mutation.changed === false) {
        return mutation.result;
      }

      const contents = encodeState(mutation.state);
      try {
        await writeDocument(contents, stored?.version ?? null);
        return mutation.result;
      } catch (error) {
        if (error instanceof StateConflictError) {
          continue;
        }
        throw error;
      }
    }

    throw writeConflictError();
  }

  async function readDocument(): Promise<StoredGiftState | null> {
    try {
      return await backend.read();
    } catch (error) {
      throw new GiftStoreError(
        "PERSISTENCE_READ_FAILED",
        "The gift list could not be loaded. Try again in a moment.",
        { cause: error },
      );
    }
  }

  async function writeDocument(
    contents: string,
    expectedVersion: string | null,
  ): Promise<void> {
    try {
      await backend.write(contents, expectedVersion);
    } catch (error) {
      if (error instanceof StateConflictError) {
        throw error;
      }

      throw new GiftStoreError(
        "PERSISTENCE_WRITE_FAILED",
        "The gift list could not be saved. Try again in a moment.",
        { cause: error },
      );
    }
  }

  return {
    getGiftState,
    getPublicItems,
    createItem,
    updateItem,
    deleteItem,
    createClaim,
    deleteClaim,
  };
}

export function getClaimedQuantity(item: GiftItem): number {
  return item.claims.reduce((total, claim) => total + claim.quantity, 0);
}

export function getRemainingQuantity(item: GiftItem): number {
  return Math.max(0, item.wanted - getClaimedQuantity(item));
}

export function toPublicGiftItem(item: GiftItem): PublicGiftItem {
  const claimed = getClaimedQuantity(item);
  return {
    id: item.id,
    name: item.name,
    ...(item.description ? { description: item.description } : {}),
    ...(item.url ? { url: item.url } : {}),
    ...(item.imageUrl ? { imageUrl: item.imageUrl } : {}),
    wanted: item.wanted,
    claimed,
    remaining: Math.max(0, item.wanted - claimed),
  };
}

function createEmptyState(): GiftState {
  return { schemaVersion: GIFT_STATE_SCHEMA_VERSION, items: [] };
}

function decodeState(contents: string): GiftState {
  let decoded: unknown;
  try {
    decoded = JSON.parse(contents);
  } catch (error) {
    throw new GiftStoreError(
      "INVALID_STATE",
      "The saved gift list is invalid. Restore a valid backup before you make changes.",
      { cause: error },
    );
  }

  return parseGiftState(decoded);
}

function encodeState(state: GiftState): string {
  const validated = giftStateSchema.safeParse(state);
  if (!validated.success) {
    throw new GiftStoreError(
      "INVALID_STATE",
      "The gift list change produced invalid data and was not saved.",
      { cause: validated.error },
    );
  }

  return JSON.stringify(validated.data, null, 2);
}

function findClaim(
  state: GiftState,
  claimId: string,
): { itemId: string; claim: Claim } | undefined {
  for (const item of state.items) {
    const claim = item.claims.find((candidate) => candidate.id === claimId);
    if (claim) {
      return { itemId: item.id, claim };
    }
  }

  return undefined;
}

function itemNotFoundError(): GiftStoreError {
  return new GiftStoreError(
    "ITEM_NOT_FOUND",
    "This gift no longer exists. Refresh the page and try again.",
  );
}

function writeConflictError(): GiftStoreError {
  return new GiftStoreError(
    "WRITE_CONFLICT",
    "Someone else changed the gift list at the same time. Try again.",
  );
}
