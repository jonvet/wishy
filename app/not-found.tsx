import Link from "next/link";

import { BrandMark } from "@/components/brand-mark";
import { getMessages } from "@/lib/i18n";
import { getRequestLocale } from "@/lib/request-locale";

export default async function NotFound() {
  const messages = getMessages(await getRequestLocale());

  return (
    <main className="center-page">
      <div className="message-card">
        <BrandMark className="message-mark" />
        <p className="eyebrow">{messages.notFoundEyebrow}</p>
        <h1>{messages.notFoundTitle}</h1>
        <p>{messages.notFoundBody}</p>
        <Link className="button button-primary" href="/">
          {messages.backToWishList}
        </Link>
      </div>
    </main>
  );
}
