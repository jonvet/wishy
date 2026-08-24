import { beforeEach, describe, expect, it, vi } from "vitest";

const { lookup } = vi.hoisted(() => ({
  lookup: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("node:dns/promises", () => ({ lookup }));

import { discoverProductImage } from "@/lib/product-image";

const PRODUCT_URL = "https://shop.example/products/rattle";

describe("product image discovery", () => {
  beforeEach(() => {
    lookup.mockReset();
    lookup.mockResolvedValue([{ address: "93.184.216.34", family: 4 }]);
    vi.unstubAllGlobals();
  });

  it("uses Open Graph metadata and resolves a relative image URL", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      htmlResponse(`
        <html><head>
          <meta content="/images/rattle.jpg" property="og:image">
        </head></html>
      `),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(discoverProductImage(PRODUCT_URL)).resolves.toBe(
      "https://shop.example/images/rattle.jpg",
    );
  });

  it("prefers a secure Open Graph image over other metadata", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        htmlResponse(`
          <meta name="twitter:image" content="https://cdn.example/twitter.jpg">
          <meta property="og:image" content="https://cdn.example/open-graph.jpg">
          <meta property="og:image:secure_url" content="https://cdn.example/secure.jpg">
        `),
      ),
    );

    await expect(discoverProductImage(PRODUCT_URL)).resolves.toBe(
      "https://cdn.example/secure.jpg",
    );
  });

  it("uses Product JSON-LD when social metadata is absent", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        htmlResponse(`
          <script type="application/ld+json">
            {"@type":"Product","image":["https://cdn.example/product.jpg"]}
          </script>
        `),
      ),
    );

    await expect(discoverProductImage(PRODUCT_URL)).resolves.toBe(
      "https://cdn.example/product.jpg",
    );
  });

  it("validates every redirect before following it", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(null, {
          status: 302,
          headers: { location: "https://other.example/item" },
        }),
      )
      .mockResolvedValueOnce(
        htmlResponse(
          '<meta property="og:image" content="https://cdn.example/item.jpg">',
        ),
      );
    vi.stubGlobal("fetch", fetchMock);

    await expect(discoverProductImage(PRODUCT_URL)).resolves.toBe(
      "https://cdn.example/item.jpg",
    );
    expect(lookup).toHaveBeenCalledWith("shop.example", {
      all: true,
      verbatim: true,
    });
    expect(lookup).toHaveBeenCalledWith("other.example", {
      all: true,
      verbatim: true,
    });
  });

  it("rejects local and private destinations without fetching them", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      discoverProductImage("http://127.0.0.1/private"),
    ).resolves.toBeUndefined();

    lookup.mockResolvedValueOnce([{ address: "10.0.0.8", family: 4 }]);
    await expect(
      discoverProductImage("https://private.example/item"),
    ).resolves.toBeUndefined();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects a redirect to a private destination", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(null, {
        status: 302,
        headers: { location: "http://169.254.169.254/latest/meta-data" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(discoverProductImage(PRODUCT_URL)).resolves.toBeUndefined();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("ignores non-HTML and oversized responses", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(
          new Response("not html", {
            headers: { "content-type": "text/plain" },
          }),
        )
        .mockResolvedValueOnce(
          htmlResponse("<html></html>", { "content-length": "1000001" }),
        ),
    );

    await expect(discoverProductImage(PRODUCT_URL)).resolves.toBeUndefined();
    await expect(discoverProductImage(PRODUCT_URL)).resolves.toBeUndefined();
  });

  it("returns no image when metadata is absent or the request fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(htmlResponse("<html><head></head></html>"))
        .mockRejectedValueOnce(new Error("network failed")),
    );

    await expect(discoverProductImage(PRODUCT_URL)).resolves.toBeUndefined();
    await expect(discoverProductImage(PRODUCT_URL)).resolves.toBeUndefined();
  });
});

function htmlResponse(
  body: string,
  headers: Record<string, string> = {},
): Response {
  return new Response(body, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      ...headers,
    },
  });
}
