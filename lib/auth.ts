import "server-only";

import { createHash, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

import {
  ADMIN_SESSION_MAX_AGE_SECONDS,
  createAdminSessionToken,
  verifyAdminSessionToken,
} from "@/lib/auth-token";

export const ADMIN_SESSION_COOKIE_NAME =
  process.env.NODE_ENV === "production"
    ? "__Host-wishy-admin"
    : "wishy-admin";

export class AdminAuthenticationError extends Error {
  constructor() {
    super("Administrator authentication is required.");
    this.name = "AdminAuthenticationError";
  }
}

function getRequiredEnvironmentVariable(name: string): string {
  const value = process.env[name];

  if (typeof value !== "string" || value.length === 0) {
    throw new Error(`${name} is not configured.`);
  }

  return value;
}

function digest(value: string): Buffer {
  return createHash("sha256").update(value, "utf8").digest();
}

function getSessionCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
  };
}

export function verifyAdminPassword(candidate: string): boolean {
  const expected = getRequiredEnvironmentVariable("ADMIN_PASSWORD");

  return timingSafeEqual(digest(candidate), digest(expected));
}

export async function createAdminSession(): Promise<void> {
  const token = await createAdminSessionToken(
    getRequiredEnvironmentVariable("SESSION_SECRET"),
  );
  const cookieStore = await cookies();

  cookieStore.set(ADMIN_SESSION_COOKIE_NAME, token, {
    ...getSessionCookieOptions(),
    maxAge: ADMIN_SESSION_MAX_AGE_SECONDS,
  });
}

export async function deleteAdminSession(): Promise<void> {
  const cookieStore = await cookies();

  cookieStore.set(ADMIN_SESSION_COOKIE_NAME, "", {
    ...getSessionCookieOptions(),
    expires: new Date(0),
    maxAge: 0,
  });
}

export async function hasAdminSession(): Promise<boolean> {
  const token = (await cookies()).get(ADMIN_SESSION_COOKIE_NAME)?.value;

  if (!token) {
    return false;
  }

  const secret = getRequiredEnvironmentVariable("SESSION_SECRET");
  return verifyAdminSessionToken(token, secret);
}

export async function requireAdmin(): Promise<void> {
  if (!(await hasAdminSession())) {
    throw new AdminAuthenticationError();
  }
}
