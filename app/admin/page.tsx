import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import {
  DeleteItemButton,
  LogoutButton,
  RemoveClaimButton,
} from "@/components/admin-action-controls";
import { AdminItemForm } from "@/components/admin-item-form";
import { BrandMark } from "@/components/brand-mark";
import { AdminAuthenticationError, requireAdmin } from "@/lib/auth";
import { getGiftState } from "@/lib/gift-store";
import {
  getClaimedQuantity,
  getRemainingQuantity,
} from "@/lib/gift-store-core";
import { getMessages } from "@/lib/i18n";
import { getRequestLocale } from "@/lib/request-locale";

export async function generateMetadata(): Promise<Metadata> {
  const messages = getMessages(await getRequestLocale());
  return { title: messages.adminMetadataTitle };
}

export default async function AdminPage() {
  try {
    await requireAdmin();
  } catch (error) {
    if (error instanceof AdminAuthenticationError) {
      redirect("/admin/login");
    }
    throw error;
  }

  const locale = await getRequestLocale();
  const messages = getMessages(locale);
  const dateFormatter = new Intl.DateTimeFormat(messages.dateLocale, {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
  const state = await getGiftState();
  const totalWanted = state.items.reduce((sum, item) => sum + item.wanted, 0);
  const totalClaimed = state.items.reduce(
    (sum, item) => sum + getClaimedQuantity(item),
    0,
  );

  return (
    <main className="admin-shell">
      <header className="admin-header">
        <Link className="admin-brand" href="/admin">
          <BrandMark />
          <span>{messages.brand}</span>
        </Link>
        <div className="admin-header-actions">
          <Link className="button button-secondary button-small" href="/">
            {messages.viewList}
          </Link>
          <LogoutButton />
        </div>
      </header>

      <section className="admin-hero">
        <div>
          <p className="eyebrow">{messages.adminEyebrow}</p>
          <h1>{messages.adminHeading}</h1>
          <p>{messages.adminCopy}</p>
        </div>
        <div aria-label={messages.registryTotals} className="summary-row">
          <div className="summary-chip">
            <strong>{state.items.length}</strong>
            <span>{messages.gifts}</span>
          </div>
          <div className="summary-chip">
            <strong>{totalWanted}</strong>
            <span>{messages.wanted}</span>
          </div>
          <div className="summary-chip">
            <strong>{totalClaimed}</strong>
            <span>{messages.claimed}</span>
          </div>
        </div>
      </section>

      <div className="admin-grid">
        <section className="admin-panel admin-panel-sticky" aria-labelledby="add-gift-heading">
          <div className="panel-heading">
            <h2 id="add-gift-heading">{messages.addGiftHeading}</h2>
            <p>{messages.addGiftCopy}</p>
          </div>
          <AdminItemForm />
        </section>

        <section className="admin-panel" aria-labelledby="current-gifts-heading">
          <div className="panel-heading">
            <h2 id="current-gifts-heading">{messages.currentGiftsHeading}</h2>
            <p>{messages.currentGiftsCopy}</p>
          </div>

          {state.items.length > 0 ? (
            <div className="admin-list">
              {[...state.items].reverse().map((item) => {
                const claimed = getClaimedQuantity(item);
                const remaining = getRemainingQuantity(item);

                return (
                  <article className="admin-gift-card" key={item.id}>
                    <div className="admin-gift-summary">
                      <div className="admin-gift-title">
                        <h3>{item.name}</h3>
                        <div className="admin-counts">
                          <span className="admin-count">
                            {messages.wanted}: {item.wanted}
                          </span>
                          <span className="admin-count">
                            {messages.claimed}: {claimed}
                          </span>
                          <span className="admin-count">
                            {messages.remaining}: {remaining}
                          </span>
                        </div>
                      </div>
                      <div className="admin-card-actions">
                        <DeleteItemButton itemId={item.id} itemName={item.name} />
                      </div>
                    </div>

                    <details className="admin-details">
                      <summary>{messages.editGift}</summary>
                      <div className="admin-details-body">
                        <AdminItemForm item={item} minimumWanted={Math.max(1, claimed)} />
                      </div>
                    </details>

                    <div className="claims-section">
                      <div className="claims-heading">
                        <h4>{messages.claims}</h4>
                        <span className="count-pill">{item.claims.length}</span>
                      </div>
                      {item.claims.length > 0 ? (
                        <ul className="claim-list">
                          {item.claims.map((claim) => (
                            <li className="claim-row" key={claim.id}>
                              <div className="claim-person">
                                <strong>{claim.name || messages.anonymousGuest}</strong>
                                <span>
                                  {messages.quantity}: {claim.quantity} ·{" "}
                                  <time dateTime={claim.createdAt}>
                                    {dateFormatter.format(new Date(claim.createdAt))}
                                  </time>
                                </span>
                              </div>
                              <RemoveClaimButton claimId={claim.id} itemId={item.id} />
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="no-claims">{messages.noClaims}</p>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="empty-state">
              <div aria-hidden="true" className="empty-icon">
                🌷
              </div>
              <h3>{messages.noGiftsHeading}</h3>
              <p>{messages.noGiftsCopy}</p>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
