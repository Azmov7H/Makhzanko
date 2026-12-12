/**
 * One date convention for the shop: Latin digits with Arabic month names in
 * Arabic, so a date reads the same on every screen and on the printed invoice.
 */
export function formatDate(value: string | number | Date, locale: string) {
  const date = new Date(value);
  const tag = locale === "ar" ? "ar-EG-u-nu-latn" : "en-GB";
  return new Intl.DateTimeFormat(tag, { day: "numeric", month: "long", year: "numeric" }).format(date);
}

export function formatDateTime(value: string | number | Date, locale: string) {
  const date = new Date(value);
  const tag = locale === "ar" ? "ar-EG-u-nu-latn" : "en-GB";
  return new Intl.DateTimeFormat(tag, {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}
