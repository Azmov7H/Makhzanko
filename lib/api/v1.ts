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

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
    this.name = "ApiError";
  }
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
    const message =
      (body && typeof body.message === "string" && body.message) ||
      `Request failed (${response.status})`;
    throw new ApiError(response.status, message);
  }

  return body as T;
}
