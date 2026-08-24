import type { GiftStoreError } from "@/lib/types";

export type Locale = "en" | "de";

export const LOCALE_COOKIE_NAME = "wishy-locale";

const english = {
  htmlLang: "en",
  dateLocale: "en-GB",
  brand: "Little Wishes",
  shortBrand: "Wishes",
  metaDescription: "A small list of lovely gifts for our little one.",
  adminMetadataTitle: "Manage wishes",
  loginMetadataTitle: "Parents’ corner",
  languageSwitchLabel: "Deutsch",
  languageSwitchAria: "Switch language to German",
  languageSwitchPending: "Switching…",

  homeEyebrow: "For our little one",
  homeTitle: "A few lovely wishes.",
  homeCopy:
    "Choose something you would love to give. Claiming it helps everyone avoid buying the same gift.",
  wishListEyebrow: "The wish list",
  wishListTitle: "Pick a little something",
  wishListCopy: "Every thoughtful gift means a lot to us.",
  homeWishCount: (count: number) => `${count} ${count === 1 ? "wish" : "wishes"}`,
  homeEmptyTitle: "The first wishes are coming soon.",
  homeEmptyBody:
    "The parents are preparing the list. Please look again a little later.",
  homeFooter: "Made with a whole lot of love ♡",
  parentsCorner: "Parents’ corner",
  photoAriaLabel: "Our little one",
  photoPlaceholder: "A little photo goes here",

  fullyClaimed: "Fully claimed ♡",
  giftFallbackDescription: "A lovely little wish.",
  allWrappedUp: "All wrapped up",
  giftAvailable: (remaining: number, wanted: number) =>
    `${remaining} of ${wanted} still available`,
  giftClaimed: (claimed: number, wanted: number) =>
    `${claimed}/${wanted} claimed`,
  giftProgressLabel: (claimed: number, wanted: number) =>
    `${claimed} of ${wanted} claimed`,
  viewGift: "View gift ↗",
  claimGift: "Claim this gift",

  claimSuccessTitle: "Gift claimed",
  claimSuccessThanks: (quantity: number, itemName: string) =>
    `Thank you! You claimed ${quantity} × ${itemName}.`,
  quantity: "Quantity",
  yourName: "Your name",
  optional: "Optional",
  website: "Website",
  savingClaim: "Saving claim…",
  confirmClaim: "Confirm claim",
  cancel: "Cancel",

  loadingEyebrow: "One tiny moment",
  loadingTitle: "Gathering the wishes…",
  errorEyebrow: "A small hiccup",
  errorTitle: "We could not open the wish list.",
  errorBody: "Please try again. If this continues, tell the parents.",
  tryAgain: "Try again",
  notFoundEyebrow: "Nothing here",
  notFoundTitle: "This page could not be found.",
  notFoundBody: "The wish list is still here.",
  backToWishList: "← Back to the wish list",

  viewList: "View list",
  logOut: "Log out",
  leaving: "Leaving…",
  adminEyebrow: "Parents’ corner",
  adminHeading: "Manage the wishes",
  adminCopy: "Add gifts, update quantities, and fix claims.",
  registryTotals: "Registry totals",
  gifts: "Gifts",
  wanted: "Wanted",
  claimed: "Claimed",
  remaining: "Remaining",
  addGiftHeading: "Add a gift",
  addGiftCopy: "Only the name and quantity are required.",
  currentGiftsHeading: "Current gifts",
  currentGiftsCopy: "Claimant names stay inside this private page.",
  editGift: "Edit gift",
  claims: "Claims",
  anonymousGuest: "Anonymous guest",
  noClaims: "No claims yet.",
  noGiftsHeading: "No gifts yet",
  noGiftsCopy: "Add the first wish with the form.",

  giftName: "Gift name *",
  giftNamePlaceholder: "For example, muslin cloths",
  description: "Description",
  descriptionPlaceholder: "A short note, size, color, or pack quantity",
  productUrl: "Product URL",
  imageUrlOverride: "Image URL override",
  imageUrlHint:
    "The app searches the product page when this field is empty. Paste a direct image address to override the result.",
  imagePreview: "Image preview",
  quantityWanted: "Quantity wanted *",
  imageFound: "Image found.",
  findingImage: "Finding an image…",
  imageLookupFallback:
    "The image lookup failed. You can paste an image URL instead.",
  imagePreviewAlt: "Gift image preview",
  imageUnavailable: "Image unavailable",
  imagePreviewEmpty: "Your image will appear here",
  loadingPreview: "Loading preview…",
  saving: "Saving…",
  saveChanges: "Save changes",
  addGift: "Add gift",

  delete: "Delete",
  deleting: "Deleting…",
  deleteItemConfirm: (itemName: string) =>
    `Delete “${itemName}”? This will also remove its claim history.`,
  remove: "Remove",
  removing: "Removing…",
  removeClaimConfirm:
    "Remove this claim? The quantity will become available again.",

  returnToWishList: "Return to the wish list",
  parentsOnly: "Parents only",
  loginCopy: "Use the shared password to manage gifts and claims.",
  adminPassword: "Admin password",
  company: "Company",
  opening: "Opening…",
  openParentsCorner: "Open parents’ corner",

  claimSaveRefresh:
    "We could not save this claim. Please refresh and try again.",
  claimDetailsInvalid: "Please check the claim details.",
  claimActionSuccess: "Your gift is claimed. Thank you!",
  claimSaveGeneric: "We could not save this claim. Please try again.",
  claimSaveMoment:
    "We could not save this claim. Please try again in a moment.",
  claimQuantityInvalid: "Enter a valid whole quantity.",
  claimNameInvalid: "Your name is too long.",
  itemAdded: (itemName: string) => `Added “${itemName}”.`,
  itemSaved: (itemName: string) => `Saved “${itemName}”.`,
  itemDeleted: (itemName: string) => `Deleted “${itemName}”.`,
  claimRemoved: "The claim was removed.",
  adminSessionExpired: "Your admin session expired. Sign in again and retry.",
  imageNotFound: "No image was found. You can paste an image URL instead.",
  invalidProductUrl: "Enter a valid product URL first.",
  imageLookupFailed:
    "The image lookup failed. You can paste an image URL instead.",
  saveChangeFailed: "We could not save this change. Please try again.",
  formInvalid: "Please check the form values.",
  passwordIncorrect: "The password is not correct.",
  loginNotConfigured: "Admin login is not configured yet.",
  signInFailed: "We could not sign you in. Please try again.",

  storeInvalidState: "The saved gift list is invalid.",
  storeItemNotFound: "This gift no longer exists. Refresh the page and try again.",
  storeClaimNotFound:
    "This claim no longer exists. Refresh the page and try again.",
  storeClaimConflict: "This claim request is already in use for another gift.",
  storeClaimUnavailable: "The requested quantity is no longer available.",
  storeWantedBelowClaimed:
    "The wanted quantity cannot be lower than the claimed quantity.",
  storeWriteConflict: "Someone else changed the gift list. Try again.",
  storeReadFailed: "The gift list could not be loaded. Try again in a moment.",
  storeWriteFailed: "The gift list could not be saved. Try again in a moment.",
} as const;

type MessageShape = {
  [Key in keyof typeof english]: (typeof english)[Key] extends (
    ...args: infer Arguments
  ) => string
    ? (...args: Arguments) => string
    : string;
};

const german: MessageShape = {
  htmlLang: "de",
  dateLocale: "de-DE",
  brand: "Kleine Wünsche",
  shortBrand: "Wünsche",
  metaDescription: "Eine kleine Liste mit Herzenswünschen für unsere Kleine.",
  adminMetadataTitle: "Wünsche verwalten",
  loginMetadataTitle: "Elternbereich",
  languageSwitchLabel: "English",
  languageSwitchAria: "Sprache auf Englisch umstellen",
  languageSwitchPending: "Sprache wird gewechselt…",

  homeEyebrow: "Für unsere Kleine",
  homeTitle: "Ein paar Herzens\u00adwünsche.",
  homeCopy:
    "Such dir etwas aus, das du gerne schenken möchtest. Wenn du es reservierst, wird nichts doppelt gekauft.",
  wishListEyebrow: "Die Wunschliste",
  wishListTitle: "Such eine Kleinigkeit aus",
  wishListCopy: "Jedes liebevolle Geschenk bedeutet uns viel.",
  homeWishCount: (count) => `${count} ${count === 1 ? "Wunsch" : "Wünsche"}`,
  homeEmptyTitle: "Die ersten Wünsche kommen bald.",
  homeEmptyBody:
    "Die Eltern bereiten die Liste vor. Schau bitte etwas später noch einmal vorbei.",
  homeFooter: "Mit ganz viel Liebe gemacht ♡",
  parentsCorner: "Elternbereich",
  photoAriaLabel: "Unsere Kleine",
  photoPlaceholder: "Hier ist Platz für ein kleines Foto",

  fullyClaimed: "Vollständig reserviert ♡",
  giftFallbackDescription: "Ein kleiner Herzenswunsch.",
  allWrappedUp: "Schon vollständig reserviert",
  giftAvailable: (remaining, wanted) =>
    `${remaining} von ${wanted} noch verfügbar`,
  giftClaimed: (claimed, wanted) => `${claimed}/${wanted} reserviert`,
  giftProgressLabel: (claimed, wanted) =>
    `${claimed} von ${wanted} reserviert`,
  viewGift: "Geschenk ansehen ↗",
  claimGift: "Geschenk reservieren",

  claimSuccessTitle: "Geschenk reserviert",
  claimSuccessThanks: (quantity, itemName) =>
    `Danke! Du hast ${quantity} × ${itemName} reserviert.`,
  quantity: "Anzahl",
  yourName: "Dein Name",
  optional: "Optional",
  website: "Website",
  savingClaim: "Reservierung wird gespeichert…",
  confirmClaim: "Reservierung bestätigen",
  cancel: "Abbrechen",

  loadingEyebrow: "Einen kleinen Moment",
  loadingTitle: "Die Wünsche werden geladen…",
  errorEyebrow: "Ein kleines Problem",
  errorTitle: "Die Wunschliste konnte nicht geöffnet werden.",
  errorBody:
    "Versuche es bitte erneut. Wenn das Problem bleibt, sag den Eltern Bescheid.",
  tryAgain: "Erneut versuchen",
  notFoundEyebrow: "Hier ist nichts",
  notFoundTitle: "Diese Seite wurde nicht gefunden.",
  notFoundBody: "Die Wunschliste ist weiterhin da.",
  backToWishList: "← Zurück zur Wunschliste",

  viewList: "Liste ansehen",
  logOut: "Abmelden",
  leaving: "Wird abgemeldet…",
  adminEyebrow: "Elternbereich",
  adminHeading: "Wünsche verwalten",
  adminCopy:
    "Geschenke hinzufügen, Mengen ändern und Reservierungen korrigieren.",
  registryTotals: "Übersicht der Wunschliste",
  gifts: "Geschenke",
  wanted: "Gewünscht",
  claimed: "Reserviert",
  remaining: "Verfügbar",
  addGiftHeading: "Geschenk hinzufügen",
  addGiftCopy: "Nur Name und Anzahl sind erforderlich.",
  currentGiftsHeading: "Aktuelle Geschenke",
  currentGiftsCopy: "Die Namen bleiben in diesem geschützten Bereich.",
  editGift: "Geschenk bearbeiten",
  claims: "Reservierungen",
  anonymousGuest: "Anonymer Gast",
  noClaims: "Noch keine Reservierungen.",
  noGiftsHeading: "Noch keine Geschenke",
  noGiftsCopy: "Füge mit dem Formular den ersten Wunsch hinzu.",

  giftName: "Geschenkname *",
  giftNamePlaceholder: "Zum Beispiel Mulltücher",
  description: "Beschreibung",
  descriptionPlaceholder:
    "Eine kurze Notiz, Größe, Farbe oder Packungsmenge",
  productUrl: "Produkt-URL",
  imageUrlOverride: "Alternative Bild-URL",
  imageUrlHint:
    "Wenn dieses Feld leer ist, sucht die App auf der Produktseite nach einem Bild. Füge eine direkte Bildadresse ein, um das gefundene Bild zu ersetzen.",
  imagePreview: "Bildvorschau",
  quantityWanted: "Gewünschte Anzahl *",
  imageFound: "Bild gefunden.",
  findingImage: "Bild wird gesucht…",
  imageLookupFallback:
    "Die Bildsuche ist fehlgeschlagen. Füge stattdessen eine Bild-URL ein.",
  imagePreviewAlt: "Vorschau des Geschenkbilds",
  imageUnavailable: "Bild nicht verfügbar",
  imagePreviewEmpty: "Dein Bild wird hier angezeigt",
  loadingPreview: "Vorschau wird geladen…",
  saving: "Wird gespeichert…",
  saveChanges: "Änderungen speichern",
  addGift: "Geschenk hinzufügen",

  delete: "Löschen",
  deleting: "Wird gelöscht…",
  deleteItemConfirm: (itemName) =>
    `„${itemName}“ löschen? Dadurch wird auch die Reservierungshistorie gelöscht.`,
  remove: "Entfernen",
  removing: "Wird entfernt…",
  removeClaimConfirm:
    "Diese Reservierung entfernen? Die Anzahl wird wieder verfügbar.",

  returnToWishList: "Zur Wunschliste zurückkehren",
  parentsOnly: "Nur für Eltern",
  loginCopy:
    "Mit dem gemeinsamen Passwort kannst du Geschenke und Reservierungen verwalten.",
  adminPassword: "Adminpasswort",
  company: "Unternehmen",
  opening: "Wird geöffnet…",
  openParentsCorner: "Elternbereich öffnen",

  claimSaveRefresh:
    "Die Reservierung konnte nicht gespeichert werden. Lade die Seite neu und versuche es erneut.",
  claimDetailsInvalid: "Prüfe bitte die Angaben zur Reservierung.",
  claimActionSuccess: "Dein Geschenk ist reserviert. Danke!",
  claimSaveGeneric:
    "Die Reservierung konnte nicht gespeichert werden. Versuche es erneut.",
  claimSaveMoment:
    "Die Reservierung konnte nicht gespeichert werden. Versuche es gleich noch einmal.",
  claimQuantityInvalid: "Gib eine gültige ganze Anzahl ein.",
  claimNameInvalid: "Dein Name ist zu lang.",
  itemAdded: (itemName) => `„${itemName}“ wurde hinzugefügt.`,
  itemSaved: (itemName) => `„${itemName}“ wurde gespeichert.`,
  itemDeleted: (itemName) => `„${itemName}“ wurde gelöscht.`,
  claimRemoved: "Die Reservierung wurde entfernt.",
  adminSessionExpired:
    "Deine Sitzung ist abgelaufen. Melde dich erneut an und versuche es noch einmal.",
  imageNotFound:
    "Es wurde kein Bild gefunden. Du kannst stattdessen eine Bild-URL einfügen.",
  invalidProductUrl: "Gib zuerst eine gültige Produkt-URL ein.",
  imageLookupFailed:
    "Die Bildsuche ist fehlgeschlagen. Du kannst stattdessen eine Bild-URL einfügen.",
  saveChangeFailed:
    "Die Änderung konnte nicht gespeichert werden. Versuche es erneut.",
  formInvalid: "Prüfe bitte die Angaben im Formular.",
  passwordIncorrect: "Das Passwort ist nicht korrekt.",
  loginNotConfigured: "Die Admin-Anmeldung ist noch nicht eingerichtet.",
  signInFailed: "Die Anmeldung ist fehlgeschlagen. Versuche es erneut.",

  storeInvalidState: "Die gespeicherte Wunschliste ist ungültig.",
  storeItemNotFound:
    "Dieses Geschenk gibt es nicht mehr. Lade die Seite neu und versuche es erneut.",
  storeClaimNotFound:
    "Diese Reservierung gibt es nicht mehr. Lade die Seite neu und versuche es erneut.",
  storeClaimConflict:
    "Diese Reservierungsanfrage wird bereits für ein anderes Geschenk verwendet.",
  storeClaimUnavailable: "Die gewünschte Anzahl ist nicht mehr verfügbar.",
  storeWantedBelowClaimed:
    "Die gewünschte Anzahl darf nicht kleiner als die reservierte Anzahl sein.",
  storeWriteConflict:
    "Die Wunschliste wurde gleichzeitig geändert. Versuche es erneut.",
  storeReadFailed:
    "Die Wunschliste konnte nicht geladen werden. Versuche es gleich noch einmal.",
  storeWriteFailed:
    "Die Wunschliste konnte nicht gespeichert werden. Versuche es gleich noch einmal.",
};

export type Messages = MessageShape;

export function isLocale(value: unknown): value is Locale {
  return value === "en" || value === "de";
}

export function getMessages(locale: Locale): Messages {
  return locale === "de" ? german : english;
}

export function detectLocale(headers: Pick<Headers, "get" | "has">): Locale {
  if (headers.has("x-vercel-ip-country")) {
    const country = headers
      .get("x-vercel-ip-country")
      ?.trim()
      .toUpperCase();
    return country === "DE" ? "de" : "en";
  }

  const acceptedLanguages = (headers.get("accept-language") ?? "")
    .split(",")
    .map((entry, index) => {
      const [language, ...parameters] = entry.trim().split(";");
      const qualityParameter = parameters
        .map((parameter) => parameter.trim())
        .find((parameter) => parameter.toLowerCase().startsWith("q="));
      const qualityValue = qualityParameter?.match(
        /^q=(0(?:\.\d+)?|1(?:\.0+)?)$/i,
      )?.[1];
      return {
        index,
        language: language.toLowerCase(),
        quality:
          qualityParameter === undefined
            ? 1
            : qualityValue === undefined
              ? 0
              : Number(qualityValue),
      };
    })
    .filter(({ language, quality }) => language && quality > 0)
    .sort(
      (first, second) =>
        second.quality - first.quality || first.index - second.index,
    );

  for (const { language } of acceptedLanguages) {
    if (language === "de" || language.startsWith("de-")) {
      return "de";
    }
    if (language === "en" || language.startsWith("en-")) {
      return "en";
    }
  }

  return "en";
}

export function getGiftStoreErrorMessage(
  locale: Locale,
  error: GiftStoreError,
): string {
  if (locale === "en") {
    return error.message;
  }

  const messages = getMessages(locale);
  switch (error.code) {
    case "INVALID_INPUT":
      return messages.formInvalid;
    case "INVALID_STATE":
      return messages.storeInvalidState;
    case "ITEM_NOT_FOUND":
      return messages.storeItemNotFound;
    case "CLAIM_NOT_FOUND":
      return messages.storeClaimNotFound;
    case "CLAIM_ID_CONFLICT":
      return messages.storeClaimConflict;
    case "CLAIM_EXCEEDS_REMAINING":
      return messages.storeClaimUnavailable;
    case "WANTED_BELOW_CLAIMED":
      return messages.storeWantedBelowClaimed;
    case "WRITE_CONFLICT":
      return messages.storeWriteConflict;
    case "PERSISTENCE_READ_FAILED":
      return messages.storeReadFailed;
    case "PERSISTENCE_WRITE_FAILED":
      return messages.storeWriteFailed;
  }
}
