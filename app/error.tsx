"use client";

import { BrandMark } from "@/components/brand-mark";
import { useMessages } from "@/components/locale-provider";

export default function ErrorPage({ reset }: { reset: () => void }) {
  const messages = useMessages();

  return (
    <main className="center-page">
      <div className="message-card">
        <BrandMark className="message-mark" />
        <p className="eyebrow">{messages.errorEyebrow}</p>
        <h1>{messages.errorTitle}</h1>
        <p>{messages.errorBody}</p>
        <button className="button button-primary" type="button" onClick={reset}>
          {messages.tryAgain}
        </button>
      </div>
    </main>
  );
}
