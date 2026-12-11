"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { api } from "@/lib/api/v1";
import { useI18n } from "@/lib/i18n/context";
import { Skeleton } from "@/components/ui/skeleton";
import ReportsChartsClient from "./ReportsChartsClient";

type TopProduct = { name: string; sku: string; quantity: string; revenue: string };
type DayPoint = { date: string; revenue: string; expenses: string };

type Summary = {
    from: string;
    to: string;
    revenue: string;
    expenses: string;
    purchases: string;
    profit: string;
    sales: number;
    voided: number;
    cash: string;
    receivables: string;
    payables: string;
    topProducts: TopProduct[];
    daily: DayPoint[];
};

type Period = "month" | "last30" | "year";

const TEXT = {
    ar: {
        title: "التقارير",
        subtitle: "ما باعه المتجر وما صرفه في فترة، من نفس القيود التي تراها في المحاسبة.",
        retry: "حاول مرة أخرى",
        error: "تعذّر تحميل التقرير",
        month: "هذا الشهر",
        last30: "آخر ٣٠ يوم",
        year: "هذا العام",
        revenue: "الإيرادات",
        expenses: "المصروفات",
        profit: "ربح الفترة",
        purchases: "المشتريات",
        cash: "النقدية الآن",
        receivables: "عند العملاء",
        payables: "للموردين",
        sales: "عمليات البيع",
        voided: "منها ملغاة",
        from: "من",
        to: "إلى",
        top: "أكثر المنتجات بيعاً",
        top_empty: "لا مبيعات في هذه الفترة.",
        product: "المنتج",
        quantity: "الكمية",
        value: "قيمة البيع",
        daily: "يوم بيوم",
        chart: "الإيرادات اليومية",
        empty: "لا حركة في هذه الفترة.",
        note: "المبيعات الملغاة لا تُحسب هنا، لكن قيودها العكسية تبقى في اليومية، فالأرقام تظل متسقة.",
    },
    en: {
        title: "Reports",
        subtitle: "What the shop sold and spent over a period, from the same entries you see in accounting.",
        retry: "Try again",
        error: "Could not load the report",
        month: "This month",
        last30: "Last 30 days",
        year: "This year",
        revenue: "Revenue",
        expenses: "Expenses",
        profit: "Profit",
        purchases: "Purchases",
        cash: "Cash now",
        receivables: "Owed by customers",
        payables: "Owed to suppliers",
        sales: "Sales",
        voided: "cancelled",
        from: "From",
        to: "to",
        top: "Best-selling products",
        top_empty: "No sales in this period.",
        product: "Product",
        quantity: "Quantity",
        value: "Sold for",
        daily: "Day by day",
        chart: "Revenue by day",
        empty: "Nothing moved in this period.",
        note: "Cancelled sales are left out here, but their reversals stay in the journal, so the figures still add up.",
    },
};

function isoDate(date: Date) {
    return date.toISOString().slice(0, 10);
}

function rangeFor(period: Period): { from: string; to: string } {
    const today = new Date();
    if (period === "year") {
        return { from: `${today.getFullYear()}-01-01`, to: isoDate(today) };
    }
    if (period === "last30") {
        const start = new Date(today);
        start.setDate(start.getDate() - 29);
        return { from: isoDate(start), to: isoDate(today) };
    }
    return { from: `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-01`, to: isoDate(today) };
}

/** Money keeps its piasters on a report too. */
function money(value: string | number) {
    const shown = Number(value);
    return new Intl.NumberFormat("en-EG", {
        style: "currency",
        currency: "EGP",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(shown === 0 ? 0 : shown);
}

export default function ReportsPage() {
    const { locale } = useI18n();
    const text = TEXT[locale === "ar" ? "ar" : "en"];
    const [period, setPeriod] = useState<Period>("month");
    const [summary, setSummary] = useState<Summary | null>(null);
    const [error, setError] = useState<string | null>(null);

    const load = useCallback(async () => {
        setError(null);
        const { from, to } = rangeFor(period);
        try {
            setSummary(await api<Summary>(`/reports/summary?from=${from}&to=${to}`));
        } catch (e) {
            setError(e instanceof Error ? e.message : text.error);
        }
    }, [period, text.error]);

    useEffect(() => {
        load();
    }, [load]);

    const chartData = useMemo(
        () =>
            (summary?.daily ?? []).map((point) => ({
                name: point.date.slice(5),
                value: Number(point.revenue),
            })),
        [summary]
    );

    const periods: { key: Period; label: string }[] = [
        { key: "month", label: text.month },
        { key: "last30", label: text.last30 },
        { key: "year", label: text.year },
    ];

    return (
        <div className="space-y-8 animate-in fade-in duration-700 text-start pb-20 max-w-6xl mx-auto">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                    <h1 className="text-4xl md:text-5xl font-black tracking-tight text-foreground italic">{text.title}</h1>
                    <p className="text-muted-foreground mt-2 text-lg font-medium max-w-2xl">{text.subtitle}</p>
                </div>
                <div className="flex gap-2">
                    {periods.map((option) => (
                        <Button
                            key={option.key}
                            size="sm"
                            variant={period === option.key ? "default" : "outline"}
                            className="rounded-xl font-bold text-xs"
                            onClick={() => setPeriod(option.key)}
                        >
                            {option.label}
                        </Button>
                    ))}
                </div>
            </div>

            {error ? (
                <Card className="border-none shadow-xl bg-destructive/5 rounded-[2rem]">
                    <CardContent className="flex flex-wrap items-center justify-between gap-4 p-8">
                        <span className="font-bold text-destructive">{error}</span>
                        <Button variant="outline" className="rounded-xl font-black text-xs" onClick={load}>
                            {text.retry}
                        </Button>
                    </CardContent>
                </Card>
            ) : !summary ? (
                <Skeleton className="h-96 w-full rounded-[2rem]" />
            ) : (
                <>
                    <p className="text-sm font-bold text-muted-foreground">
                        {text.from} {summary.from} {text.to} {summary.to}
                    </p>

                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        {[
                            { label: text.revenue, value: summary.revenue },
                            { label: text.expenses, value: summary.expenses },
                            { label: text.profit, value: summary.profit },
                            { label: text.purchases, value: summary.purchases },
                        ].map((item) => (
                            <Card key={item.label} className="border-none shadow-xl bg-card/60 rounded-[1.5rem]">
                                <CardContent className="p-6">
                                    <div className="text-xs font-black text-muted-foreground uppercase tracking-widest">
                                        {item.label}
                                    </div>
                                    <div className="text-2xl font-black tabular-nums mt-2">{money(item.value)}</div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>

                    <div className="grid gap-4 sm:grid-cols-3">
                        {[
                            { label: text.cash, value: summary.cash },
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
                    </div>

                    <p className="text-sm font-bold text-muted-foreground">
                        {summary.sales} {text.sales}
                        {summary.voided > 0 ? ` · ${summary.voided} ${text.voided}` : ""}
                    </p>

                    {chartData.length > 0 && (
                        <Card className="border-none shadow-3xl bg-card/60 backdrop-blur-2xl rounded-[2rem] overflow-hidden">
                            <CardHeader className="border-b border-primary/5">
                                <CardTitle className="text-lg font-black">{text.chart}</CardTitle>
                            </CardHeader>
                            <CardContent className="p-6">
                                <ReportsChartsClient data={chartData} />
                            </CardContent>
                        </Card>
                    )}

                    <Card className="border-none shadow-3xl bg-card/60 backdrop-blur-2xl rounded-[2rem] overflow-hidden">
                        <CardHeader className="border-b border-primary/5">
                            <CardTitle className="text-lg font-black">{text.top}</CardTitle>
                        </CardHeader>
                        <CardContent className="p-0">
                            {summary.topProducts.length === 0 ? (
                                <div className="p-10 text-center font-bold text-muted-foreground">{text.top_empty}</div>
                            ) : (
                                <Table>
                                    <TableHeader>
                                        <TableRow className="border-primary/5">
                                            <TableHead className="text-start px-8 font-black text-xs uppercase tracking-widest text-muted-foreground">
                                                {text.product}
                                            </TableHead>
                                            <TableHead className="text-end font-black text-xs uppercase tracking-widest text-muted-foreground">
                                                {text.quantity}
                                            </TableHead>
                                            <TableHead className="text-end px-8 font-black text-xs uppercase tracking-widest text-muted-foreground">
                                                {text.value}
                                            </TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {summary.topProducts.map((product) => (
                                            <TableRow key={product.sku} className="border-primary/5">
                                                <TableCell className="px-8 font-bold">
                                                    {product.name}
                                                    <span className="text-xs text-muted-foreground font-mono ms-2">{product.sku}</span>
                                                </TableCell>
                                                <TableCell className="text-end tabular-nums font-bold">
                                                    {Number(product.quantity)}
                                                </TableCell>
                                                <TableCell className="text-end px-8 tabular-nums font-black">
                                                    {money(product.revenue)}
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            )}
                        </CardContent>
                    </Card>

                    <p className="text-sm font-bold text-muted-foreground">{text.note}</p>
                </>
            )}
        </div>
    );
}
