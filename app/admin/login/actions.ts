"use server";

import { redirect } from "next/navigation";

import type { FormActionState } from "@/lib/action-state";
import { createAdminSession, verifyAdminPassword } from "@/lib/auth";
import { getMessages } from "@/lib/i18n";
import { getRequestLocale } from "@/lib/request-locale";

export async function loginAction(
  _previousState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const messages = getMessages(await getRequestLocale());
  const honeypot = formData.get("company");
  if (typeof honeypot === "string" && honeypot.length > 0) {
    return { status: "error", message: messages.passwordIncorrect };
  }

  const value = formData.get("password");
  if (typeof value !== "string" || value.length === 0 || value.length > 1_024) {
    return { status: "error", message: messages.passwordIncorrect };
  }

  let passwordMatches = false;
  try {
    passwordMatches = verifyAdminPassword(value);
  } catch (error) {
    console.error(
      "Admin authentication is not configured:",
      error instanceof Error ? error.message : "Unknown configuration error",
    );
    return {
      status: "error",
      message: messages.loginNotConfigured,
    };
  }

  if (!passwordMatches) {
    return { status: "error", message: messages.passwordIncorrect };
  }

  try {
    await createAdminSession();
  } catch (error) {
    console.error(
      "Could not create the admin session:",
      error instanceof Error ? error.message : "Unknown session error",
    );
    return {
      status: "error",
      message: messages.signInFailed,
    };
  }

  redirect("/admin");
}
