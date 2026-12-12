"use client";

import { useCallback, useEffect, useState } from "react";
import { Package, Plus, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useI18n } from "@/lib/i18n/context";
import { api, ApiError } from "@/lib/api/v1";
import Link from "next/link";

type Product = {
    id: string;
    sku: string;
    name: string;
    unit: string;
    price: string;
};

const TEXT = {
    en: {
        title: "Products",
        subtitle: "Everything this shop sells, with its SKU and price.",
        add: "Add product",
        sku: "SKU",
        name: "Name",
        unit: "Unit",
        price: "Price",
        save: "Save product",
        saving: "Saving...",
        cancel: "Cancel",
        empty: "No products yet. Add the first one to start selling.",
        loading: "Loading products...",
        retry: "Try again",
        count: (n: number) => `${n} product${n === 1 ? "" : "s"}`,
    },
    ar: {
        title: "المنتجات",
        subtitle: "كل ما يبيعه المتجر، بكود الصنف والسعر.",
        add: "إضافة منتج",
        sku: "كود الصنف",
        name: "الاسم",
        unit: "الوحدة",
        price: "السعر",
        save: "حفظ المنتج",
        saving: "جارٍ الحفظ...",
        cancel: "إلغاء",
        empty: "لا توجد منتجات بعد. أضف أول منتج لتبدأ البيع.",
        loading: "جارٍ تحميل المنتجات...",
        retry: "حاول مرة أخرى",
        count: (n: number) => `${n} منتج`,
    },
};

const emptyForm = { sku: "", name: "", unit: "piece", price: "" };

export function ProductsManager() {
    const { locale } = useI18n();
    const text = TEXT[locale === "ar" ? "ar" : "en"];

    const [products, setProducts] = useState<Product[]>([]);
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
            const rows = await api<Product[]>("/products");
            setProducts(rows);
        } catch (cause) {
            setError(cause instanceof ApiError ? cause.message : "Could not load products");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void load();
    }, [load]);

    async function submit(event: React.FormEvent) {
        event.preventDefault();
        setSaving(true);
        setFormError(null);
        try {
            const created = await api<Product>("/products", {
                method: "POST",
                body: JSON.stringify({
                    sku: form.sku,
                    name: form.name,
                    unit: form.unit,
                    price: form.price === "" ? "0" : form.price,
                }),
            });
            setProducts((current) => [...current, created]);
            setForm(emptyForm);
            setFormOpen(false);
        } catch (cause) {
            setFormError(cause instanceof ApiError ? cause.message : "Could not save the product");
        } finally {
            setSaving(false);
        }
    }

    return (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pb-20 space-y-6 text-start">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold flex items-center gap-3">
                        <Package className="h-7 w-7 text-primary" />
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
                                <Label htmlFor="sku">{text.sku}</Label>
                                <Input
                                    id="sku"
                                    value={form.sku}
                                    onChange={(event) => setForm({ ...form, sku: event.target.value })}
                                    required
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="name">{text.name}</Label>
                                <Input
                                    id="name"
                                    value={form.name}
                                    onChange={(event) => setForm({ ...form, name: event.target.value })}
                                    required
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="unit">{text.unit}</Label>
                                <Input
                                    id="unit"
                                    value={form.unit}
                                    onChange={(event) => setForm({ ...form, unit: event.target.value })}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="price">{text.price}</Label>
                                <Input
                                    id="price"
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={form.price}
                                    onChange={(event) => setForm({ ...form, price: event.target.value })}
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

            {error && (
                <Card>
                    <CardContent className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 py-6">
                        <p className="text-sm text-destructive">{error}</p>
                        <Button variant="outline" onClick={() => void load()} className="gap-2">
                            <RefreshCw className="h-4 w-4" />
                            {text.retry}
                        </Button>
                    </CardContent>
                </Card>
            )}

            <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle className="text-lg">{text.title}</CardTitle>
                    <span className="text-sm text-muted-foreground">{text.count(products.length)}</span>
                </CardHeader>
                <CardContent className="p-0">
                    {loading ? (
                        <div className="p-6 space-y-3">
                            {[0, 1, 2].map((row) => (
                                <div key={row} className="h-12 rounded-lg bg-muted animate-pulse" />
                            ))}
                            <p className="text-sm text-muted-foreground">{text.loading}</p>
                        </div>
                    ) : products.length === 0 ? (
                        <p className="p-6 text-sm text-muted-foreground">{text.empty}</p>
                    ) : (
                        <ul className="divide-y">
                            {products.map((product) => (
                                <li
                                    key={product.id}
                                    className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 px-6 py-4"
                                >
                                    <div>
                                        <Link
                                            href={`/dashboard/inventory/products/${product.id}`}
                                            className="font-medium hover:text-primary transition-colors"
                                        >
                                            {product.name}
                                        </Link>
                                        <p className="text-xs text-muted-foreground font-mono">{product.sku}</p>
                                    </div>
                                    <div className="flex items-center gap-4 text-sm">
                                        <span className="text-muted-foreground">{product.unit}</span>
                                        <span className="font-semibold tabular-nums">{product.price}</span>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
