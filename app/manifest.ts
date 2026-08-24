import type { MetadataRoute } from "next";

import { getMessages } from "@/lib/i18n";
import { getRequestLocale } from "@/lib/request-locale";

export const dynamic = "force-dynamic";

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const messages = getMessages(await getRequestLocale());

  return {
    name: messages.brand,
    short_name: messages.shortBrand,
    description: messages.metaDescription,
    lang: messages.htmlLang,
    start_url: "/",
    display: "standalone",
    background_color: "#fffaf4",
    theme_color: "#fff8f2",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
