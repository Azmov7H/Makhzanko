"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useI18n } from "@/lib/i18n/context";
import { api, ApiError } from "@/lib/api/v1";
import { formatCurrency } from "@/lib/utils";
import { formatDate } from "@/lib/dates";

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

const TEXT = {
    ar: {
        title: "التحليلات",
        subtitle: "ما باعه المتجر وما صرفه خلال المدة المختارة.",
        from: "من",
        to: "إلى",
        apply: "عرض",
        loading: "جارٍ التحميل...",
        revenue: "المبيعات",
        profit: "المبيعات ناقص المصروفات",
        profitNote: "تكلفة البضاعة غير محسوبة.",
        expenses: "المصروفات",
        purchases: "المشتريات",
        cash: "النقدية في الدرج",
        receivables: "مستحق على العملاء",
        payables: "مستحق للموردين",
        salesCount: "عدد الفواتير",
        voidedCount: "فواتير ملغاة",
        daily: "المبيعات يومًا بيوم",
        top: "أكثر الأصناف بيعًا",
        product: "الصنف",
        quantity: "الكمية",
        revenueCol: "الإيراد",
        empty: "لا حركة في هذه المدة.",
        noTop: "لا أصناف مباعة في هذه المدة.",
        retry: "حاول مرة أخرى",
    },
    en: {
        title: "Analytics",
        subtitle: "What the shop sold and what it spent over the chosen range.",
        from: "From",
        to: "To",
        apply: "Show",
        loading: "Loading...",
        revenue: "Revenue",
        profit: "Sales minus expenses",
        profitNote: "Cost of goods is not counted.",
        expenses: "Expenses",
        purchases: "Purchases",
        cash: "Cash in hand",
        receivables: "Owed by customers",
        payables: "Owed to suppliers",
        salesCount: "Sales",
        voidedCount: "Cancelled",
        daily: "Sales day by day",
        top: "Best selling products",
        product: "Product",
        quantity: "Quantity",
        revenueCol: "Revenue",
        empty: "Nothing moved in this range.",
        noTop: "Nothing sold in this range.",
        retry: "Try again",
    },
};

function money(value: string | number) {
    return formatCurrency(typeof value === "number" ? value : Number(value || 0));
}

function isoDate(daysAgo: number) {
    const date = new Date();
    date.setDate(date.getDate() - daysAgo);
    return date.toISOString().slice(0, 10);
}

export default function AnalyticsPage() {
    const { locale } = useI18n();
    const text = TEXT[locale === "ar" ? "ar" : "en"];

    const [from, setFrom] = useState(isoDate(30));
    const [to, setTo] = useState(isoDate(0));
    const [summary, setSummary] = useState<Summary | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const load = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            const params = new URLSearchParams({ from, to });
            setSummary(await api<Summary>(`/reports/summary?${params.toString()}`));
        } catch (err) {
            setError(err instanceof ApiError ? err.message : String(err));
        } finally {
            setLoading(false);
        }
    }, [from, to]);

    useEffect(() => {
        load();
    }, [load]);

    const peak = useMemo(() => {
        if (!summary) return 0;
        return summary.daily.reduce(
            (max, point) => Math.max(max, Number(point.revenue), Number(point.expenses)),
            0
        );
    }, [summary]);

    const cards: { label: string; value: string; note?: string }[] = summary
        ? [
              { label: text.revenue, value: money(summary.revenue) },
              { label: text.profit, value: money(summary.profit), note: text.profitNote },
              { label: text.expenses, value: money(summary.expenses) },
              { label: text.purchases, value: money(summary.purchases) },
              { label: text.cash, value: money(summary.cash) },
              { label: text.receivables, value: money(summary.receivables) },
              { label: text.payables, value: money(summary.payables) },
              { label: text.salesCount, value: String(summary.sales) },
              { label: text.voidedCount, value: String(summary.voided) },
          ]
        : [];

    return (
        <div className="mx-auto max-w-6xl space-y-8 px-4 py-8">
            <div>
                <h1 className="text-3xl font-bold tracking-tight">{text.title}</h1>
                <p className="text-muted-foreground mt-2">{text.subtitle}</p>
            </div>

            <Card>
                <CardContent className="flex flex-wrap items-end gap-4 pt-6">
                    <div className="space-y-2">
                        <Label>{text.from}</Label>
                        <Input type="date" value={from} onChange={(event) => setFrom(event.target.value)} />
                    </div>
                    <div className="space-y-2">
                        <Label>{text.to}</Label>
                        <Input type="date" value={to} onChange={(event) => setTo(event.target.value)} />
                    </div>
                    <Button onClick={load} disabled={loading}>
                        {text.apply}
                    </Button>
                </CardContent>
            </Card>

            {error ? (
                <div className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
                    {error}
                    <Button variant="ghost" size="sm" className="ms-3" onClick={load}>
                        {text.retry}
                    </Button>
                </div>
            ) : null}

            {loading && !summary ? (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {[0, 1, 2, 3, 4, 5].map((key) => (
                        <Skeleton key={key} className="h-24 rounded-xl" />
                    ))}
                </div>
            ) : summary ? (
                <>
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {cards.map((card) => (
                            <Card key={card.label}>
                                <CardContent className="pt-6">
                                    <p className="text-sm text-muted-foreground">{card.label}</p>
                                    <p className="mt-1 text-2xl font-semibold">{card.value}</p>
                                    {card.note ? (
                                        <p className="text-muted-foreground mt-1 text-xs">{card.note}</p>
                                    ) : null}
                                </CardContent>
                            </Card>
                        ))}
                    </div>

                    <Card>
                        <CardHeader>
                            <CardTitle>{text.daily}</CardTitle>
                        </CardHeader>
                        <CardContent>
                            {summary.daily.length === 0 ? (
                                <p className="text-sm text-muted-foreground">{text.empty}</p>
                            ) : (
                                <div className="space-y-2">
                                    {summary.daily.map((point) => {
                                        const revenue = Number(point.revenue);
                                        const expenses = Number(point.expenses);
                                        const width = peak > 0 ? (revenue / peak) * 100 : 0;
                                        const expenseWidth = peak > 0 ? (expenses / peak) * 100 : 0;
                                        return (
                                            <div key={point.date} className="flex items-center gap-3 text-sm">
                                                <span className="w-28 shrink-0 text-muted-foreground">
                                                    {formatDate(point.date, locale)}
                                                </span>
                                                <div className="flex-1 space-y-1">
                                                    <div className="h-3 rounded bg-primary/80" style={{ width: `${width}%` }} />
                                                    <div className="h-2 rounded bg-destructive/50" style={{ width: `${expenseWidth}%` }} />
                                                </div>
                                                <span className="w-28 shrink-0 text-end font-medium">
                                                    {money(revenue)}
                                                </span>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>{text.top}</CardTitle>
                        </CardHeader>
                        <CardContent>
                            {summary.topProducts.length === 0 ? (
                                <p className="text-sm text-muted-foreground">{text.noTop}</p>
                            ) : (
                                <div className="divide-y rounded-xl border">
                                    <div className="hidden gap-3 px-4 py-2 text-xs text-muted-foreground sm:grid sm:grid-cols-4">
                                        <span>{text.product}</span>
                                        <span>SKU</span>
                                        <span>{text.quantity}</span>
                                        <span>{text.revenueCol}</span>
                                    </div>
                                    {summary.topProducts.map((product) => (
                                        <div
                                            key={product.sku}
                                            className="grid gap-2 px-4 py-3 text-sm sm:grid-cols-4"
                                        >
                                            <span className="font-medium">{product.name}</span>
                                            <span className="text-muted-foreground">{product.sku}</span>
                                            <span>{product.quantity}</span>
                                            <span className="font-semibold">{money(product.revenue)}</span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </>
            ) : null}
        </div>
    );
}
