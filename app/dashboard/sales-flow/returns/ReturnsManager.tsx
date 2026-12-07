"use client";

import { useCallback, useEffect, useState } from "react";
import { CornerDownLeft, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useI18n } from "@/lib/i18n/context";
import { api, ApiError } from "@/lib/api/v1";

type Movement = {
    id: string;
    warehouseId: string;
    productId: string;
    delta: string;
    reason: string;
    note: string | null;
    createdAt: string;
};

type Product = { id: string; sku: string; name: string };
type Warehouse = { id: string; name: string };

const TEXT = {
    en: {
        title: "Returns to stock",
        subtitle: "Records goods coming back into a warehouse. It is not tied to an invoice and no refund is recorded yet.",
        product: "Product",
        warehouse: "Warehouse",
        quantity: "Quantity coming back",
        reason: "Reason",
        note: "Note (optional)",
        save: "Record the return",
        saving: "Recording...",
        saved: "Recorded.",
        history: "Recent stock coming in",
        empty: "Nothing has come back into stock yet.",
        loading: "Loading...",
        retry: "Try again",
        error: "Could not record the return",
        count: (n: number) => `${n} entr${n === 1 ? "y" : "ies"}`,
        choose: "Choose",
    },
    ar: {
        title: "المرتجعات إلى المخزون",
        subtitle: "تسجل الكمية الراجعة إلى المخزن. لا ترتبط بفاتورة ولا يسجل استرداد نقدي بعد.",
        product: "المنتج",
        warehouse: "المخزن",
        quantity: "الكمية الراجعة",
        reason: "السبب",
        note: "ملاحظة (اختياري)",
        save: "تسجيل المرتجع",
        saving: "جارٍ التسجيل...",
        saved: "تم التسجيل.",
        history: "أحدث الكميات الداخلة للمخزن",
        empty: "لم يرجع أي صنف إلى المخزن بعد.",
        loading: "جارٍ التحميل...",
        retry: "حاول مرة أخرى",
        error: "تعذّر تسجيل المرتجع",
        count: (n: number) => `${n} حركة`,
        choose: "اختر",
    },
};

const REASONS = [
    { value: "return", en: "Customer return", ar: "مرتجع من عميل" },
    { value: "damaged", en: "Damaged goods back", ar: "بضاعة تالفة عائدة" },
    { value: "correction", en: "Stock correction", ar: "تصحيح جرد" },
];

export function ReturnsManager() {
    const { locale } = useI18n();
    const isArabic = locale === "ar";
    const text = TEXT[isArabic ? "ar" : "en"];

    const [products, setProducts] = useState<Product[]>([]);
    const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
    const [movements, setMovements] = useState<Movement[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [form, setForm] = useState({ productId: "", warehouseId: "", quantity: "", reason: "return", note: "" });
    const [saving, setSaving] = useState(false);
    const [saved, setSaved] = useState(false);

    const load = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const [productList, warehouseList, movementList] = await Promise.all([
                api<Product[]>("/products"),
                api<Warehouse[]>("/warehouses"),
                api<Movement[]>("/stock/movements"),
            ]);
            setProducts(productList);
            setWarehouses(warehouseList);
            setMovements(movementList.filter((row) => Number(row.delta) > 0));
            setForm((current) => ({
                ...current,
                productId: current.productId || productList[0]?.id || "",
                warehouseId: current.warehouseId || warehouseList[0]?.id || "",
            }));
        } catch (cause) {
            setError(cause instanceof ApiError ? cause.message : "Could not load returns");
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
        setError(null);
        setSaved(false);
        try {
            const quantity = Number(form.quantity);
            const created = await api<{ movement: Movement }>("/stock/movements", {
                method: "POST",
                body: JSON.stringify({
                    warehouseId: form.warehouseId,
                    productId: form.productId,
                    delta: quantity,
                    reason: form.reason,
                    note: form.note || undefined,
                }),
            });
            setMovements((current) => [created.movement, ...current].filter((row) => Number(row.delta) > 0));
            setForm({ ...form, quantity: "", note: "" });
            setSaved(true);
        } catch (cause) {
            setError(cause instanceof ApiError ? cause.message : text.error);
        } finally {
            setSaving(false);
        }
    }

    const productName = (id: string) => {
        const product = products.find((row) => row.id === id);
        return product ? `${product.name} (${product.sku})` : id;
    };
    const warehouseName = (id: string) => warehouses.find((row) => row.id === id)?.name ?? id;
    const reasonLabel = (value: string) => {
        const match = REASONS.find((option) => option.value === value);
        return match ? (isArabic ? match.ar : match.en) : value;
    };

    return (
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pb-20 space-y-6 text-start">
            <div>
                <h1 className="text-3xl font-bold flex items-center gap-3">
                    <CornerDownLeft className="h-7 w-7 text-primary" />
                    {text.title}
                </h1>
                <p className="text-muted-foreground mt-1">{text.subtitle}</p>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle className="text-lg">{text.save}</CardTitle>
                </CardHeader>
                <CardContent>
                    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-2">
                            <Label htmlFor="return-product">{text.product}</Label>
                            <select
                                id="return-product"
                                required
                                value={form.productId}
                                onChange={(event) => setForm({ ...form, productId: event.target.value })}
                                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                            >
                                <option value="">{text.choose}</option>
                                {products.map((product) => (
                                    <option key={product.id} value={product.id}>
                                        {product.name} ({product.sku})
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="return-warehouse">{text.warehouse}</Label>
                            <select
                                id="return-warehouse"
                                required
                                value={form.warehouseId}
                                onChange={(event) => setForm({ ...form, warehouseId: event.target.value })}
                                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                            >
                                <option value="">{text.choose}</option>
                                {warehouses.map((warehouse) => (
                                    <option key={warehouse.id} value={warehouse.id}>
                                        {warehouse.name}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="return-quantity">{text.quantity}</Label>
                            <Input
                                id="return-quantity"
                                type="number"
                                step="0.001"
                                min="0.001"
                                required
                                value={form.quantity}
                                onChange={(event) => setForm({ ...form, quantity: event.target.value })}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="return-reason">{text.reason}</Label>
                            <select
                                id="return-reason"
                                value={form.reason}
                                onChange={(event) => setForm({ ...form, reason: event.target.value })}
                                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                            >
                                {REASONS.map((option) => (
                                    <option key={option.value} value={option.value}>
                                        {isArabic ? option.ar : option.en}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div className="space-y-2 sm:col-span-2">
                            <Label htmlFor="return-note">{text.note}</Label>
                            <Input
                                id="return-note"
                                value={form.note}
                                onChange={(event) => setForm({ ...form, note: event.target.value })}
                            />
                        </div>
                        {error && <p className="sm:col-span-2 text-sm text-destructive">{error}</p>}
                        <div className="sm:col-span-2 flex items-center gap-3">
                            <Button type="submit" disabled={saving}>
                                {saving ? text.saving : text.save}
                            </Button>
                            {saved && <span className="text-sm text-muted-foreground">{text.saved}</span>}
                        </div>
                    </form>
                </CardContent>
            </Card>

            <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle className="text-lg">{text.history}</CardTitle>
                    <Button variant="outline" size="sm" onClick={() => void load()} className="gap-2">
                        <RefreshCw className="h-4 w-4" />
                        {text.retry}
                    </Button>
                </CardHeader>
                <CardContent>
                    {loading ? (
                        <div className="space-y-3">
                            {[0, 1].map((row) => (
                                <div key={row} className="h-12 rounded-lg bg-muted animate-pulse" />
                            ))}
                        </div>
                    ) : movements.length === 0 ? (
                        <p className="text-sm text-muted-foreground">{text.empty}</p>
                    ) : (
                        <ul className="divide-y">
                            {movements.map((movement) => (
                                <li key={movement.id} className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                                    <div>
                                        <p className="font-medium">{productName(movement.productId)}</p>
                                        <p className="text-xs text-muted-foreground">
                                            {warehouseName(movement.warehouseId)} · {reasonLabel(movement.reason)}
                                            {movement.note ? ` · ${movement.note}` : ""}
                                        </p>
                                    </div>
                                    <div className="text-end">
                                        <p className="font-semibold tabular-nums">+{Number(movement.delta).toFixed(3)}</p>
                                        <p className="text-xs text-muted-foreground">
                                            {new Date(movement.createdAt).toLocaleString(isArabic ? "ar-EG" : "en-US")}
                                        </p>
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
