"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowLeft, Banknote, Package, Receipt, ShoppingCart, TrendingUp, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/lib/api/v1";
import { formatDateTime } from "@/lib/dates";
import { useI18n } from "@/lib/i18n/context";
import { Skeleton } from "@/components/ui/skeleton";

type Summary = {
    from: string;
    to: string;
    revenue: string;
    expenses: string;
    profit: string;
    sales: number;
    voided: number;
    cash: string;
    receivables: string;
    payables: string;
};

type Sale = {
    id: string;
    number: number;
    total: string;
    createdAt: string;
    voidedAt: string | null;
};

type Product = { id: string; sku: string; name: string };
type StockLevel = { warehouseId: string; productId: string; quantity: string };
type Warehouse = { id: string; name: string; code: string };

const TEXT = {
    ar: {
        greeting: "أهلاً",
        subtitle: "نظرة سريعة على المتجر: ما باع، وما صرف، وما في الصندوق، وما يحتاج انتباهك.",
        retry: "حاول مرة أخرى",
        error: "تعذّر تحميل لوحة التحكم",
        revenue: "إيرادات الشهر",
        expenses: "مصروفات الشهر",
        profit: "ربح الشهر",
        cash: "النقدية الآن",
        receivables: "عند العملاء",
        payables: "للموردين",
        sales_count: "عمليات بيع هذا الشهر",
        voided: "منها ملغاة",
        recent: "آخر المبيعات",
        no_sales: "لا مبيعات بعد. أول عملية بيع هتظهر هنا.",
        low: "منتجات نفدت من المخزن",
        low_empty: "كل المنتجات متوفرة.",
        new_sale: "بيع جديد",
        products: "المنتجات",
        sales: "المبيعات",
        reports: "التقارير",
        cancelled: "ملغاة",
        open: "عرض",
    },
    en: {
        greeting: "Welcome",
        subtitle: "A quick look at the shop: what it sold, what it spent, what is in the drawer, and what needs attention.",
        retry: "Try again",
        error: "Could not load the dashboard",
        revenue: "Revenue this month",
        expenses: "Expenses this month",
        profit: "Profit this month",
        cash: "Cash now",
        receivables: "Owed by customers",
        payables: "Owed to suppliers",
        sales_count: "Sales this month",
        voided: "cancelled",
        recent: "Recent sales",
        no_sales: "No sales yet. The first one appears here.",
        low: "Out of stock",
        low_empty: "Every product is in stock.",
        new_sale: "New sale",
        products: "Products",
        sales: "Sales",
        reports: "Reports",
        cancelled: "Cancelled",
        open: "Open",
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

function monthRange() {
    const today = new Date();
    const from = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-01`;
    return { from, to: today.toISOString().slice(0, 10) };
}

export default function DashboardPage() {
    const { locale } = useI18n();
    const text = TEXT[locale === "ar" ? "ar" : "en"];

    const [summary, setSummary] = useState<Summary | null>(null);
    const [sales, setSales] = useState<Sale[]>([]);
    const [low, setLow] = useState<{ name: string; sku: string; warehouse: string }[]>([]);
    const [error, setError] = useState<string | null>(null);

    const load = useCallback(async () => {
        setError(null);
        const { from, to } = monthRange();
        try {
            const [summaryRow, saleRows, products, stock, warehouses] = await Promise.all([
                api<Summary>(`/reports/summary?from=${from}&to=${to}`),
                api<Sale[]>("/sales"),
                api<Product[]>("/products"),
                api<StockLevel[]>("/stock"),
                api<Warehouse[]>("/warehouses"),
            ]);
            setSummary(summaryRow);
            setSales(saleRows.slice(0, 5));

            const productNames = new Map(products.map((product) => [product.id, product]));
            const warehouseNames = new Map(warehouses.map((warehouse) => [warehouse.id, warehouse.name]));
            setLow(
                stock
                    .filter((level) => Number(level.quantity) <= 0 && productNames.has(level.productId))
                    .map((level) => ({
                        name: productNames.get(level.productId)!.name,
                        sku: productNames.get(level.productId)!.sku,
                        warehouse: warehouseNames.get(level.warehouseId) ?? "",
                    }))
            );
        } catch (e) {
            setError(e instanceof Error ? e.message : text.error);
        }
    }, [text.error]);

    useEffect(() => {
        load();
    }, [load]);

    const quick = [
        { label: text.new_sale, href: "/dashboard/sales-flow/sales", icon: ShoppingCart },
        { label: text.products, href: "/dashboard/inventory/products", icon: Package },
        { label: text.sales, href: "/dashboard/sales-flow/sales", icon: Receipt },
        { label: text.reports, href: "/dashboard/finance/reports", icon: TrendingUp },
    ];

    if (!summary) {
        if (!error) {
            return (
                <div className="space-y-6">
                    <Skeleton className="h-16 w-1/2 rounded-2xl" />
                    <Skeleton className="h-64 w-full rounded-[2rem]" />
                </div>
            );
        }
        return (
            <Card className="border-none shadow-xl bg-destructive/5 rounded-[2rem] max-w-2xl">
                <CardContent className="flex flex-wrap items-center justify-between gap-4 p-8">
                    <span className="font-bold text-destructive">{error}</span>
                    <Button variant="outline" className="rounded-xl font-black text-xs" onClick={load}>
                        {text.retry}
                    </Button>
                </CardContent>
            </Card>
        );
    }

    return (
        <div className="space-y-8 text-start pb-10">
            <div>
                <h1 className="text-4xl md:text-5xl font-black tracking-tight text-foreground italic">
                    {text.greeting}
                </h1>
                <p className="text-muted-foreground mt-2 text-lg font-medium max-w-2xl">{text.subtitle}</p>
            </div>

            <div className="flex flex-wrap gap-3">
                {quick.map((item) => (
                    <Button key={item.label} asChild variant="outline" className="rounded-xl font-bold gap-2">
                        <Link href={item.href}>
                            <item.icon className="h-4 w-4" />
                            {item.label}
                        </Link>
                    </Button>
                ))}
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                    { label: text.revenue, value: summary.revenue, icon: TrendingUp },
                    { label: text.expenses, value: summary.expenses, icon: Receipt },
                    { label: text.profit, value: summary.profit, icon: Banknote },
                    { label: text.cash, value: summary.cash, icon: Wallet },
                ].map((item) => (
                    <Card key={item.label} className="border-none shadow-xl bg-card/60 rounded-[1.5rem]">
                        <CardContent className="p-6">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-black text-muted-foreground uppercase tracking-widest">
                                    {item.label}
                                </span>
                                <item.icon className="h-4 w-4 text-primary" />
                            </div>
                            <div className="text-2xl font-black tabular-nums mt-3">{money(item.value)}</div>
                        </CardContent>
                    </Card>
                ))}
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
                {[
                    { label: text.receivables, value: summary.receivables },
                    { label: text.payables, value: summary.payables },
                ].map((item) => (
                    <Card key={item.label} className="border-none shadow-xl bg-primary/5 rounded-[1.5rem]">
                        <CardContent className="p-6">
                            <div className="text-xs font-black text-muted-foreground uppercase tracking-widest">
                                {item.label}
                            </div>
                            <div className="text-xl font-black tabular-nums mt-2 text-primary">{money(item.value)}</div>
                        </CardContent>
                    </Card>
                ))}
                <Card className="border-none shadow-xl bg-card/60 rounded-[1.5rem]">
                    <CardContent className="p-6">
                        <div className="text-xs font-black text-muted-foreground uppercase tracking-widest">
                            {text.sales_count}
                        </div>
                        <div className="text-xl font-black tabular-nums mt-2">
                            {summary.sales}
                            {summary.voided > 0 && (
                                <span className="text-sm font-bold text-muted-foreground ms-2">
                                    ({summary.voided} {text.voided})
                                </span>
                            )}
                        </div>
                    </CardContent>
                </Card>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
                <Card className="border-none shadow-3xl bg-card/60 backdrop-blur-2xl rounded-[2rem] overflow-hidden">
                    <CardHeader className="border-b border-primary/5 flex flex-row items-center justify-between">
                        <CardTitle className="text-lg font-black">{text.recent}</CardTitle>
                        <Button asChild variant="ghost" size="sm" className="font-black text-xs gap-1">
                            <Link href="/dashboard/sales-flow/sales">
                                {text.open}
                                <ArrowLeft className="h-3 w-3" />
                            </Link>
                        </Button>
                    </CardHeader>
                    <CardContent className="p-0">
                        {sales.length === 0 ? (
                            <p className="p-8 font-bold text-muted-foreground">{text.no_sales}</p>
                        ) : (
                            <ul className="divide-y">
                                {sales.map((sale) => (
                                    <li key={sale.id} className="flex items-center justify-between px-6 py-4">
                                        <div>
                                            <p className={"font-bold " + (sale.voidedAt ? "line-through text-muted-foreground" : "")}>
                                                #{sale.number}
                                            </p>
                                            <p className="text-xs text-muted-foreground">
                                                {formatDateTime(sale.createdAt, locale)}
                                            </p>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            {sale.voidedAt && (
                                                <span className="rounded-full bg-destructive/10 px-2 py-0.5 text-[11px] font-bold text-destructive">
                                                    {text.cancelled}
                                                </span>
                                            )}
                                            <span className="font-black tabular-nums">{money(sale.total)}</span>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </CardContent>
                </Card>

                <Card className="border-none shadow-3xl bg-card/60 backdrop-blur-2xl rounded-[2rem] overflow-hidden">
                    <CardHeader className="border-b border-primary/5">
                        <CardTitle className="text-lg font-black flex items-center gap-2">
                            <AlertTriangle className="h-5 w-5 text-amber-500" />
                            {text.low}
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="p-0">
                        {low.length === 0 ? (
                            <p className="p-8 font-bold text-muted-foreground">{text.low_empty}</p>
                        ) : (
                            <ul className="divide-y">
                                {low.slice(0, 6).map((item) => (
                                    <li key={`${item.sku}-${item.warehouse}`} className="flex items-center justify-between px-6 py-4">
                                        <div>
                                            <p className="font-bold">{item.name}</p>
                                            <p className="text-xs text-muted-foreground font-mono">
                                                {item.sku} · {item.warehouse}
                                            </p>
                                        </div>
                                        <span className="text-sm font-black text-destructive">0</span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
