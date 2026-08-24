import "server-only";

import { cookies, headers } from "next/headers";

import {
  detectLocale,
  isLocale,
  LOCALE_COOKIE_NAME,
  type Locale,
} from "@/lib/i18n";

export async function getRequestLocale(): Promise<Locale> {
  const [cookieStore, headerStore] = await Promise.all([cookies(), headers()]);
  const savedLocale = cookieStore.get(LOCALE_COOKIE_NAME)?.value;

  return isLocale(savedLocale) ? savedLocale : detectLocale(headerStore);
}
