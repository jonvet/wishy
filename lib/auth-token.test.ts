import { SignJWT } from "jose";
import { describe, expect, it } from "vitest";

import {
  ADMIN_SESSION_MAX_AGE_SECONDS,
  createAdminSessionToken,
  verifyAdminSessionToken,
} from "@/lib/auth-token";

const SECRET = "a-secure-session-secret-with-32-bytes";
const OTHER_SECRET = "a-different-session-secret-32-bytes";
const ISSUED_AT = new Date("2026-08-24T12:00:00.000Z");

describe("admin session tokens", () => {
  it("accepts a current admin session", async () => {
    const token = await createAdminSessionToken(SECRET, ISSUED_AT);
    const currentDate = new Date(ISSUED_AT.getTime() + 1_000);

    await expect(
      verifyAdminSessionToken(token, SECRET, currentDate),
    ).resolves.toBe(true);
  });

  it("rejects a session at its expiry time", async () => {
    const token = await createAdminSessionToken(SECRET, ISSUED_AT);
    const expiry = new Date(
      ISSUED_AT.getTime() + ADMIN_SESSION_MAX_AGE_SECONDS * 1_000,
    );

    await expect(
      verifyAdminSessionToken(token, SECRET, expiry),
    ).resolves.toBe(false);
  });

  it("rejects a token signed with a different secret", async () => {
    const token = await createAdminSessionToken(SECRET, ISSUED_AT);

    await expect(
      verifyAdminSessionToken(token, OTHER_SECRET, ISSUED_AT),
    ).resolves.toBe(false);
  });

  it("rejects a valid token without the admin role", async () => {
    const issuedAt = Math.floor(ISSUED_AT.getTime() / 1_000);
    const token = await new SignJWT({ role: "visitor" })
      .setProtectedHeader({ alg: "HS256" })
      .setIssuedAt(issuedAt)
      .setExpirationTime(issuedAt + ADMIN_SESSION_MAX_AGE_SECONDS)
      .sign(new TextEncoder().encode(SECRET));

    await expect(
      verifyAdminSessionToken(token, SECRET, ISSUED_AT),
    ).resolves.toBe(false);
  });

  it("rejects a token without an expiry", async () => {
    const issuedAt = Math.floor(ISSUED_AT.getTime() / 1_000);
    const token = await new SignJWT({ role: "admin" })
      .setProtectedHeader({ alg: "HS256" })
      .setIssuedAt(issuedAt)
      .sign(new TextEncoder().encode(SECRET));

    await expect(
      verifyAdminSessionToken(token, SECRET, ISSUED_AT),
    ).resolves.toBe(false);
  });

  it("requires a signing secret with at least 32 bytes", async () => {
    await expect(createAdminSessionToken("too-short", ISSUED_AT)).rejects.toThrow(
      "SESSION_SECRET must contain at least 32 bytes.",
    );
  });
});
