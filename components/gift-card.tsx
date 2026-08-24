import type { CSSProperties } from "react";

import type { PublicGiftItem } from "@/lib/types";
import { getMessages, type Locale } from "@/lib/i18n";

import { ClaimForm } from "./claim-form";
import { GiftImage } from "./gift-image";

type ProgressStyle = CSSProperties & { "--progress": string };

export function GiftCard({
  item,
  locale,
  requestId,
}: {
  item: PublicGiftItem;
  locale: Locale;
  requestId: string;
}) {
  const messages = getMessages(locale);
  const fullyClaimed = item.remaining === 0;
  const percent = Math.min(100, Math.round((item.claimed / item.wanted) * 100));
  const progressStyle: ProgressStyle = { "--progress": `${percent}%` };

  return (
    <article className={`gift-card${fullyClaimed ? " gift-card-claimed" : ""}`}>
      <div className="gift-media">
        <GiftImage imageUrl={item.imageUrl} />
        {fullyClaimed ? (
          <span className="status-pill">{messages.fullyClaimed}</span>
        ) : null}
      </div>

      <div className="gift-content">
        <h3>{item.name}</h3>
        <p className="gift-description">
          {item.description || messages.giftFallbackDescription}
        </p>

        <div className="availability">
          <div className="availability-row">
            <span>
              {fullyClaimed
                ? messages.allWrappedUp
                : messages.giftAvailable(item.remaining, item.wanted)}
            </span>
            <span>{messages.giftClaimed(item.claimed, item.wanted)}</span>
          </div>
          <div
            aria-label={messages.giftProgressLabel(item.claimed, item.wanted)}
            aria-valuemax={item.wanted}
            aria-valuemin={0}
            aria-valuenow={item.claimed}
            className="progress-track"
            role="progressbar"
          >
            <div className="progress-bar" style={progressStyle} />
          </div>
        </div>

        <div className="gift-actions">
          {item.url ? (
            <a
              className="button button-secondary"
              href={item.url}
              rel="noopener noreferrer"
              target="_blank"
            >
              {messages.viewGift}
            </a>
          ) : null}

          {!fullyClaimed ? (
            <ClaimForm
              itemId={item.id}
              itemName={item.name}
              remaining={item.remaining}
              requestId={requestId}
            />
          ) : null}
        </div>
      </div>
    </article>
  );
}
