"use client";

import { useCallback, useEffect, useState, use } from "react";
import Link from "next/link";
import { ArrowRight, Package, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api, ApiError } from "@/lib/api/v1";
import { useI18n } from "@/lib/i18n/context";
import { Skeleton } from "@/components/ui/skeleton";

type Product = { id: string; sku: string; name: string; unit: string; price: string };
type StockLevel = { warehouseId: string; productId: string; quantity: string };
type Warehouse = { id: string; name: string; code: string };

const TEXT = {
    ar: {
        back: "كل المنتجات",
        retry: "حاول مرة أخرى",
        error: "تعذّر تحميل المنتج",
        details: "بيانات المنتج",
        sku: "الكود",
        name: "الاسم",
        unit: "الوحدة",
        price: "سعر البيع",
        save: "حفظ",
        saving: "جارٍ الحفظ...",
        saved: "تم الحفظ",
        stock: "المخزون",
        stock_empty: "لا يوجد رصيد في أي مخزن.",
        total: "الإجمالي",
        stock_note: "الرصيد يتغيّر من شاشة المخزون، لا من هنا.",
    },
    en: {
        back: "All products",
        retry: "Try again",
        error: "Could not load the product",
        details: "Product",
        sku: "SKU",
        name: "Name",
        unit: "Unit",
        price: "Selling price",
        save: "Save",
        saving: "Saving...",
        saved: "Saved",
        stock: "Stock",
        stock_empty: "No stock in any warehouse.",
        total: "Total",
        stock_note: "The level changes from the stock screen, not from here.",
    },
};

function money(value: string | number) {
    const shown = Number(value);
    return new Intl.NumberFormat("en-EG", {
        style: "currency",
        currency: "EGP",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(shown === 0 ? 0 : shown);
}

export default function ProductPage(props: { params: Promise<{ id: string }> }) {
    const { id } = use(props.params);
    const { locale } = useI18n();
    const text = TEXT[locale === "ar" ? "ar" : "en"];

    const [product, setProduct] = useState<Product | null>(null);
    const [form, setForm] = useState({ sku: "", name: "", unit: "", price: "" });
    const [levels, setLevels] = useState<{ name: string; quantity: string }[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const [saved, setSaved] = useState(false);

    const load = useCallback(async () => {
        setError(null);
        try {
            const row = await api<Product>(`/products/${id}`);
            setProduct(row);
            setForm({ sku: row.sku, name: row.name, unit: row.unit, price: row.price });

            const [stockRows, warehouses] = await Promise.all([
                api<StockLevel[]>("/stock"),
                api<Warehouse[]>("/warehouses"),
            ]);
            const names = new Map(warehouses.map((warehouse) => [warehouse.id, warehouse.name]));
            setLevels(
                stockRows
                    .filter((level) => level.productId === id && Number(level.quantity) !== 0)
                    .map((level) => ({
                        name: names.get(level.warehouseId) ?? level.warehouseId,
                        quantity: level.quantity,
                    }))
            );
        } catch (e) {
            setError(e instanceof Error ? e.message : text.error);
        }
    }, [id, text.error]);

    useEffect(() => {
        load();
    }, [load]);

    async function save(event: React.FormEvent) {
        event.preventDefault();
        setSaving(true);
        setSaved(false);
        setError(null);
        try {
            const updated = await api<Product>(`/products/${id}`, {
                method: "PATCH",
                body: JSON.stringify({
                    sku: form.sku.trim(),
                    name: form.name.trim(),
                    unit: form.unit.trim(),
                    price: form.price,
                }),
            });
            setProduct(updated);
            setForm({ sku: updated.sku, name: updated.name, unit: updated.unit, price: updated.price });
            setSaved(true);
        } catch (e) {
            setError(e instanceof ApiError ? e.message : text.error);
        } finally {
            setSaving(false);
        }
    }

    const backLink = (
        <Button asChild variant="ghost" className="rounded-xl font-black text-xs gap-2 w-fit">
            <Link href="/dashboard/inventory/products">
                <ArrowRight className="h-4 w-4" />
                {text.back}
            </Link>
        </Button>
    );

    if (!product) {
        if (!error) return <Skeleton className="h-96 w-full rounded-[2rem]" />;
        return (
            <div className="max-w-2xl mx-auto pt-16 space-y-6">
                {backLink}
                <Card className="border-none shadow-xl bg-destructive/5 rounded-[2rem]">
                    <CardContent className="flex flex-wrap items-center justify-between gap-4 p-8">
                        <span className="font-bold text-destructive">{error}</span>
                        <Button variant="outline" className="rounded-xl font-black text-xs" onClick={load}>
                            {text.retry}
                        </Button>
                    </CardContent>
                </Card>
            </div>
        );
    }

    const total = levels.reduce((sum, level) => sum + Number(level.quantity), 0);

    return (
        <div className="space-y-8 animate-in fade-in duration-700 text-start pb-20 max-w-3xl mx-auto">
            {backLink}

            <div className="flex items-start justify-between gap-4">
                <div>
                    <h1 className="text-4xl font-black tracking-tight text-foreground italic">{product.name}</h1>
                    <p className="text-muted-foreground mt-1 font-mono text-sm" dir="ltr">
                        {product.sku}
                    </p>
                </div>
                <div className="rounded-2xl bg-primary/5 px-6 py-4 text-center">
                    <div className="text-xs font-black text-muted-foreground uppercase tracking-widest">{text.price}</div>
                    <div className="text-2xl font-black tabular-nums text-primary mt-1">{money(product.price)}</div>
                </div>
            </div>

            {error && (
                <Card className="border-none shadow-xl bg-destructive/5 rounded-[2rem]">
                    <CardContent className="p-6 font-bold text-destructive">{error}</CardContent>
                </Card>
            )}

            <Card className="border-none shadow-3xl bg-card/60 backdrop-blur-2xl rounded-[2rem] overflow-hidden">
                <CardHeader className="border-b border-primary/5">
                    <CardTitle className="text-lg font-black flex items-center gap-2">
                        <Package className="h-5 w-5 text-primary" />
                        {text.details}
                    </CardTitle>
                </CardHeader>
                <CardContent className="p-8">
                    <form onSubmit={save} className="space-y-5">
                        <div className="grid gap-5 sm:grid-cols-2">
                            <div className="space-y-2">
                                <Label htmlFor="p-sku">{text.sku}</Label>
                                <Input
                                    id="p-sku"
                                    dir="ltr"
                                    value={form.sku}
                                    onChange={(event) => setForm({ ...form, sku: event.target.value })}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="p-name">{text.name}</Label>
                                <Input
                                    id="p-name"
                                    value={form.name}
                                    onChange={(event) => setForm({ ...form, name: event.target.value })}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="p-unit">{text.unit}</Label>
                                <Input
                                    id="p-unit"
                                    value={form.unit}
                                    onChange={(event) => setForm({ ...form, unit: event.target.value })}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="p-price">{text.price}</Label>
                                <Input
                                    id="p-price"
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={form.price}
                                    onChange={(event) => setForm({ ...form, price: event.target.value })}
                                />
                            </div>
                        </div>
                        <div className="flex items-center gap-3">
                            <Button type="submit" disabled={saving}>
                                {saving ? text.saving : text.save}
                            </Button>
                            {saved && <span className="text-sm font-bold text-emerald-600">{text.saved}</span>}
                        </div>
                    </form>
                </CardContent>
            </Card>

            <Card className="border-none shadow-xl bg-card/60 rounded-[2rem] overflow-hidden">
                <CardHeader className="border-b border-primary/5">
                    <CardTitle className="text-lg font-black flex items-center gap-2">
                        <RefreshCw className="h-5 w-5 text-primary" />
                        {text.stock}
                    </CardTitle>
                </CardHeader>
                <CardContent className="p-8 space-y-3">
                    {levels.length === 0 ? (
                        <p className="font-bold text-muted-foreground">{text.stock_empty}</p>
                    ) : (
                        <ul className="divide-y">
                            {levels.map((level) => (
                                <li key={level.name} className="flex items-center justify-between py-3">
                                    <span className="font-bold">{level.name}</span>
                                    <span className="font-black tabular-nums">{Number(level.quantity)}</span>
                                </li>
                            ))}
                        </ul>
                    )}
                    <div className="flex items-center justify-between pt-3 border-t">
                        <span className="font-black">{text.total}</span>
                        <span className="font-black tabular-nums text-primary">{total}</span>
                    </div>
                    <p className="text-xs font-bold text-muted-foreground">{text.stock_note}</p>
                </CardContent>
            </Card>
        </div>
    );
}
