"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Plus, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useI18n } from "@/lib/i18n/context";
import { api, ApiError } from "@/lib/api/v1";
import { formatDate } from "@/lib/dates";

type Count = {
    id: string;
    warehouseId: string;
    warehouseName: string;
    countDate: string;
    note: string | null;
    createdAt: string;
    closedAt: string | null;
    lines: number;
    differences: number;
};

const TEXT = {
    ar: {
        title: "الجرد",
        subtitle: "عدّ المخزن وقارنه بالرصيد المسجّل. العدّ مسودة لحد ما تعتمده.",
        newCount: "جرد جديد",
        refresh: "تحديث",
        warehouse: "المخزن",
        date: "التاريخ",
        lines: "عدد الأصناف",
        differences: "أصناف مختلفة",
        state: "الحالة",
        draft: "مسودة",
        closed: "معتمد",
        empty: "لا يوجد جرد بعد.",
        loading: "جارٍ التحميل...",
        retry: "حاول مرة أخرى",
        open: "فتح",
    },
    en: {
        title: "Inventory counts",
        subtitle: "Count the shelves against the books. A count is a draft until it is signed off.",
        newCount: "New count",
        refresh: "Refresh",
        warehouse: "Warehouse",
        date: "Date",
        lines: "Products",
        differences: "Different",
        state: "State",
        draft: "Draft",
        closed: "Signed off",
        empty: "No counts yet.",
        loading: "Loading...",
        retry: "Try again",
        open: "Open",
    },
};

export default function AuditsPage() {
    const { locale } = useI18n();
    const text = TEXT[locale === "ar" ? "ar" : "en"];

    const [counts, setCounts] = useState<Count[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const load = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            setCounts(await api<Count[]>("/audits"));
        } catch (err) {
            setError(err instanceof ApiError ? err.message : String(err));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        load();
    }, [load]);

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
                        <Link href="/dashboard/inventory/audits/new">
                            <Plus className="me-2 h-4 w-4" />
                            {text.newCount}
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
                    ) : counts.length === 0 ? (
                        <p className="text-sm text-muted-foreground">{text.empty}</p>
                    ) : (
                        <div className="divide-y rounded-xl border">
                            <div className="hidden gap-3 px-4 py-2 text-xs text-muted-foreground sm:grid sm:grid-cols-6">
                                <span>{text.warehouse}</span>
                                <span>{text.date}</span>
                                <span>{text.lines}</span>
                                <span>{text.differences}</span>
                                <span>{text.state}</span>
                                <span />
                            </div>
                            {counts.map((count) => (
                                <div
                                    key={count.id}
                                    className="grid gap-2 px-4 py-3 text-sm sm:grid-cols-6 sm:items-center"
                                >
                                    <span className="font-medium">{count.warehouseName}</span>
                                    <span>{formatDate(count.countDate, locale)}</span>
                                    <span>{count.lines}</span>
                                    <span className={count.differences > 0 ? "font-semibold text-destructive" : ""}>
                                        {count.differences}
                                    </span>
                                    <span>{count.closedAt ? text.closed : text.draft}</span>
                                    <Link
                                        href={`/dashboard/inventory/audits/${count.id}`}
                                        className="text-primary hover:underline"
                                    >
                                        {text.open}
                                    </Link>
                                </div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
