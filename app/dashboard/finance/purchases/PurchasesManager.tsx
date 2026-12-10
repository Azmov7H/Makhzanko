"use client";

// The purchases screen: one purchase is a supplier, a warehouse and a set of
// lines. Saving it raises stock in that warehouse, because the API writes the
// stock movement in the same transaction as the purchase.

import { useCallback, useEffect, useState } from "react";
import { Plus, RefreshCw, ShoppingBag, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useI18n } from "@/lib/i18n/context";
import { api, ApiError } from "@/lib/api/v1";

type Purchase = {
    id: string;
    number: number;
    supplierId: string;
    supplierName: string;
    warehouseId: string;
    total: string;
    purchasedAt: string;
    note: string | null;
    createdAt: string;
    voidedAt: string | null;
    voidedReason: string | null;
};

type Supplier = { id: string; name: string };
type Warehouse = { id: string; name: string; code: string };
type Product = { id: string; sku: string; name: string; price: string };

type Line = { productId: string; quantity: string; unitCost: string };

const TEXT = {
    en: {
        title: "Purchases",
        subtitle: "What you bought from suppliers, and what it cost.",
        add: "Record a purchase",
        supplier: "Supplier",
        warehouse: "Warehouse",
        date: "Purchase date",
        note: "Note",
        line: "Line",
        product: "Product",
        quantity: "Quantity",
        unitCost: "Unit cost",
        addLine: "Add a line",
        remove: "Remove",
        save: "Save purchase",
        saving: "Saving...",
        cancel: "Cancel",
        count: (n: number) => `${n} purchase${n === 1 ? "" : "s"}`,
        empty: "No purchases yet.",
        loading: "Loading purchases...",
        retry: "Try again",
        refresh: "Refresh",
        chooseSupplier: "Choose a supplier",
        chooseWarehouse: "Choose a warehouse",
        chooseProduct: "Choose a product",
        error: "Could not load purchases",
        void: "Cancel",
        voidHint: "The purchase stays in the record and its reversal is posted. The stock it brought in goes back out.",
        voidReason: "Reason (optional)",
        voidConfirm: "Cancel the purchase",
        voidBack: "Keep it",
        voided: "Cancelled",
        voiding: "Cancelling...",
        saveError: "Could not save the purchase",
        stockNote: "Saving a purchase raises stock in the chosen warehouse.",
        total: "Total",
    },
    ar: {
        title: "المشتريات",
        subtitle: "ما اشتريته من الموردين وكم كلّفك.",
        add: "تسجيل مشترى",
        supplier: "المورد",
        warehouse: "المخزن",
        date: "تاريخ الشراء",
        note: "ملاحظات",
        line: "بند",
        product: "المنتج",
        quantity: "الكمية",
        unitCost: "سعر الوحدة",
        addLine: "إضافة بند",
        remove: "حذف",
        save: "حفظ المشترى",
        saving: "جارٍ الحفظ...",
        cancel: "إلغاء",
        count: (n: number) => `${n} مشترى`,
        empty: "لا توجد مشتريات بعد.",
        loading: "جارٍ تحميل المشتريات...",
        retry: "حاول مرة أخرى",
        refresh: "تحديث",
        chooseSupplier: "اختر مورداً",
        chooseWarehouse: "اختر مخزناً",
        chooseProduct: "اختر منتجاً",
        error: "تعذّر تحميل المشتريات",
        void: "إلغاء",
        voidHint: "الشراء يفضل في السجل ويُسجَّل قيد عكسي له، والبضاعة التي دخلت ترجع تخرج من المخزن.",
        voidReason: "سبب الإلغاء (اختياري)",
        voidConfirm: "إلغاء الشراء",
        voidBack: "سيبه زي ما هو",
        voided: "ملغى",
        voiding: "جارٍ الإلغاء...",
        saveError: "تعذّر حفظ المشترى",
        stockNote: "حفظ المشترى يزيد المخزون في المخزن المختار.",
        total: "الإجمالي",
    },
};

function money(value: string) {
    const n = Number(value);
    if (!Number.isFinite(n)) return value;
    return n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

const emptyLine: Line = { productId: "", quantity: "1", unitCost: "" };

export function PurchasesManager() {
    const { locale } = useI18n();
    const isArabic = locale === "ar";
    const text = TEXT[isArabic ? "ar" : "en"];

    const [purchases, setPurchases] = useState<Purchase[]>([]);
    const [suppliers, setSuppliers] = useState<Supplier[]>([]);
    const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [formOpen, setFormOpen] = useState(false);
    const [saving, setSaving] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);
    const [form, setForm] = useState({ supplierId: "", warehouseId: "", date: "", note: "" });
    const [lines, setLines] = useState<Line[]>([{ ...emptyLine }]);
    const [voidingId, setVoidingId] = useState<string | null>(null);
    const [voidReason, setVoidReason] = useState("");
    const [busyVoid, setBusyVoid] = useState(false);

    async function voidPurchase(row: Purchase) {
        setBusyVoid(true);
        setError(null);
        try {
            const cancelled = await api<Purchase>(`/purchases/${row.id}/void`, {
                method: "POST",
                body: JSON.stringify({ reason: voidReason.trim() || undefined }),
            });
            setPurchases((current) =>
                current.map((item) => (item.id === row.id ? { ...item, ...cancelled } : item))
            );
            setVoidingId(null);
            setVoidReason("");
        } catch (cause) {
            setError(cause instanceof ApiError ? cause.message : text.error);
        } finally {
            setBusyVoid(false);
        }
    }

    const load = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const [purchaseRows, supplierRows, warehouseRows, productRows] = await Promise.all([
                api<Purchase[]>("/purchases"),
                api<Supplier[]>("/suppliers"),
                api<Warehouse[]>("/warehouses"),
                api<Product[]>("/products"),
            ]);
            setPurchases(purchaseRows);
            setSuppliers(supplierRows);
            setWarehouses(warehouseRows);
            setProducts(productRows);
        } catch (cause) {
            setError(cause instanceof ApiError ? cause.message : text.error);
        } finally {
            setLoading(false);
        }
    }, [text.error]);

    useEffect(() => {
        void load();
    }, [load]);

    function updateLine(index: number, patch: Partial<Line>) {
        setLines((current) => current.map((line, i) => (i === index ? { ...line, ...patch } : line)));
    }

    async function submit(event: React.FormEvent) {
        event.preventDefault();
        setSaving(true);
        setFormError(null);
        try {
            const created = await api<{ purchase: Purchase }>("/purchases", {
                method: "POST",
                body: JSON.stringify({
                    supplierId: form.supplierId,
                    warehouseId: form.warehouseId,
                    purchasedAt: form.date || undefined,
                    note: form.note || undefined,
                    items: lines
                        .filter((line) => line.productId)
                        .map((line) => ({
                            productId: line.productId,
                            quantity: line.quantity,
                            unitCost: line.unitCost || "0",
                        })),
                }),
            });
            setPurchases((current) => [created.purchase, ...current]);
            setForm({ supplierId: "", warehouseId: "", date: "", note: "" });
            setLines([{ ...emptyLine }]);
            setFormOpen(false);
        } catch (cause) {
            setFormError(cause instanceof ApiError ? cause.message : text.saveError);
        } finally {
            setSaving(false);
        }
    }

    return (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pb-20 space-y-6 text-start">
            <div>
                <h1 className="text-3xl font-bold flex items-center gap-3">
                    <ShoppingBag className="h-7 w-7 text-primary" />
                    {text.title}
                </h1>
                <p className="text-muted-foreground mt-1">{text.subtitle}</p>
            </div>

            <Card>
                <CardHeader className="flex flex-row items-center justify-between gap-3 flex-wrap">
                    <CardTitle className="text-lg">{text.count(purchases.length)}</CardTitle>
                    <div className="flex items-center gap-2">
                        <Button variant="outline" size="sm" onClick={() => void load()} className="gap-2">
                            <RefreshCw className="h-4 w-4" />
                            {text.refresh}
                        </Button>
                        <Button size="sm" onClick={() => setFormOpen((value) => !value)} className="gap-2">
                            <Plus className="h-4 w-4" />
                            {text.add}
                        </Button>
                    </div>
                </CardHeader>
                <CardContent className="space-y-4">
                    {formOpen ? (
                        <form onSubmit={submit} className="rounded-lg border p-4 space-y-3">
                            <div className="grid gap-3 sm:grid-cols-3">
                                <div className="space-y-1">
                                    <Label htmlFor="supplier">{text.supplier}</Label>
                                    <select
                                        id="supplier"
                                        className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                                        value={form.supplierId}
                                        onChange={(event) => setForm({ ...form, supplierId: event.target.value })}
                                        required
                                    >
                                        <option value="">{text.chooseSupplier}</option>
                                        {suppliers.map((supplier) => (
                                            <option key={supplier.id} value={supplier.id}>
                                                {supplier.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div className="space-y-1">
                                    <Label htmlFor="warehouse">{text.warehouse}</Label>
                                    <select
                                        id="warehouse"
                                        className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                                        value={form.warehouseId}
                                        onChange={(event) => setForm({ ...form, warehouseId: event.target.value })}
                                        required
                                    >
                                        <option value="">{text.chooseWarehouse}</option>
                                        {warehouses.map((warehouse) => (
                                            <option key={warehouse.id} value={warehouse.id}>
                                                {warehouse.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div className="space-y-1">
                                    <Label htmlFor="date">{text.date}</Label>
                                    <Input
                                        id="date"
                                        type="date"
                                        value={form.date}
                                        onChange={(event) => setForm({ ...form, date: event.target.value })}
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                {lines.map((line, index) => (
                                    <div key={index} className="grid gap-2 sm:grid-cols-[2fr_1fr_1fr_auto] items-end">
                                        <div className="space-y-1">
                                            <Label>{text.product}</Label>
                                            <select
                                                className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                                                value={line.productId}
                                                onChange={(event) =>
                                                    updateLine(index, {
                                                        productId: event.target.value,
                                                        unitCost:
                                                            line.unitCost ||
                                                            products.find((p) => p.id === event.target.value)?.price ||
                                                            "",
                                                    })
                                                }
                                                required
                                            >
                                                <option value="">{text.chooseProduct}</option>
                                                {products.map((product) => (
                                                    <option key={product.id} value={product.id}>
                                                        {product.name} ({product.sku})
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                        <div className="space-y-1">
                                            <Label>{text.quantity}</Label>
                                            <Input
                                                inputMode="decimal"
                                                value={line.quantity}
                                                onChange={(event) => updateLine(index, { quantity: event.target.value })}
                                                required
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <Label>{text.unitCost}</Label>
                                            <Input
                                                inputMode="decimal"
                                                value={line.unitCost}
                                                onChange={(event) => updateLine(index, { unitCost: event.target.value })}
                                                required
                                            />
                                        </div>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="sm"
                                            onClick={() =>
                                                setLines((current) =>
                                                    current.length === 1
                                                        ? [{ ...emptyLine }]
                                                        : current.filter((_, i) => i !== index),
                                                )
                                            }
                                            aria-label={text.remove}
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    </div>
                                ))}
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setLines((current) => [...current, { ...emptyLine }])}
                                >
                                    {text.addLine}
                                </Button>
                            </div>

                            <div className="space-y-1">
                                <Label htmlFor="note">{text.note}</Label>
                                <Input
                                    id="note"
                                    value={form.note}
                                    onChange={(event) => setForm({ ...form, note: event.target.value })}
                                />
                            </div>
                            <p className="text-xs text-muted-foreground">{text.stockNote}</p>
                            {formError ? <p className="text-sm text-destructive">{formError}</p> : null}
                            <div className="flex items-center gap-2">
                                <Button type="submit" disabled={saving}>
                                    {saving ? text.saving : text.save}
                                </Button>
                                <Button type="button" variant="ghost" onClick={() => setFormOpen(false)}>
                                    {text.cancel}
                                </Button>
                            </div>
                        </form>
                    ) : null}

                    {error ? (
                        <div className="rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm">
                            {error}
                        </div>
                    ) : null}

                    {loading ? (
                        <p className="text-sm text-muted-foreground">{text.loading}</p>
                    ) : purchases.length === 0 ? (
                        <p className="text-sm text-muted-foreground">{text.empty}</p>
                    ) : (
                        <ul className="divide-y rounded-lg border">
                            {purchases.map((row) => (
                                <li key={row.id} className="p-3 space-y-2">
                                    <div className="flex items-center justify-between gap-3">
                                        <div className="min-w-0">
                                            <p className={"font-medium truncate " + (row.voidedAt ? "line-through text-muted-foreground" : "")}>
                                                #{row.number} · {row.supplierName}
                                            </p>
                                            <p className="text-xs text-muted-foreground">
                                                {row.purchasedAt.slice(0, 10)}
                                                {row.note ? ` · ${row.note}` : ""}
                                            </p>
                                        </div>
                                        <div className="flex items-center gap-3 shrink-0">
                                            {row.voidedAt && (
                                                <span className="rounded-full bg-destructive/10 px-2 py-0.5 text-[11px] font-bold text-destructive">
                                                    {text.voided}
                                                </span>
                                            )}
                                            <span className="font-bold">{money(row.total)}</span>
                                            {!row.voidedAt && (
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    className="text-destructive"
                                                    onClick={() => {
                                                        setVoidingId(voidingId === row.id ? null : row.id);
                                                        setVoidReason("");
                                                    }}
                                                >
                                                    {text.void}
                                                </Button>
                                            )}
                                        </div>
                                    </div>
                                    {voidingId === row.id && !row.voidedAt && (
                                        <div className="rounded-lg border border-destructive/20 bg-destructive/5 p-3 space-y-2">
                                            <p className="text-xs text-muted-foreground">{text.voidHint}</p>
                                            <Input
                                                value={voidReason}
                                                onChange={(event) => setVoidReason(event.target.value)}
                                                placeholder={text.voidReason}
                                            />
                                            <div className="flex gap-2">
                                                <Button
                                                    size="sm"
                                                    variant="destructive"
                                                    disabled={busyVoid}
                                                    onClick={() => void voidPurchase(row)}
                                                >
                                                    {busyVoid ? text.voiding : text.voidConfirm}
                                                </Button>
                                                <Button size="sm" variant="ghost" onClick={() => setVoidingId(null)}>
                                                    {text.voidBack}
                                                </Button>
                                            </div>
                                        </div>
                                    )}
                                    {row.voidedAt && row.voidedReason && (
                                        <p className="text-xs text-muted-foreground">
                                            {text.voidReason}: {row.voidedReason}
                                        </p>
                                    )}
                                </li>
                            ))}
                        </ul>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
