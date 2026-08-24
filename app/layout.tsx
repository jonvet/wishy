import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

import { LocaleProvider } from "@/components/locale-provider";
import { getMessages } from "@/lib/i18n";
import { getRequestLocale } from "@/lib/request-locale";

import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const messages = getMessages(await getRequestLocale());
  return {
    title: {
      default: messages.brand,
      template: `%s · ${messages.brand}`,
    },
    description: messages.metaDescription,
    robots: {
      index: false,
      follow: false,
      nocache: true,
    },
  };
}

export const viewport: Viewport = {
  colorScheme: "light",
  themeColor: "#fff8f2",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const locale = await getRequestLocale();
  const messages = getMessages(locale);

  return (
    <html lang={messages.htmlLang}>
      <body>
        <LocaleProvider locale={locale}>{children}</LocaleProvider>
      </body>
    </html>
  );
}
