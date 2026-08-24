import { describe, expect, it } from "vitest";

import {
  createGiftStore,
  StateConflictError,
  type GiftStateBackend,
  type StoredGiftState,
} from "@/lib/gift-store-core";

const ITEM_ID_A = "f3a1df86-d1f6-408b-aa8b-b3604e8ecda0";
const ITEM_ID_B = "84b35b2a-38f3-49d7-b5b5-1616581bd8dd";
const CLAIM_ID_A = "f4306387-bc0b-4705-a3d7-70f805df0103";
const CLAIM_ID_B = "e750c146-678a-4800-9c0f-3d16666cfed3";
const FIXED_DATE = new Date("2026-08-24T12:00:00.000Z");

class MemoryBackend implements GiftStateBackend {
  document: StoredGiftState | null = null;
  conflictCount = 0;
  writeCount = 0;

  private version = 0;
  private gatedReadsRemaining = 0;
  private releaseGatedReads: (() => void) | undefined;
  private gatedReads: Promise<void> | undefined;

  constructor(contents?: string) {
    if (contents !== undefined) {
      this.version = 1;
      this.document = { contents, version: String(this.version) };
    }
  }

  gateNextReads(count: number): void {
    this.gatedReadsRemaining = count;
    this.gatedReads = new Promise((resolve) => {
      this.releaseGatedReads = resolve;
    });
  }

  async read(): Promise<StoredGiftState | null> {
    const snapshot = this.document ? { ...this.document } : null;

    if (this.gatedReadsRemaining > 0) {
      this.gatedReadsRemaining -= 1;
      if (this.gatedReadsRemaining === 0) {
        this.releaseGatedReads?.();
      }
      await this.gatedReads;
    }

    return snapshot;
  }

  async write(
    contents: string,
    expectedVersion: string | null,
  ): Promise<{ version: string }> {
    this.writeCount += 1;

    const hasExpectedDocument = expectedVersion !== null;
    const versionMatches = this.document?.version === expectedVersion;
    if (
      (hasExpectedDocument && !versionMatches) ||
      (!hasExpectedDocument && this.document !== null)
    ) {
      this.conflictCount += 1;
      throw new StateConflictError();
    }

    this.version += 1;
    this.document = { contents, version: String(this.version) };
    return { version: this.document.version };
  }
}

class AlwaysConflictingBackend implements GiftStateBackend {
  writeCount = 0;

  async read(): Promise<null> {
    return null;
  }

  async write(): Promise<{ version: string }> {
    this.writeCount += 1;
    throw new StateConflictError();
  }
}

function makeStore(
  backend: GiftStateBackend,
  ids: string[] = [ITEM_ID_A, ITEM_ID_B],
) {
  let idIndex = 0;
  return createGiftStore(backend, {
    now: () => FIXED_DATE,
    createId: () => ids[idIndex++] ?? ITEM_ID_B,
  });
}

describe("gift store initialization", () => {
  it("creates one empty state when two instances initialize together", async () => {
    const backend = new MemoryBackend();
    const firstStore = makeStore(backend);
    const secondStore = makeStore(backend);
    backend.gateNextReads(2);

    const [firstState, secondState] = await Promise.all([
      firstStore.getGiftState(),
      secondStore.getGiftState(),
    ]);

    expect(firstState).toEqual({ schemaVersion: 1, items: [] });
    expect(secondState).toEqual(firstState);
    expect(backend.conflictCount).toBe(1);
    expect(JSON.parse(backend.document!.contents)).toEqual(firstState);
  });

  it("does not replace invalid saved JSON with an empty state", async () => {
    const backend = new MemoryBackend("not json");
    const store = makeStore(backend);

    await expect(store.getGiftState()).rejects.toMatchObject({
      code: "INVALID_STATE",
    });
    expect(backend.writeCount).toBe(0);
    expect(backend.document?.contents).toBe("not json");
  });
});

describe("gift store concurrency", () => {
  it("preserves concurrent item creations after an ETag conflict", async () => {
    const backend = new MemoryBackend();
    const store = makeStore(backend);
    await store.getGiftState();
    backend.gateNextReads(2);

    await Promise.all([
      store.createItem({ name: "Bunny", wanted: 1 }),
      store.createItem({ name: "Blanket", wanted: 2 }),
    ]);

    const state = await store.getGiftState();
    expect(state.items.map((item) => item.name).sort()).toEqual([
      "Blanket",
      "Bunny",
    ]);
    expect(backend.conflictCount).toBe(1);
  });

  it("allows exactly one claimant to take the last unit", async () => {
    const backend = new MemoryBackend();
    const store = makeStore(backend);
    const item = await store.createItem({ name: "Bunny", wanted: 1 });
    backend.gateNextReads(2);

    const outcomes = await Promise.allSettled([
      store.createClaim(item.id, { id: CLAIM_ID_A, quantity: 1, name: "Nan" }),
      store.createClaim(item.id, { id: CLAIM_ID_B, quantity: 1, name: "Pop" }),
    ]);

    expect(outcomes.filter((outcome) => outcome.status === "fulfilled")).toHaveLength(1);
    const rejected = outcomes.find(
      (outcome): outcome is PromiseRejectedResult =>
        outcome.status === "rejected",
    );
    expect(rejected?.reason).toMatchObject({
      code: "CLAIM_EXCEEDS_REMAINING",
    });

    const state = await store.getGiftState();
    expect(state.items[0].claims).toHaveLength(1);
    expect(backend.conflictCount).toBe(1);
  });

  it("preserves concurrent claims for different gifts", async () => {
    const backend = new MemoryBackend();
    const store = makeStore(backend);
    const firstItem = await store.createItem({ name: "Bunny", wanted: 1 });
    const secondItem = await store.createItem({ name: "Blanket", wanted: 1 });
    backend.gateNextReads(2);

    await Promise.all([
      store.createClaim(firstItem.id, { id: CLAIM_ID_A, quantity: 1 }),
      store.createClaim(secondItem.id, { id: CLAIM_ID_B, quantity: 1 }),
    ]);

    const state = await store.getGiftState();
    expect(state.items[0].claims).toHaveLength(1);
    expect(state.items[1].claims).toHaveLength(1);
    expect(backend.conflictCount).toBe(1);
  });

  it("stops after the configured conflict attempts", async () => {
    const backend = new AlwaysConflictingBackend();
    const store = createGiftStore(backend, {
      maxWriteAttempts: 3,
      createId: () => ITEM_ID_A,
      now: () => FIXED_DATE,
    });

    await expect(
      store.createItem({ name: "Bunny", wanted: 1 }),
    ).rejects.toMatchObject({ code: "WRITE_CONFLICT" });
    expect(backend.writeCount).toBe(3);
  });
});

describe("gift and claim rules", () => {
  it("makes claim creation idempotent with the client claim ID", async () => {
    const backend = new MemoryBackend();
    const store = makeStore(backend);
    const item = await store.createItem({ name: "Blankets", wanted: 3 });

    const first = await store.createClaim(item.id, {
      id: CLAIM_ID_A,
      quantity: 1,
      name: "Auntie",
    });
    const replay = await store.createClaim(item.id, {
      id: CLAIM_ID_A,
      quantity: 2,
      name: "Changed retry data",
    });

    expect(replay).toEqual(first);
    const state = await store.getGiftState();
    expect(state.items[0].claims).toEqual([first]);
  });

  it("does not let wanted fall below the claimed total", async () => {
    const backend = new MemoryBackend();
    const store = makeStore(backend);
    const item = await store.createItem({ name: "Blankets", wanted: 3 });
    await store.createClaim(item.id, { id: CLAIM_ID_A, quantity: 2 });

    await expect(
      store.updateItem(item.id, { name: "Blankets", wanted: 1 }),
    ).rejects.toMatchObject({
      code: "WANTED_BELOW_CLAIMED",
      message: expect.stringContaining("2 claimed units"),
    });
  });

  it("removes individual claims and items", async () => {
    const backend = new MemoryBackend();
    const store = makeStore(backend);
    const item = await store.createItem({ name: "Blankets", wanted: 2 });
    const claim = await store.createClaim(item.id, {
      id: CLAIM_ID_A,
      quantity: 1,
    });

    await expect(store.deleteClaim(item.id, claim.id)).resolves.toEqual(claim);
    await expect(store.deleteItem(item.id)).resolves.toMatchObject({ id: item.id });
    await expect(store.deleteItem(item.id)).rejects.toMatchObject({
      code: "ITEM_NOT_FOUND",
    });
  });

  it("returns a public projection with no claim details", async () => {
    const backend = new MemoryBackend();
    const store = makeStore(backend);
    const item = await store.createItem({
      name: "Blankets",
      description: "Soft and warm",
      wanted: 3,
    });
    await store.createClaim(item.id, {
      id: CLAIM_ID_A,
      quantity: 1,
      name: "Private person",
    });

    const publicItems = await store.getPublicItems();
    expect(publicItems).toEqual([
      {
        id: item.id,
        name: "Blankets",
        description: "Soft and warm",
        wanted: 3,
        claimed: 1,
        remaining: 2,
      },
    ]);
    expect(JSON.stringify(publicItems)).not.toContain("Private person");
    expect(publicItems[0]).not.toHaveProperty("claims");
  });
});
