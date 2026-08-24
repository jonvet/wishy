"use client";

import { BrandMark } from "@/components/brand-mark";
import { useMessages } from "@/components/locale-provider";

export default function Loading() {
  const messages = useMessages();

  return (
    <main className="center-page" aria-live="polite" aria-busy="true">
      <div className="loading-card">
        <BrandMark className="loading-mark" />
        <p className="eyebrow">{messages.loadingEyebrow}</p>
        <h1>{messages.loadingTitle}</h1>
      </div>
    </main>
  );
}
