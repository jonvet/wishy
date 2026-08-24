import { describe, expect, it } from "vitest";

import {
  detectLocale,
  getGiftStoreErrorMessage,
  getMessages,
} from "@/lib/i18n";
import { GiftStoreError } from "@/lib/types";

describe("locale detection", () => {
  it("uses German for a request from Germany", () => {
    expect(
      detectLocale(
        requestHeaders({
          "x-vercel-ip-country": "DE",
          "accept-language": "en-GB,en;q=0.9",
        }),
      ),
    ).toBe("de");
  });

  it("uses English for a known country other than Germany", () => {
    expect(
      detectLocale(
        requestHeaders({
          "x-vercel-ip-country": "AT",
          "accept-language": "de-DE,de;q=0.9",
        }),
      ),
    ).toBe("en");
  });

  it("does not use the language fallback when a country header is present", () => {
    expect(
      detectLocale(
        requestHeaders({
          "x-vercel-ip-country": "",
          "accept-language": "de-DE,de;q=0.9",
        }),
      ),
    ).toBe("en");
  });

  it("uses the preferred supported browser language without a country header", () => {
    expect(
      detectLocale(
        requestHeaders({
          "accept-language": "fr-FR;q=0.7,en-GB;q=0.8,de-DE;q=0.9",
        }),
      ),
    ).toBe("de");
  });

  it("defaults to English without usable location or language data", () => {
    expect(detectLocale(requestHeaders({}))).toBe("en");
    expect(
      detectLocale(requestHeaders({ "accept-language": "de;q=0,en;q=0.8" })),
    ).toBe("en");
  });
});

describe("translations", () => {
  it("provides German interface text and dynamic messages", () => {
    const messages = getMessages("de");

    expect(messages.brand).toBe("Kleine Wünsche");
    expect(messages.homeWishCount(2)).toBe("2 Wünsche");
    expect(messages.claimSuccessThanks(1, "Holzrassel")).toBe(
      "Danke! Du hast 1 × Holzrassel reserviert.",
    );
  });

  it("localizes gift-store errors at the interface boundary", () => {
    const error = new GiftStoreError(
      "CLAIM_EXCEEDS_REMAINING",
      "Only 1 unit is still available.",
    );

    expect(getGiftStoreErrorMessage("de", error)).toBe(
      "Die gewünschte Anzahl ist nicht mehr verfügbar.",
    );
    expect(getGiftStoreErrorMessage("en", error)).toBe(error.message);
  });
});

function requestHeaders(
  values: Record<string, string>,
): Pick<Headers, "get" | "has"> {
  const headers = new Headers(values);
  return {
    get: headers.get.bind(headers),
    has: headers.has.bind(headers),
  };
}
