import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { BrandMark } from "@/components/brand-mark";
import { LoginForm } from "@/components/login-form";
import { hasAdminSession } from "@/lib/auth";
import { getMessages } from "@/lib/i18n";
import { getRequestLocale } from "@/lib/request-locale";

export async function generateMetadata(): Promise<Metadata> {
  const messages = getMessages(await getRequestLocale());
  return { title: messages.loginMetadataTitle };
}

export default async function AdminLoginPage() {
  if (await hasAdminSession()) {
    redirect("/admin");
  }

  const messages = getMessages(await getRequestLocale());

  return (
    <main className="center-page admin-login-page">
      <section className="login-card">
        <Link aria-label={messages.returnToWishList} className="brand-link" href="/">
          <BrandMark className="login-mark" />
        </Link>
        <p className="eyebrow">{messages.parentsOnly}</p>
        <h1>{messages.parentsCorner}</h1>
        <p className="muted-copy">{messages.loginCopy}</p>
        <LoginForm />
        <Link className="text-link back-link" href="/">
          {messages.backToWishList}
        </Link>
      </section>
    </main>
  );
}
