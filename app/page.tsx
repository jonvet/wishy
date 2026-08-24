import Link from "next/link";

import { BrandMark } from "@/components/brand-mark";
import { GiftCard } from "@/components/gift-card";
import { LanguageSwitcher } from "@/components/language-switcher";
import { LittleOnePhoto } from "@/components/little-one-photo";
import { getPublicItems } from "@/lib/gift-store";
import { getMessages } from "@/lib/i18n";
import { getRequestLocale } from "@/lib/request-locale";

export default async function HomePage() {
  const locale = await getRequestLocale();
  const messages = getMessages(locale);
  const items = await getPublicItems();
  const sortedItems = [...items].sort(
    (first, second) => Number(first.remaining === 0) - Number(second.remaining === 0),
  );

  return (
    <main className="site-shell">
      <header className="hero">
        <LanguageSwitcher locale={locale} />
        <div className="hero-content">
          <Link className="brand-lockup" href="/">
            <BrandMark />
            <span>{messages.brand}</span>
          </Link>
          <p className="eyebrow">{messages.homeEyebrow}</p>
          <h1>{messages.homeTitle}</h1>
          <p className="hero-copy">{messages.homeCopy}</p>
        </div>
        <LittleOnePhoto locale={locale} />
      </header>

      <section aria-labelledby="wishes-heading">
        <div className="section-heading">
          <div>
            <p className="eyebrow">{messages.wishListEyebrow}</p>
            <h2 id="wishes-heading">{messages.wishListTitle}</h2>
            <p>{messages.wishListCopy}</p>
          </div>
          {items.length > 0 ? (
            <span className="count-pill">
              {messages.homeWishCount(items.length)}
            </span>
          ) : null}
        </div>

        {sortedItems.length > 0 ? (
          <div className="gift-grid">
            {sortedItems.map((item) => (
              <GiftCard
                item={item}
                key={item.id}
                locale={locale}
                requestId={crypto.randomUUID()}
              />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <div aria-hidden="true" className="empty-icon">
              ✨
            </div>
            <h2>{messages.homeEmptyTitle}</h2>
            <p>{messages.homeEmptyBody}</p>
          </div>
        )}
      </section>

      <footer className="site-footer">
        <p>{messages.homeFooter}</p>
        <Link className="admin-link" href="/admin">
          {messages.parentsCorner}
        </Link>
      </footer>
    </main>
  );
}
