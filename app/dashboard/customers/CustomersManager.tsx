"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, RefreshCw, Search, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useI18n } from "@/lib/i18n/context";
import { api, ApiError } from "@/lib/api/v1";

type Customer = {
    id: string;
    name: string;
    phone: string | null;
    email: string | null;
    address: string | null;
};

const TEXT = {
    en: {
        title: "Customers",
        subtitle: "The people this shop sells to.",
        add: "Add customer",
        name: "Name",
        phone: "Phone",
        email: "Email",
        address: "Address",
        save: "Save customer",
        saving: "Saving...",
        cancel: "Cancel",
        search: "Search by name or phone",
        empty: "No customers yet.",
        loading: "Loading customers...",
        retry: "Try again",
        count: (n: number) => `${n} customer${n === 1 ? "" : "s"}`,
    },
    ar: {
        title: "العملاء",
        subtitle: "الأشخاص الذين يبيع لهم المتجر.",
        add: "إضافة عميل",
        name: "الاسم",
        phone: "الهاتف",
        email: "البريد",
        address: "العنوان",
        save: "حفظ العميل",
        saving: "جارٍ الحفظ...",
        cancel: "إلغاء",
        search: "ابحث بالاسم أو الهاتف",
        empty: "لا يوجد عملاء بعد.",
        loading: "جارٍ تحميل العملاء...",
        retry: "حاول مرة أخرى",
        count: (n: number) => `${n} عميل`,
    },
};

const emptyForm = { name: "", phone: "", email: "", address: "" };

export function CustomersManager() {
    const { locale } = useI18n();
    const text = TEXT[locale === "ar" ? "ar" : "en"];

    const [customers, setCustomers] = useState<Customer[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [search, setSearch] = useState("");
    const [formOpen, setFormOpen] = useState(false);
    const [form, setForm] = useState(emptyForm);
    const [saving, setSaving] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);

    const load = useCallback(async (query: string) => {
        setLoading(true);
        setError(null);
        try {
            const path = query.trim() ? `/customers?q=${encodeURIComponent(query.trim())}` : "/customers";
            const rows = await api<Customer[]>(path);
            setCustomers(rows);
        } catch (cause) {
            setError(cause instanceof ApiError ? cause.message : "Could not load customers");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        const timer = setTimeout(() => void load(search), 300);
        return () => clearTimeout(timer);
    }, [load, search]);

    async function submit(event: React.FormEvent) {
        event.preventDefault();
        setSaving(true);
        setFormError(null);
        try {
            const created = await api<Customer>("/customers", {
                method: "POST",
                body: JSON.stringify(form),
            });
            setCustomers((current) => [created, ...current]);
            setForm(emptyForm);
            setFormOpen(false);
        } catch (cause) {
            setFormError(cause instanceof ApiError ? cause.message : "Could not save the customer");
        } finally {
            setSaving(false);
        }
    }

    return (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pb-20 space-y-6 text-start">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold flex items-center gap-3">
                        <Users className="h-7 w-7 text-primary" />
                        {text.title}
                    </h1>
                    <p className="text-muted-foreground mt-1">{text.subtitle}</p>
                </div>
                <Button onClick={() => setFormOpen((open) => !open)} className="gap-2">
                    <Plus className="h-4 w-4" />
                    {text.add}
                </Button>
            </div>

            {formOpen && (
                <Card>
                    <CardHeader>
                        <CardTitle className="text-lg">{text.add}</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-2">
                                <Label htmlFor="customer-name">{text.name}</Label>
                                <Input
                                    id="customer-name"
                                    value={form.name}
                                    onChange={(event) => setForm({ ...form, name: event.target.value })}
                                    required
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="customer-phone">{text.phone}</Label>
                                <Input
                                    id="customer-phone"
                                    value={form.phone}
                                    onChange={(event) => setForm({ ...form, phone: event.target.value })}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="customer-email">{text.email}</Label>
                                <Input
                                    id="customer-email"
                                    type="email"
                                    value={form.email}
                                    onChange={(event) => setForm({ ...form, email: event.target.value })}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="customer-address">{text.address}</Label>
                                <Input
                                    id="customer-address"
                                    value={form.address}
                                    onChange={(event) => setForm({ ...form, address: event.target.value })}
                                />
                            </div>
                            {formError && (
                                <p className="sm:col-span-2 text-sm text-destructive">{formError}</p>
                            )}
                            <div className="sm:col-span-2 flex gap-3">
                                <Button type="submit" disabled={saving}>
                                    {saving ? text.saving : text.save}
                                </Button>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    onClick={() => {
                                        setFormOpen(false);
                                        setFormError(null);
                                    }}
                                >
                                    {text.cancel}
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            )}

            <div className="relative">
                <Search className="absolute top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground start-3" />
                <Input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder={text.search}
                    className="ps-9"
                />
            </div>

            {error && (
                <Card>
                    <CardContent className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 py-6">
                        <p className="text-sm text-destructive">{error}</p>
                        <Button variant="outline" onClick={() => void load(search)} className="gap-2">
                            <RefreshCw className="h-4 w-4" />
                            {text.retry}
                        </Button>
                    </CardContent>
                </Card>
            )}

            <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle className="text-lg">{text.title}</CardTitle>
                    <span className="text-sm text-muted-foreground">{text.count(customers.length)}</span>
                </CardHeader>
                <CardContent className="p-0">
                    {loading ? (
                        <div className="p-6 space-y-3">
                            {[0, 1, 2].map((row) => (
                                <div key={row} className="h-12 rounded-lg bg-muted animate-pulse" />
                            ))}
                            <p className="text-sm text-muted-foreground">{text.loading}</p>
                        </div>
                    ) : customers.length === 0 ? (
                        <p className="p-6 text-sm text-muted-foreground">{text.empty}</p>
                    ) : (
                        <ul className="divide-y">
                            {customers.map((customer) => (
                                <li
                                    key={customer.id}
                                    className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 px-6 py-4"
                                >
                                    <div>
                                        <p className="font-medium">{customer.name}</p>
                                        <p className="text-xs text-muted-foreground">
                                            {[customer.phone, customer.address].filter(Boolean).join(" · ") || "—"}
                                        </p>
                                    </div>
                                    <span className="text-sm text-muted-foreground">{customer.email ?? ""}</span>
                                </li>
                            ))}
                        </ul>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
