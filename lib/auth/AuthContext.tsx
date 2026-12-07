"use client";

import { createContext, useContext, useState, useCallback, useEffect, useMemo, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n/context";
import { getSession, signIn, signOut } from "next-auth/react";

// ─── Constants ──────────────────────────────────────────────────────────────
const TOKEN_KEY = "saas_token";
const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";
const API_BASE_URL = BASE_URL.endsWith("/api") ? BASE_URL : `${BASE_URL}/api`;

// ─── Standalone token helpers ───────────────────────────────────────────────
export function getAuthToken(): string | null {
    if (typeof window === "undefined") return null;
    return localStorage.getItem(TOKEN_KEY);
}

export function setAuthToken(token: string): void {
    if (typeof window === "undefined") return;
    localStorage.setItem(TOKEN_KEY, token);
}

export function clearAuthToken(): void {
    if (typeof window === "undefined") return;
    localStorage.removeItem(TOKEN_KEY);
}

// ─── Types ──────────────────────────────────────────────────────────────────
interface AuthUser {
    id: string;
    tenantId: string;
    role: string;
    email: string | null;
    name: string | null;
    [key: string]: unknown;
}

interface AuthContextValue {
    user: AuthUser | null;
    loading: boolean;
    isReady: boolean;
    error: string | null;
    login: (formData: FormData) => Promise<void>;
    register: (formData: FormData) => Promise<void>;
    logout: () => void;
    checkSession: () => Promise<AuthUser | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

// ─── Provider ───────────────────────────────────────────────────────────────
export function AuthProvider({ children }: { children: ReactNode }) {
    const router = useRouter();
    const { t } = useI18n();

    const [user, setUser] = useState<AuthUser | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [isReady, setIsReady] = useState(false);

    // ── Check session ───────────────────────────────────────────────────
    const checkSession = useCallback(async (): Promise<AuthUser | null> => {
        try {
            // NextAuth owns the session; the API token it carries is mirrored into
            // localStorage so the older fetch helpers keep working during the migration.
            const session = await getSession();
            if (session?.user) {
                if (session.accessToken) setAuthToken(session.accessToken);
                const nextUser = {
                    id: session.user.id ?? "",
                    tenantId: session.user.tenantId ?? "",
                    role: session.user.role ?? "USER",
                    email: session.user.email ?? null,
                    name: session.user.name ?? null,
                } as AuthUser;
                setUser(nextUser);
                return nextUser;
            }

            const token = getAuthToken();
            if (!token) {
                setUser(null);
                return null;
            }

            const response = await fetch(`${API_BASE_URL}/auth/me`, {
                method: "GET",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setUser(data);
                return data;
            } else {
                setUser(null);
                clearAuthToken();
                return null;
            }
        } catch {
            setUser(null);
            clearAuthToken();
            return null;
        } finally {
            setIsReady(true);
        }
    }, []);

    // ── Run session check once on mount ─────────────────────────────────
    useEffect(() => {
        checkSession();
    }, [checkSession]);

    // ── Login ───────────────────────────────────────────────────────────
    const login = useCallback(
        async (formData: FormData) => {
            setLoading(true);
            setError(null);

            const email = formData.get("email") as string;
            const password = formData.get("password") as string;

            try {
                // NextAuth's credentials provider posts to POST /api/v1/auth/login.
                const result = await signIn("credentials", {
                    email,
                    password,
                    redirect: false,
                });

                if (!result || result.error) {
                    throw new Error(t("Auth.error_login_failed"));
                }

                const signedIn = await checkSession();
                if (!signedIn) {
                    throw new Error(t("Auth.error_login_failed"));
                }

                toast.success(t("Auth.success_login"));
                router.push("/dashboard");
            } catch (err: unknown) {
                const message = err instanceof Error ? err.message : t("Auth.error_unexpected");
                console.error("Login Error:", err);
                setError(message);
                toast.error(message);
            } finally {
                setLoading(false);
            }
        },
        [t, router, checkSession]
    );

    // ── Register ────────────────────────────────────────────────────────
    const register = useCallback(
        async (formData: FormData) => {
            setLoading(true);
            setError(null);

            const name = formData.get("name") as string;
            const email = formData.get("email") as string;
            const password = formData.get("password") as string;
            const companyName = formData.get("companyName") as string;

            try {
                // The v1 API takes snake_case fields and gives every shop a slug.
                // An Arabic shop name leaves the slug empty, so a short random
                // suffix keeps it valid and unique.
                const base = companyName
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, "-")
                    .replace(/^-+|-+$/g, "");
                const slug = `${base || "shop"}-${Math.random().toString(36).slice(2, 8)}`;

                const response = await fetch("/api/v1/auth/register", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        business_name: companyName,
                        name,
                        email,
                        password,
                        slug,
                    }),
                });

                const data = await response.json().catch(() => ({}));

                if (!response.ok) {
                    throw new Error(data.message || data.error || t("Auth.error_register_failed"));
                }

                if (data.token) {
                    setAuthToken(data.token);
                }

                // Sign in through NextAuth too, so the session cookie exists
                // before the dashboard loads.
                await signIn("credentials", { email, password, redirect: false });
                await checkSession();

                toast.success(t("Auth.success_register"));
                router.push("/dashboard");
            } catch (err: unknown) {
                const message = err instanceof Error ? err.message : t("Auth.error_unexpected");
                console.error("Registration Error:", err);
                setError(message);
                toast.error(message);
            } finally {
                setLoading(false);
            }
        },
        [t, router, checkSession]
    );

    // ── Logout ──────────────────────────────────────────────────────────
    const logout = useCallback(() => {
        clearAuthToken();
        setUser(null);
        setIsReady(true);
        void signOut({ redirect: false });
        router.push("/login");
    }, [router]);

    // ── Memoize context value ───────────────────────────────────────────
    const value = useMemo<AuthContextValue>(
        () => ({
            user,
            loading,
            isReady,
            error,
            login,
            register,
            logout,
            checkSession,
        }),
        [user, loading, isReady, error, login, register, logout, checkSession]
    );

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error("useAuth must be used within an <AuthProvider>. Add it to your root layout.");
    }
    return context;
}
