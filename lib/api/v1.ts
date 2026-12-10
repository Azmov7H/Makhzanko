import { getAuthToken } from "@/lib/auth/AuthContext";

/**
 * Calls the Rust API through the Next rewrite at /api/v1.
 *
 * The token comes from the same place the rest of the dashboard keeps it, so a
 * signed-in user needs no extra setup; a client without a token still works for
 * the endpoints that do not need one.
 */
export class ApiError extends Error {
  status: number;
  /** What the API actually said, in whatever language it said it. Never shown as-is. */
  detail: string;

  constructor(status: number, message: string, detail = "") {
    super(message);
    this.status = status;
    this.detail = detail;
    this.name = "ApiError";
  }
}

/**
 * A shopkeeper reads this screen in Arabic. The API answers in English, so its
 * words never reach the page: an Arabic message is passed through, anything else
 * becomes one of these short lines and the original is kept in `detail` for the
 * console.
 */
const SESSION_EXPIRED = "انتهت جلستك. الرجاء تسجيل الدخول من جديد.";
const NO_PERMISSION = "ليس لديك صلاحية لهذا الإجراء.";
const NOT_FOUND = "العنصر المطلوب غير موجود.";
const CONFLICT = "تعذّر إتمام العملية بسبب تعارض في البيانات.";
const GENERIC = "تعذّر إكمال الطلب. حاول مرة أخرى بعد قليل.";

function hasArabic(value: string) {
  return /[\u0600-\u06FF]/.test(value);
}

function messageFor(status: number, detail: string) {
  if (detail && hasArabic(detail)) return detail;
  switch (status) {
    case 401:
      return SESSION_EXPIRED;
    case 403:
      return NO_PERMISSION;
    case 404:
      return NOT_FOUND;
    case 409:
      return CONFLICT;
    default:
      return GENERIC;
  }
}

function currentLocale() {
  if (typeof window === "undefined") return "ar";
  const first = window.location.pathname.split("/")[1];
  return first === "en" ? "en" : "ar";
}

/** A signed-out or expired session belongs on the login page, not on a broken dashboard. */
function sendToLogin() {
  if (typeof window === "undefined") return;
  const locale = currentLocale();
  const next = window.location.pathname + window.location.search;
  window.location.replace(`/${locale}/login?next=${encodeURIComponent(next)}`);
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getAuthToken();
  const response = await fetch(`/api/v1${path}`, {
    ...init,
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init.headers ?? {}),
    },
  });

  const text = await response.text();
  const body = text ? JSON.parse(text) : null;

  if (!response.ok) {
    const detail =
      (body && typeof body.message === "string" && body.message) || "";
    if (response.status === 401) sendToLogin();
    throw new ApiError(response.status, messageFor(response.status, detail), detail);
  }

  return body as T;
}
