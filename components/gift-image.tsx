"use client";

import { useState } from "react";

export function GiftImage({ imageUrl }: { imageUrl?: string }) {
  const [showImage, setShowImage] = useState(Boolean(imageUrl));

  if (!imageUrl || !showImage) {
    return (
      <div aria-hidden="true" className="gift-placeholder">
        🎁
      </div>
    );
  }

  return (
    // Product images can use different hosts, so the browser loads them directly.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      alt=""
      loading="lazy"
      referrerPolicy="no-referrer"
      src={imageUrl}
      onError={() => setShowImage(false)}
    />
  );
}
