"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, RefreshCw, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useI18n } from "@/lib/i18n/context";
import { api, ApiError } from "@/lib/api/v1";

type Supplier = {
    id: string;
    name: string;
    phone: string | null;
    email: string | null;
    address: string | null;
    notes: string | null;
    createdAt: string;
};

const TEXT = {
    en: {
        title: "Suppliers",
        subtitle: "The people and companies you buy from.",
        add: "Add a supplier",
        name: "Name",
        phone: "Phone",
        email: "Email",
        address: "Address",
        notes: "Notes",
        save: "Save supplier",
        saving: "Saving...",
        cancel: "Cancel",
        empty: "No suppliers yet.",
        loading: "Loading suppliers...",
        retry: "Try again",
        count: (n: number) => `${n} supplier${n === 1 ? "" : "s"}`,
        error: "Could not load suppliers",
        saveError: "Could not save the supplier",
    },
    ar: {
        title: "الموردون",
        subtitle: "الأشخاص والشركات التي تشتري منها.",
        add: "إضافة مورد",
        name: "الاسم",
        phone: "الهاتف",
        email: "البريد الإلكتروني",
        address: "العنوان",
        notes: "ملاحظات",
        save: "حفظ المورد",
        saving: "جارٍ الحفظ...",
        cancel: "إلغاء",
        empty: "لا يوجد موردون بعد.",
        loading: "جارٍ تحميل الموردين...",
        retry: "حاول مرة أخرى",
        count: (n: number) => `${n} مورد`,
        error: "تعذّر تحميل الموردين",
        saveError: "تعذّر حفظ المورد",
    },
};

const emptyForm = { name: "", phone: "", email: "", address: "", notes: "" };

export function SuppliersManager() {
    const { locale } = useI18n();
    const isArabic = locale === "ar";
    const text = TEXT[isArabic ? "ar" : "en"];

    const [suppliers, setSuppliers] = useState<Supplier[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [formOpen, setFormOpen] = useState(false);
    const [form, setForm] = useState(emptyForm);
    const [saving, setSaving] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);

    const load = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            setSuppliers(await api<Supplier[]>("/suppliers"));
        } catch (cause) {
            setError(cause instanceof ApiError ? cause.message : text.error);
        } finally {
            setLoading(false);
        }
    }, [text.error]);

    useEffect(() => {
        void load();
    }, [load]);

    async function submit(event: React.FormEvent) {
        event.preventDefault();
        setSaving(true);
        setFormError(null);
        try {
            const created = await api<Supplier>("/suppliers", {
                method: "POST",
                body: JSON.stringify({
                    name: form.name,
                    phone: form.phone || undefined,
                    email: form.email || undefined,
                    address: form.address || undefined,
                    notes: form.notes || undefined,
                }),
            });
            setSuppliers((current) => [created, ...current]);
            setForm(emptyForm);
            setFormOpen(false);
        } catch (cause) {
            setFormError(cause instanceof ApiError ? cause.message : text.saveError);
        } finally {
            setSaving(false);
        }
    }

    return (
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pb-20 space-y-6 text-start">
            <div>
                <h1 className="text-3xl font-bold flex items-center gap-3">
                    <Truck className="h-7 w-7 text-primary" />
                    {text.title}
                </h1>
                <p className="text-muted-foreground mt-1">{text.subtitle}</p>
            </div>

            <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle className="text-lg">{text.count(suppliers.length)}</CardTitle>
                    <div className="flex items-center gap-3">
                        <Button variant="outline" size="sm" onClick={() => void load()} className="gap-2">
                            <RefreshCw className="h-4 w-4" />
                            {text.retry}
                        </Button>
                        <Button size="sm" onClick={() => setFormOpen((open) => !open)} className="gap-2">
                            <Plus className="h-4 w-4" />
                            {text.add}
                        </Button>
                    </div>
                </CardHeader>
                <CardContent className="space-y-4">
                    {formOpen && (
                        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2 rounded-lg border p-4">
                            <div className="space-y-2">
                                <Label htmlFor="supplier-name">{text.name}</Label>
                                <Input
                                    id="supplier-name"
                                    required
                                    value={form.name}
                                    onChange={(event) => setForm({ ...form, name: event.target.value })}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="supplier-phone">{text.phone}</Label>
                                <Input
                                    id="supplier-phone"
                                    value={form.phone}
                                    onChange={(event) => setForm({ ...form, phone: event.target.value })}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="supplier-email">{text.email}</Label>
                                <Input
                                    id="supplier-email"
                                    type="email"
                                    value={form.email}
                                    onChange={(event) => setForm({ ...form, email: event.target.value })}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="supplier-address">{text.address}</Label>
                                <Input
                                    id="supplier-address"
                                    value={form.address}
                                    onChange={(event) => setForm({ ...form, address: event.target.value })}
                                />
                            </div>
                            <div className="space-y-2 sm:col-span-2">
                                <Label htmlFor="supplier-notes">{text.notes}</Label>
                                <Input
                                    id="supplier-notes"
                                    value={form.notes}
                                    onChange={(event) => setForm({ ...form, notes: event.target.value })}
                                />
                            </div>
                            {formError && <p className="sm:col-span-2 text-sm text-destructive">{formError}</p>}
                            <div className="sm:col-span-2 flex gap-3">
                                <Button type="submit" disabled={saving}>
                                    {saving ? text.saving : text.save}
                                </Button>
                                <Button type="button" variant="ghost" onClick={() => setFormOpen(false)}>
                                    {text.cancel}
                                </Button>
                            </div>
                        </form>
                    )}

                    {error && <p className="text-sm text-destructive">{error}</p>}

                    {loading ? (
                        <div className="space-y-3">
                            {[0, 1].map((row) => (
                                <div key={row} className="h-12 rounded-lg bg-muted animate-pulse" />
                            ))}
                        </div>
                    ) : suppliers.length === 0 ? (
                        <p className="text-sm text-muted-foreground">{text.empty}</p>
                    ) : (
                        <ul className="divide-y">
                            {suppliers.map((supplier) => (
                                <li key={supplier.id} className="py-3">
                                    <p className="font-medium">{supplier.name}</p>
                                    <p className="text-xs text-muted-foreground">
                                        {[supplier.phone, supplier.email, supplier.address].filter(Boolean).join(" · ") || "—"}
                                    </p>
                                    {supplier.notes && <p className="text-xs text-muted-foreground">{supplier.notes}</p>}
                                </li>
                            ))}
                        </ul>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
