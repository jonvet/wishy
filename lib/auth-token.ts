import { jwtVerify, SignJWT } from "jose";

export const ADMIN_SESSION_MAX_AGE_SECONDS = 30 * 24 * 60 * 60;

const ADMIN_ROLE = "admin";
const MINIMUM_SECRET_BYTES = 32;

function getSigningKey(secret: string): Uint8Array {
  const key = new TextEncoder().encode(secret);

  if (key.byteLength < MINIMUM_SECRET_BYTES) {
    throw new Error(
      `SESSION_SECRET must contain at least ${MINIMUM_SECRET_BYTES} bytes.`,
    );
  }

  return key;
}

export async function createAdminSessionToken(
  secret: string,
  now = new Date(),
): Promise<string> {
  const issuedAt = Math.floor(now.getTime() / 1000);

  return new SignJWT({ role: ADMIN_ROLE })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setIssuedAt(issuedAt)
    .setExpirationTime(issuedAt + ADMIN_SESSION_MAX_AGE_SECONDS)
    .sign(getSigningKey(secret));
}

export async function verifyAdminSessionToken(
  token: string,
  secret: string,
  now = new Date(),
): Promise<boolean> {
  const key = getSigningKey(secret);

  try {
    const { payload } = await jwtVerify(token, key, {
      algorithms: ["HS256"],
      currentDate: now,
      requiredClaims: ["iat", "exp", "role"],
    });

    return payload.role === ADMIN_ROLE;
  } catch {
    return false;
  }
}
