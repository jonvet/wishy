import { getMessages, type Locale } from "@/lib/i18n";

export function LittleOnePhoto({ locale }: { locale: Locale }) {
  const messages = getMessages(locale);

  return (
    <figure aria-label={messages.photoAriaLabel} className="hero-photo" role="img">
      <div aria-hidden="true" className="hero-photo-placeholder">
        <span aria-hidden="true">♡</span>
        <strong>{messages.photoPlaceholder}</strong>
      </div>
      <span aria-hidden="true" className="hero-photo-image" />
    </figure>
  );
}
