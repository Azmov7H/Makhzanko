"use client";

import { useCallback, useEffect, useState } from "react";
import { Store } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useI18n } from "@/lib/i18n/context";
import { api, ApiError } from "@/lib/api/v1";

type Tenant = {
    id: string;
    name: string;
    slug: string;
    currency: string;
};

const TEXT = {
    en: {
        title: "Shop",
        subtitle: "The name and currency your invoices will use.",
        name: "Shop name",
        currency: "Currency",
        save: "Save changes",
        saving: "Saving...",
        saved: "Saved.",
        loading: "Loading...",
        retry: "Try again",
        loadError: "Could not load the shop",
        saveError: "Could not save the shop",
    },
    ar: {
        title: "المتجر",
        subtitle: "الاسم والعملة التي ستظهر في فواتيرك.",
        name: "اسم المتجر",
        currency: "العملة",
        save: "حفظ التغييرات",
        saving: "جارٍ الحفظ...",
        saved: "تم الحفظ.",
        loading: "جارٍ التحميل...",
        retry: "حاول مرة أخرى",
        loadError: "تعذّر تحميل بيانات المتجر",
        saveError: "تعذّر حفظ بيانات المتجر",
    },
};

const CURRENCIES = ["EGP", "USD", "EUR", "GBP", "SAR", "AED", "KWD", "QAR"];

export function ShopCard() {
    const { locale } = useI18n();
    const isArabic = locale === "ar";
    const text = TEXT[isArabic ? "ar" : "en"];

    const [tenant, setTenant] = useState<Tenant | null>(null);
    const [name, setName] = useState("");
    const [currency, setCurrency] = useState("EGP");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const [saveError, setSaveError] = useState<string | null>(null);
    const [saved, setSaved] = useState(false);

    const load = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const current = await api<Tenant>("/tenant");
            setTenant(current);
            setName(current.name);
            setCurrency(current.currency);
        } catch (cause) {
            setError(cause instanceof ApiError ? cause.message : text.loadError);
        } finally {
            setLoading(false);
        }
    }, [text.loadError]);

    useEffect(() => {
        void load();
    }, [load]);

    async function submit(event: React.FormEvent) {
        event.preventDefault();
        setSaving(true);
        setSaveError(null);
        setSaved(false);
        try {
            const updated = await api<Tenant>("/tenant", {
                method: "PATCH",
                body: JSON.stringify({ name, currency }),
            });
            setTenant(updated);
            setName(updated.name);
            setCurrency(updated.currency);
            setSaved(true);
        } catch (cause) {
            setSaveError(cause instanceof ApiError ? cause.message : text.saveError);
        } finally {
            setSaving(false);
        }
    }

    const dirty = tenant !== null && (tenant.name !== name || tenant.currency !== currency);

    return (
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-start">
            <Card>
                <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                        <Store className="h-5 w-5" />
                        {text.title}
                    </CardTitle>
                    <p className="text-sm text-muted-foreground">{text.subtitle}</p>
                </CardHeader>
                <CardContent>
                    {loading ? (
                        <div className="h-20 rounded-lg bg-muted animate-pulse" />
                    ) : error ? (
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                            <p className="text-sm text-destructive">{error}</p>
                            <Button variant="outline" onClick={() => void load()}>
                                {text.retry}
                            </Button>
                        </div>
                    ) : (
                        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-2">
                                <Label htmlFor="shop-name">{text.name}</Label>
                                <Input
                                    id="shop-name"
                                    required
                                    value={name}
                                    onChange={(event) => {
                                        setName(event.target.value);
                                        setSaved(false);
                                    }}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="shop-currency">{text.currency}</Label>
                                <select
                                    id="shop-currency"
                                    value={currency}
                                    onChange={(event) => {
                                        setCurrency(event.target.value);
                                        setSaved(false);
                                    }}
                                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                                >
                                    {CURRENCIES.map((code) => (
                                        <option key={code} value={code}>
                                            {code}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            {saveError && <p className="sm:col-span-2 text-sm text-destructive">{saveError}</p>}
                            <div className="sm:col-span-2 flex items-center gap-3">
                                <Button type="submit" disabled={saving || !dirty}>
                                    {saving ? text.saving : text.save}
                                </Button>
                                {saved && !dirty && (
                                    <span className="text-sm text-muted-foreground">{text.saved}</span>
                                )}
                            </div>
                        </form>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
