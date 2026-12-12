"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Plus, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useI18n } from "@/lib/i18n/context";
import { api, ApiError } from "@/lib/api/v1";
import { formatCurrency } from "@/lib/utils";
import { formatDate } from "@/lib/dates";

type SaleReturn = {
    id: string;
    number: number;
    saleId: string;
    total: string;
    credited: string;
    cash: string;
    method: string;
    reason: string | null;
    createdAt: string;
};

type Sale = { id: string; number: number };

const TEXT = {
    ar: {
        title: "المرتجعات",
        subtitle: "كل ما رجع من بيع، وكيف تمت تسويته.",
        newReturn: "تسجيل مرتجع",
        refresh: "تحديث",
        number: "رقم المرتجع",
        sale: "الفاتورة",
        date: "التاريخ",
        total: "الإجمالي",
        method: "التسوية",
        credit: "خصم من المديونية",
        cash: "نقدي",
        reason: "السبب",
        empty: "لا توجد مرتجعات بعد.",
        loading: "جارٍ التحميل...",
        retry: "حاول مرة أخرى",
    },
    en: {
        title: "Returns",
        subtitle: "Everything that came back from a sale, and how it was settled.",
        newReturn: "Record a return",
        refresh: "Refresh",
        number: "Return",
        sale: "Sale",
        date: "Date",
        total: "Total",
        method: "Settled",
        credit: "Against debt",
        cash: "Cash",
        reason: "Reason",
        empty: "No returns yet.",
        loading: "Loading...",
        retry: "Try again",
    },
};

function money(value: string) {
    return formatCurrency(Number(value || 0));
}

export function ReturnsManager() {
    const { locale } = useI18n();
    const text = TEXT[locale === "ar" ? "ar" : "en"];

    const [returns, setReturns] = useState<SaleReturn[]>([]);
    const [sales, setSales] = useState<Sale[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const load = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            const [rows, saleRows] = await Promise.all([
                api<SaleReturn[]>("/returns"),
                api<Sale[]>("/sales"),
            ]);
            setReturns(rows);
            setSales(saleRows);
        } catch (err) {
            setError(err instanceof ApiError ? err.message : String(err));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    const saleNumbers = useMemo(() => {
        const map = new Map<string, number>();
        sales.forEach((sale) => map.set(sale.id, sale.number));
        return map;
    }, [sales]);

    return (
        <div className="mx-auto max-w-6xl space-y-8 px-4 py-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">{text.title}</h1>
                    <p className="text-muted-foreground mt-2">{text.subtitle}</p>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" onClick={load} disabled={loading}>
                        <RefreshCw className="me-2 h-4 w-4" />
                        {text.refresh}
                    </Button>
                    <Button asChild>
                        <Link href="/dashboard/sales-flow/returns/new">
                            <Plus className="me-2 h-4 w-4" />
                            {text.newReturn}
                        </Link>
                    </Button>
                </div>
            </div>

            {error ? (
                <div className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
                    {error}
                    <Button variant="ghost" size="sm" className="ms-3" onClick={load}>
                        {text.retry}
                    </Button>
                </div>
            ) : null}

            <Card>
                <CardHeader>
                    <CardTitle>{text.title}</CardTitle>
                </CardHeader>
                <CardContent>
                    {loading ? (
                        <p className="text-sm text-muted-foreground">{text.loading}</p>
                    ) : returns.length === 0 ? (
                        <p className="text-sm text-muted-foreground">{text.empty}</p>
                    ) : (
                        <div className="divide-y rounded-xl border">
                            <div className="hidden gap-3 px-4 py-2 text-xs text-muted-foreground sm:grid sm:grid-cols-6">
                                <span>{text.number}</span>
                                <span>{text.sale}</span>
                                <span>{text.date}</span>
                                <span>{text.total}</span>
                                <span>{text.method}</span>
                                <span>{text.reason}</span>
                            </div>
                            {returns.map((row) => (
                                <div
                                    key={row.id}
                                    className="grid gap-2 px-4 py-3 text-sm sm:grid-cols-6 sm:items-center"
                                >
                                    <span className="font-semibold">#{row.number}</span>
                                    <Link
                                        href={`/dashboard/sales-flow/invoices/${row.saleId}`}
                                        className="text-primary hover:underline"
                                    >
                                        #{saleNumbers.get(row.saleId) ?? "—"}
                                    </Link>
                                    <span>{formatDate(row.createdAt, locale)}</span>
                                    <span className="font-semibold">{money(row.total)}</span>
                                    <span>
                                        {row.method === "credit" ? text.credit : text.cash}
                                        {Number(row.credited) > 0 && Number(row.cash) > 0 ? (
                                            <span className="text-xs text-muted-foreground">
                                                {" "}
                                                ({money(row.credited)} + {money(row.cash)})
                                            </span>
                                        ) : null}
                                    </span>
                                    <span className="text-muted-foreground">{row.reason ?? "—"}</span>
                                </div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
