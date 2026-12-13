"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus, Receipt, RefreshCw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useI18n } from "@/lib/i18n/context";
import { api, ApiError } from "@/lib/api/v1";
import { formatDateTime } from "@/lib/dates";

type Warehouse = { id: string; name: string; code: string };
type Product = { id: string; sku: string; name: string; unit: string; price: string };
type Customer = { id: string; name: string; phone: string | null };
type Sale = {
    id: string;
    number: number;
    customerId: string | null;
    warehouseId: string;
    total: string;
    note: string | null;
    createdAt: string;
    voidedAt: string | null;
    voidedReason: string | null;
    returnedTotal: string;
};
type SaleItem = {
    id: string;
    productId: string;
    quantity: string;
    unitPrice: string;
    lineTotal: string;
};
type SaleDetail = Sale & { items: SaleItem[] };
type Line = { productId: string; quantity: string; price: string };

const TEXT = {
    en: {
        title: "Sales",
        subtitle: "Sell out of a warehouse. Each sale takes stock down and is kept in the ledger.",
        returned: "Returned",
        newSale: "New sale",
        warehouse: "Warehouse",
        customer: "Customer",
        noCustomer: "Walk-in (no customer)",
        product: "Product",
        quantity: "Quantity",
        price: "Unit price",
        lineTotal: "Line total",
        addLine: "Add another product",
        total: "Total",
        save: "Record the sale",
        saving: "Recording...",
        cancel: "Cancel",
        recent: "Recent sales",
        empty: "No sales yet.",
        emptyItems: "This sale has no items.",
        view: "Items",
        hide: "Hide",
        loading: "Loading...",
        retry: "Try again",
        needSetup: "Add a warehouse and a product first, then you can sell.",
        count: (n: number) => `${n} sale${n === 1 ? "" : "s"}`,
        void: "Cancel this sale",
        voidHint: "The sale stays in the record and its reversal is posted. Stock comes back.",
        voidReason: "Reason (optional)",
        voidConfirm: "Cancel the sale",
        voidBack: "Keep it",
        voided: "Cancelled",
        voiding: "Cancelling...",
    },
    ar: {
        title: "المبيعات",
        returned: "مرتجع",
        subtitle: "بيع من المخزن. كل عملية تخصم من المخزون وتُحفظ في السجل.",
        newSale: "عملية بيع جديدة",
        warehouse: "المخزن",
        customer: "العميل",
        noCustomer: "بدون عميل",
        product: "المنتج",
        quantity: "الكمية",
        price: "سعر الوحدة",
        lineTotal: "إجمالي السطر",
        addLine: "إضافة منتج آخر",
        total: "الإجمالي",
        save: "تسجيل البيع",
        saving: "جارٍ التسجيل...",
        cancel: "إلغاء",
        recent: "آخر المبيعات",
        empty: "لا توجد مبيعات بعد.",
        emptyItems: "لا توجد أصناف في هذه العملية.",
        view: "الأصناف",
        hide: "إخفاء",
        loading: "جارٍ التحميل...",
        retry: "حاول مرة أخرى",
        needSetup: "أضف مخزناً ومنتجاً أولاً لتتمكن من البيع.",
        count: (n: number) => `${n} عملية`,
        void: "إلغاء العملية",
        voidHint: "العملية تفضل في السجل ويُسجَّل قيد عكسي لها، والبضاعة ترجع للمخزن.",
        voidReason: "سبب الإلغاء (اختياري)",
        voidConfirm: "إلغاء العملية",
        voidBack: "سيبها زي ما هي",
        voided: "ملغاة",
        voiding: "جارٍ الإلغاء...",
    },
};

const selectClass =
    "h-10 w-full rounded-md border border-input bg-background px-3 text-sm";

function money(value: number) {
    return value.toFixed(2);
}

export function SalesManager() {
    const { locale } = useI18n();
    const text = TEXT[locale === "ar" ? "ar" : "en"];

    const [sales, setSales] = useState<Sale[]>([]);
    const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
    const [products, setProducts] = useState<Product[]>([]);
    const [customers, setCustomers] = useState<Customer[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const [formOpen, setFormOpen] = useState(false);
    const [warehouseId, setWarehouseId] = useState("");
    const [customerId, setCustomerId] = useState("");
    const [lines, setLines] = useState<Line[]>([{ productId: "", quantity: "1", price: "" }]);
    const [saving, setSaving] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);
    const [openSale, setOpenSale] = useState<SaleDetail | null>(null);
    const [voidingId, setVoidingId] = useState<string | null>(null);
    const [voidReason, setVoidReason] = useState("");
    const [busyVoid, setBusyVoid] = useState(false);

    const load = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const [saleRows, warehouseRows, productRows, customerRows] = await Promise.all([
                api<Sale[]>("/sales"),
                api<Warehouse[]>("/warehouses"),
                api<Product[]>("/products"),
                api<Customer[]>("/customers"),
            ]);
            setSales(saleRows);
            setWarehouses(warehouseRows);
            setProducts(productRows);
            setCustomers(customerRows);
            setWarehouseId((current) => current || warehouseRows[0]?.id || "");
            setLines((current) => {
                if (current[0]?.productId || productRows.length === 0) return current;
                return [{ productId: productRows[0].id, quantity: "1", price: productRows[0].price }];
            });
        } catch (cause) {
            setError(cause instanceof ApiError ? cause.message : "Could not load sales");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void load();
    }, [load]);

    const productLabel = useMemo(() => {
        const map = new Map<string, string>();
        products.forEach((product) => map.set(product.id, `${product.name} (${product.sku})`));
        return map;
    }, [products]);

    const customerLabel = useMemo(() => {
        const map = new Map<string, string>();
        customers.forEach((customer) => map.set(customer.id, customer.name));
        return map;
    }, [customers]);

    const total = lines.reduce((sum, line) => {
        const quantity = Number(line.quantity) || 0;
        const price = Number(line.price) || 0;
        return sum + quantity * price;
    }, 0);

    function setLine(index: number, patch: Partial<Line>) {
        setLines((current) =>
            current.map((line, position) => (position === index ? { ...line, ...patch } : line))
        );
    }

    function chooseProduct(index: number, productId: string) {
        const product = products.find((row) => row.id === productId);
        setLine(index, { productId, price: product ? product.price : "" });
    }

    async function submit(event: React.FormEvent) {
        event.preventDefault();
        setSaving(true);
        setFormError(null);
        try {
            const items = lines
                .filter((line) => line.productId && Number(line.quantity) > 0)
                .map((line) => ({
                    productId: line.productId,
                    quantity: line.quantity,
                    unitPrice: line.price === "" ? undefined : line.price,
                }));
            if (items.length === 0) {
                setFormError(text.product);
                return;
            }

            const created = await api<SaleDetail>("/sales", {
                method: "POST",
                body: JSON.stringify({
                    warehouseId,
                    customerId: customerId || undefined,
                    items,
                }),
            });

            setSales((current) => [created, ...current]);
            setLines([{ productId: products[0]?.id ?? "", quantity: "1", price: products[0]?.price ?? "" }]);
            setCustomerId("");
            setFormOpen(false);
        } catch (cause) {
            setFormError(cause instanceof ApiError ? cause.message : "Could not record the sale");
        } finally {
            setSaving(false);
        }
    }

    async function voidSale(sale: Sale) {
        setBusyVoid(true);
        setError(null);
        try {
            const cancelled = await api<Sale>(`/sales/${sale.id}/void`, {
                method: "POST",
                body: JSON.stringify({ reason: voidReason.trim() || undefined }),
            });
            setSales((current) => current.map((row) => (row.id === sale.id ? { ...row, ...cancelled } : row)));
            setVoidingId(null);
            setVoidReason("");
        } catch (cause) {
            setError(cause instanceof ApiError ? cause.message : text.void);
        } finally {
            setBusyVoid(false);
        }
    }

    async function toggleSale(sale: Sale) {
        if (openSale?.id === sale.id) {
            setOpenSale(null);
            return;
        }
        try {
            setOpenSale(await api<SaleDetail>(`/sales/${sale.id}`));
        } catch (cause) {
            setError(cause instanceof ApiError ? cause.message : "Could not load the sale");
        }
    }

    const canSell = warehouses.length > 0 && products.length > 0;

    return (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pb-20 space-y-6 text-start">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold flex items-center gap-3">
                        <Receipt className="h-7 w-7 text-primary" />
                        {text.title}
                    </h1>
                    <p className="text-muted-foreground mt-1">{text.subtitle}</p>
                </div>
                <Button
                    onClick={() => setFormOpen((open) => !open)}
                    className="gap-2"
                    disabled={!canSell}
                >
                    <Plus className="h-4 w-4" />
                    {text.newSale}
                </Button>
            </div>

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

            {!loading && !canSell && (
                <Card>
                    <CardContent className="py-6 text-sm text-muted-foreground">{text.needSetup}</CardContent>
                </Card>
            )}

            {formOpen && canSell && (
                <Card>
                    <CardHeader>
                        <CardTitle className="text-lg">{text.newSale}</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={submit} className="space-y-4">
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-2">
                                    <Label htmlFor="sale-warehouse">{text.warehouse}</Label>
                                    <select
                                        id="sale-warehouse"
                                        value={warehouseId}
                                        onChange={(event) => setWarehouseId(event.target.value)}
                                        className={selectClass}
                                    >
                                        {warehouses.map((warehouse) => (
                                            <option key={warehouse.id} value={warehouse.id}>
                                                {warehouse.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="sale-customer">{text.customer}</Label>
                                    <select
                                        id="sale-customer"
                                        value={customerId}
                                        onChange={(event) => setCustomerId(event.target.value)}
                                        className={selectClass}
                                    >
                                        <option value="">{text.noCustomer}</option>
                                        {customers.map((customer) => (
                                            <option key={customer.id} value={customer.id}>
                                                {customer.name}
                                                {customer.phone ? ` - ${customer.phone}` : ""}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="space-y-3">
                                {lines.map((line, index) => (
                                    <div key={index} className="grid gap-3 sm:grid-cols-[2fr_1fr_1fr_auto] items-end">
                                        <div className="space-y-1">
                                            <Label>{text.product}</Label>
                                            <select
                                                value={line.productId}
                                                onChange={(event) => chooseProduct(index, event.target.value)}
                                                className={selectClass}
                                            >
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
                                                type="number"
                                                min="0"
                                                step="0.001"
                                                value={line.quantity}
                                                onChange={(event) => setLine(index, { quantity: event.target.value })}
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <Label>{text.price}</Label>
                                            <Input
                                                type="number"
                                                min="0"
                                                step="0.01"
                                                value={line.price}
                                                onChange={(event) => setLine(index, { price: event.target.value })}
                                            />
                                        </div>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            onClick={() =>
                                                setLines((current) =>
                                                    current.length === 1
                                                        ? current
                                                        : current.filter((_, position) => position !== index)
                                                )
                                            }
                                            aria-label={text.cancel}
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    </div>
                                ))}
                                <Button
                                    type="button"
                                    variant="outline"
                                    className="gap-2"
                                    onClick={() =>
                                        setLines((current) => [
                                            ...current,
                                            {
                                                productId: products[0]?.id ?? "",
                                                quantity: "1",
                                                price: products[0]?.price ?? "",
                                            },
                                        ])
                                    }
                                >
                                    <Plus className="h-4 w-4" />
                                    {text.addLine}
                                </Button>
                            </div>

                            <div className="flex items-center justify-between border-t pt-4">
                                <span className="text-sm text-muted-foreground">{text.total}</span>
                                <span className="text-xl font-bold tabular-nums">{money(total)}</span>
                            </div>

                            {formError && <p className="text-sm text-destructive">{formError}</p>}

                            <div className="flex gap-3">
                                <Button type="submit" disabled={saving}>
                                    {saving ? text.saving : text.save}
                                </Button>
                                <Button type="button" variant="ghost" onClick={() => setFormOpen(false)}>
                                    {text.cancel}
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            )}

            <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle className="text-lg">{text.recent}</CardTitle>
                    <span className="text-sm text-muted-foreground">{text.count(sales.length)}</span>
                </CardHeader>
                <CardContent className="p-0">
                    {loading ? (
                        <div className="p-6 space-y-3">
                            {[0, 1, 2].map((row) => (
                                <div key={row} className="h-12 rounded-lg bg-muted animate-pulse" />
                            ))}
                            <p className="text-sm text-muted-foreground">{text.loading}</p>
                        </div>
                    ) : sales.length === 0 ? (
                        <p className="p-6 text-sm text-muted-foreground">{text.empty}</p>
                    ) : (
                        <ul className="divide-y">
                            {sales.map((sale) => (
                                <li key={sale.id} className="px-6 py-4">
                                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                                        <div>
                                            <p className="font-medium">#{sale.number}</p>
                                            <p className="text-xs text-muted-foreground">
                                                {formatDateTime(sale.createdAt, locale)}
                                                {sale.customerId
                                                    ? ` · ${customerLabel.get(sale.customerId) ?? ""}`
                                                    : ""}
                                            </p>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            {sale.voidedAt && (
                                                <span className="rounded-full bg-destructive/10 px-2 py-0.5 text-[11px] font-bold text-destructive">
                                                    {text.voided}
                                                </span>
                                            )}
                                            <span
                                                className={
                                                    "font-semibold tabular-nums " +
                                                    (sale.voidedAt ? "line-through text-muted-foreground" : "")
                                                }
                                            >
                                                {sale.total}
                                            </span>
                                            {Number(sale.returnedTotal ?? 0) > 0 ? (
                                                <span className="text-xs text-destructive">
                                                    {text.returned}: {money(Number(sale.returnedTotal))}
                                                </span>
                                            ) : null}
                                            <Button variant="ghost" size="sm" onClick={() => void toggleSale(sale)}>
                                                {openSale?.id === sale.id ? text.hide : text.view}
                                            </Button>
                                            {!sale.voidedAt && (
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    className="text-destructive"
                                                    onClick={() => {
                                                        setVoidingId(voidingId === sale.id ? null : sale.id);
                                                        setVoidReason("");
                                                    }}
                                                >
                                                    {text.void}
                                                </Button>
                                            )}
                                        </div>
                                    </div>
                                    {voidingId === sale.id && !sale.voidedAt && (
                                        <div className="mt-3 rounded-lg border border-destructive/20 bg-destructive/5 p-3 space-y-2">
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
                                                    onClick={() => void voidSale(sale)}
                                                >
                                                    {busyVoid ? text.voiding : text.voidConfirm}
                                                </Button>
                                                <Button size="sm" variant="ghost" onClick={() => setVoidingId(null)}>
                                                    {text.voidBack}
                                                </Button>
                                            </div>
                                        </div>
                                    )}
                                    {sale.voidedAt && sale.voidedReason && (
                                        <p className="mt-2 text-xs text-muted-foreground">
                                            {text.voidReason}: {sale.voidedReason}
                                        </p>
                                    )}
                                    {openSale?.id === sale.id && (
                                        <div className="mt-3 rounded-lg bg-muted/50 p-3 text-sm">
                                            {openSale.items.length === 0 ? (
                                                <p className="text-muted-foreground">{text.emptyItems}</p>
                                            ) : (
                                                <ul className="space-y-1">
                                                    {openSale.items.map((item) => (
                                                        <li
                                                            key={item.id}
                                                            className="flex items-center justify-between gap-2"
                                                        >
                                                            <span>
                                                                {productLabel.get(item.productId) ?? item.productId}
                                                            </span>
                                                            <span className="tabular-nums text-muted-foreground">
                                                                {item.quantity} × {item.unitPrice} = {item.lineTotal}
                                                            </span>
                                                        </li>
                                                    ))}
                                                </ul>
                                            )}
                                        </div>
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
