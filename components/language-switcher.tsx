import { setLocaleAction } from "@/app/actions/locale";
import { SubmitButton } from "@/components/submit-button";
import { getMessages, type Locale } from "@/lib/i18n";

type LanguageSwitcherProps = {
  locale: Locale;
};

export function LanguageSwitcher({ locale }: LanguageSwitcherProps) {
  const messages = getMessages(locale);
  const nextLocale = locale === "de" ? "en" : "de";

  return (
    <form action={setLocaleAction} className="language-switcher">
      <input name="locale" type="hidden" value={nextLocale} />
      <SubmitButton
        aria-label={messages.languageSwitchAria}
        className="language-switch-button"
        pendingLabel={messages.languageSwitchPending}
      >
        <span aria-hidden="true" className="language-switch-icon">
          🌐
        </span>
        <span lang={nextLocale}>{messages.languageSwitchLabel}</span>
      </SubmitButton>
    </form>
  );
}
