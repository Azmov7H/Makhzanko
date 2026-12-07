"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, Boxes, Plus, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useI18n } from "@/lib/i18n/context";
import { api, ApiError } from "@/lib/api/v1";

type Warehouse = { id: string; name: string; code: string };
type Product = { id: string; sku: string; name: string; unit: string; price: string };
type StockLevel = { warehouseId: string; productId: string; quantity: string };
type Movement = {
    id: string;
    warehouseId: string;
    productId: string;
    delta: string;
    reason: string;
    note: string | null;
};

const TEXT = {
    en: {
        title: "Stock",
        subtitle: "Move stock in and out. Every move stays in the ledger below.",
        warehouse: "Warehouse",
        product: "Product",
        quantity: "Quantity",
        reason: "Reason",
        stockIn: "Stock in",
        stockOut: "Stock out",
        working: "Working...",
        noWarehouse: "Create a warehouse first, so stock has somewhere to sit.",
        warehouseName: "Warehouse name",
        warehouseCode: "Code",
        addWarehouse: "Add warehouse",
        levels: "Current stock",
        ledger: "Recent movements",
        empty: "Nothing in stock yet.",
        noMoves: "No movements yet.",
        retry: "Try again",
        available: "available",
        needProducts: "Add a product first, then you can move stock.",
    },
    ar: {
        title: "المخزون",
        subtitle: "أدخل وأخرج المخزون. كل حركة محفوظة في السجل بالأسفل.",
        warehouse: "المخزن",
        product: "المنتج",
        quantity: "الكمية",
        reason: "السبب",
        stockIn: "إدخال",
        stockOut: "إخراج",
        working: "جارٍ التنفيذ...",
        noWarehouse: "أنشئ مخزناً أولاً ليكون للمخزون مكان.",
        warehouseName: "اسم المخزن",
        warehouseCode: "الكود",
        addWarehouse: "إضافة مخزن",
        levels: "المخزون الحالي",
        ledger: "آخر الحركات",
        empty: "لا يوجد مخزون بعد.",
        noMoves: "لا توجد حركات بعد.",
        retry: "حاول مرة أخرى",
        available: "متاح",
        needProducts: "أضف منتجاً أولاً لتتمكن من تحريك المخزون.",
    },
};

const selectClass =
    "h-10 w-full rounded-md border border-input bg-background px-3 text-sm";

export function StockManager() {
    const { locale } = useI18n();
    const text = TEXT[locale === "ar" ? "ar" : "en"];

    const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
    const [products, setProducts] = useState<Product[]>([]);
    const [levels, setLevels] = useState<StockLevel[]>([]);
    const [movements, setMovements] = useState<Movement[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const [warehouseId, setWarehouseId] = useState("");
    const [productId, setProductId] = useState("");
    const [quantity, setQuantity] = useState("");
    const [reason, setReason] = useState("delivery");
    const [busy, setBusy] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);
    const [warehouseForm, setWarehouseForm] = useState({ name: "", code: "" });

    const load = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const [warehouseRows, productRows, levelRows, movementRows] = await Promise.all([
                api<Warehouse[]>("/warehouses"),
                api<Product[]>("/products"),
                api<StockLevel[]>("/stock"),
                api<Movement[]>("/stock/movements"),
            ]);
            setWarehouses(warehouseRows);
            setProducts(productRows);
            setLevels(levelRows);
            setMovements(movementRows);
            setWarehouseId((current) => current || warehouseRows[0]?.id || "");
            setProductId((current) => current || productRows[0]?.id || "");
        } catch (cause) {
            setError(cause instanceof ApiError ? cause.message : "Could not load stock");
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

    const warehouseLabel = useMemo(() => {
        const map = new Map<string, string>();
        warehouses.forEach((warehouse) => map.set(warehouse.id, warehouse.name));
        return map;
    }, [warehouses]);

    async function createWarehouse(event: React.FormEvent) {
        event.preventDefault();
        setFormError(null);
        try {
            const created = await api<Warehouse>("/warehouses", {
                method: "POST",
                body: JSON.stringify(warehouseForm),
            });
            setWarehouses((current) => [...current, created]);
            setWarehouseId(created.id);
            setWarehouseForm({ name: "", code: "" });
        } catch (cause) {
            setFormError(cause instanceof ApiError ? cause.message : "Could not add the warehouse");
        }
    }

    async function move(direction: 1 | -1) {
        setBusy(true);
        setFormError(null);
        try {
            const amount = Math.abs(Number(quantity));
            if (!amount) {
                setFormError(text.quantity);
                return;
            }
            await api("/stock/movements", {
                method: "POST",
                body: JSON.stringify({
                    warehouseId,
                    productId,
                    delta: String(direction * amount),
                    reason,
                }),
            });
            setQuantity("");
            await load();
        } catch (cause) {
            setFormError(cause instanceof ApiError ? cause.message : "Could not move stock");
        } finally {
            setBusy(false);
        }
    }

    return (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pb-20 space-y-6 text-start">
            <div>
                <h1 className="text-3xl font-bold flex items-center gap-3">
                    <Boxes className="h-7 w-7 text-primary" />
                    {text.title}
                </h1>
                <p className="text-muted-foreground mt-1">{text.subtitle}</p>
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

            {!loading && warehouses.length === 0 && (
                <Card>
                    <CardHeader>
                        <CardTitle className="text-lg">{text.noWarehouse}</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={createWarehouse} className="grid gap-4 sm:grid-cols-3">
                            <div className="space-y-2">
                                <Label htmlFor="warehouse-name">{text.warehouseName}</Label>
                                <Input
                                    id="warehouse-name"
                                    value={warehouseForm.name}
                                    onChange={(event) =>
                                        setWarehouseForm({ ...warehouseForm, name: event.target.value })
                                    }
                                    required
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="warehouse-code">{text.warehouseCode}</Label>
                                <Input
                                    id="warehouse-code"
                                    value={warehouseForm.code}
                                    onChange={(event) =>
                                        setWarehouseForm({ ...warehouseForm, code: event.target.value })
                                    }
                                    required
                                />
                            </div>
                            <div className="flex items-end">
                                <Button type="submit" className="gap-2 w-full">
                                    <Plus className="h-4 w-4" />
                                    {text.addWarehouse}
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            )}

            {warehouses.length > 0 && products.length === 0 && (
                <Card>
                    <CardContent className="py-6 text-sm text-muted-foreground">{text.needProducts}</CardContent>
                </Card>
            )}

            {warehouses.length > 0 && products.length > 0 && (
                <Card>
                    <CardHeader>
                        <CardTitle className="text-lg">
                            {text.stockIn} / {text.stockOut}
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            <div className="space-y-2">
                                <Label htmlFor="move-warehouse">{text.warehouse}</Label>
                                <select
                                    id="move-warehouse"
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
                                <Label htmlFor="move-product">{text.product}</Label>
                                <select
                                    id="move-product"
                                    value={productId}
                                    onChange={(event) => setProductId(event.target.value)}
                                    className={selectClass}
                                >
                                    {products.map((product) => (
                                        <option key={product.id} value={product.id}>
                                            {product.name} ({product.sku})
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="move-quantity">{text.quantity}</Label>
                                <Input
                                    id="move-quantity"
                                    type="number"
                                    min="0"
                                    step="0.001"
                                    value={quantity}
                                    onChange={(event) => setQuantity(event.target.value)}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="move-reason">{text.reason}</Label>
                                <Input
                                    id="move-reason"
                                    value={reason}
                                    onChange={(event) => setReason(event.target.value)}
                                />
                            </div>
                            {formError && (
                                <p className="sm:col-span-2 lg:col-span-4 text-sm text-destructive">{formError}</p>
                            )}
                            <div className="sm:col-span-2 lg:col-span-4 flex flex-col sm:flex-row gap-3">
                                <Button type="button" disabled={busy} onClick={() => void move(1)} className="gap-2">
                                    <ArrowDownLeft className="h-4 w-4" />
                                    {busy ? text.working : text.stockIn}
                                </Button>
                                <Button
                                    type="button"
                                    variant="outline"
                                    disabled={busy}
                                    onClick={() => void move(-1)}
                                    className="gap-2"
                                >
                                    <ArrowUpRight className="h-4 w-4" />
                                    {text.stockOut}
                                </Button>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            )}

            <Card>
                <CardHeader>
                    <CardTitle className="text-lg">{text.levels}</CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                    {loading ? (
                        <div className="p-6 space-y-3">
                            {[0, 1, 2].map((row) => (
                                <div key={row} className="h-12 rounded-lg bg-muted animate-pulse" />
                            ))}
                        </div>
                    ) : levels.length === 0 ? (
                        <p className="p-6 text-sm text-muted-foreground">{text.empty}</p>
                    ) : (
                        <ul className="divide-y">
                            {levels.map((level) => (
                                <li
                                    key={`${level.warehouseId}-${level.productId}`}
                                    className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 px-6 py-4"
                                >
                                    <div>
                                        <p className="font-medium">
                                            {productLabel.get(level.productId) ?? level.productId}
                                        </p>
                                        <p className="text-xs text-muted-foreground">
                                            {warehouseLabel.get(level.warehouseId) ?? level.warehouseId}
                                        </p>
                                    </div>
                                    <span className="font-semibold tabular-nums">
                                        {level.quantity} {text.available}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    )}
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle className="text-lg">{text.ledger}</CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                    {movements.length === 0 ? (
                        <p className="p-6 text-sm text-muted-foreground">{text.noMoves}</p>
                    ) : (
                        <ul className="divide-y">
                            {movements.slice(0, 20).map((movement) => (
                                <li
                                    key={movement.id}
                                    className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 px-6 py-4"
                                >
                                    <div>
                                        <p className="font-medium">
                                            {productLabel.get(movement.productId) ?? movement.productId}
                                        </p>
                                        <p className="text-xs text-muted-foreground">
                                            {movement.reason}
                                            {movement.note ? ` - ${movement.note}` : ""}
                                        </p>
                                    </div>
                                    <span
                                        className={`font-semibold tabular-nums ${
                                            Number(movement.delta) < 0 ? "text-destructive" : "text-emerald-600"
                                        }`}
                                    >
                                        {Number(movement.delta) > 0 ? "+" : ""}
                                        {movement.delta}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
