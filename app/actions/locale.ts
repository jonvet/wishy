"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { isLocale, LOCALE_COOKIE_NAME } from "@/lib/i18n";

const ONE_YEAR_IN_SECONDS = 31_536_000;

export async function setLocaleAction(formData: FormData) {
  const locale = formData.get("locale");

  if (isLocale(locale)) {
    (await cookies()).set(LOCALE_COOKIE_NAME, locale, {
      httpOnly: true,
      maxAge: ONE_YEAR_IN_SECONDS,
      path: "/",
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
    });
  }

  redirect("/");
}
