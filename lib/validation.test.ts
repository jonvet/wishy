import { describe, expect, it } from "vitest";

import {
  parseCreateClaimFormData,
  parseCreateItemFormData,
  parseGiftState,
} from "@/lib/validation";
import { GiftStoreError } from "@/lib/types";

describe("gift input validation", () => {
  it("parses and normalizes item form data", () => {
    const formData = new FormData();
    formData.set("name", "  Bunny blanket  ");
    formData.set("description", "  ");
    formData.set("url", "https://example.com/blanket");
    formData.set("imageUrl", "");
    formData.set("wanted", "2");

    expect(parseCreateItemFormData(formData)).toEqual({
      name: "Bunny blanket",
      description: undefined,
      url: "https://example.com/blanket",
      imageUrl: undefined,
      wanted: 2,
    });
  });

  it("accepts claimId from a hidden form field", () => {
    const formData = new FormData();
    formData.set("claimId", "79ee511a-8643-4c6b-aa46-7866e1016b07");
    formData.set("quantity", "1");
    formData.set("name", "  Nan  ");

    expect(parseCreateClaimFormData(formData)).toEqual({
      id: "79ee511a-8643-4c6b-aa46-7866e1016b07",
      quantity: 1,
      name: "Nan",
    });
  });

  it("rejects unsafe URL protocols with a friendly typed error", () => {
    const formData = new FormData();
    formData.set("name", "Blanket");
    formData.set("url", "javascript:alert(1)");
    formData.set("wanted", "1");

    expect(() => parseCreateItemFormData(formData)).toThrowError(
      expect.objectContaining<Partial<GiftStoreError>>({
        code: "INVALID_INPUT",
        message: expect.stringContaining("http:// or https://"),
      }),
    );
  });
});

describe("saved state validation", () => {
  it("rejects duplicate claim IDs and claims above the wanted quantity", () => {
    const timestamp = "2026-08-24T12:00:00.000Z";
    const claimId = "013b6a65-0737-489a-9d35-e1ec23cd4855";
    const invalidState = {
      schemaVersion: 1,
      items: [
        {
          id: "a6cd4700-1ca4-4441-9d3b-0f5083058618",
          name: "Blankets",
          wanted: 1,
          claims: [
            { id: claimId, quantity: 1, createdAt: timestamp },
            { id: claimId, quantity: 1, createdAt: timestamp },
          ],
          createdAt: timestamp,
          updatedAt: timestamp,
        },
      ],
    };

    expect(() => parseGiftState(invalidState)).toThrowError(
      expect.objectContaining<Partial<GiftStoreError>>({
        code: "INVALID_STATE",
      }),
    );
  });
});
