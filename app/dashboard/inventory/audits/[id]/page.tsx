"use client";

import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useI18n } from "@/lib/i18n/context";
import { api, ApiError } from "@/lib/api/v1";
import { formatDate } from "@/lib/dates";

type CountLine = {
    id: string;
    productId: string;
    sku: string;
    name: string;
    expected: string;
    counted: string | null;
    difference: string | null;
    liveAtClose: string | null;
    adjustment: string | null;
};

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
    items: CountLine[];
};

const TEXT = {
    ar: {
        title: "جرد المخزن",
        back: "رجوع للجرد",
        product: "الصنف",
        expected: "رصيد الدفتر",
        counted: "العدّ الفعلي",
        difference: "الفرق",
        live: "الرصيد وقت الإغلاق",
        adjustment: "التسوية المكتوبة",
        save: "حفظ الأعداد",
        saving: "جارٍ الحفظ...",
        saved: "تم الحفظ.",
        close: "اعتماد الجرد",
        closing: "جارٍ الاعتماد...",
        closed: "معتمد",
        draft: "مسودة",
        closedNote: "الجرد معتمد. الأرصدة اتظبطت على العدّ الفعلي، والأرقام هنا ثابتة.",
        movedNote: "الرصيد اتحرك أثناء الجرد (بيع أو شراء أو تسوية)، فالتسوية المكتوبة اتحسبت على رصيد وقت الإغلاق مش على رصيد وقت الفتح. الاتنين مسجلين هنا.",
        draftNote: "الحفظ مسودة: مفيش حاجة بتتغير في المخزن لحد ما تعتمد الجرد.",
        confirmClose: "الاعتماد هيظبط أرصدة المخزن على الأعداد اللي كتبتها ويكتب حركة لكل فرق. تحب تكمل؟",
        mustCountAll: "اكتب العدّ لكل صنف قبل الاعتماد.",
        differences: "أصناف مختلفة",
        lines: "عدد الأصناف",
        empty: "الجرد ده مفيهوش أصناف، لأن المخزن مفيهوش أرصدة مسجّلة.",
        retry: "حاول مرة أخرى",
    },
    en: {
        title: "Inventory count",
        back: "Back to counts",
        product: "Product",
        expected: "Books",
        counted: "Counted",
        difference: "Difference",
        live: "At closing",
        adjustment: "Adjustment written",
        save: "Save the numbers",
        saving: "Saving...",
        saved: "Saved.",
        close: "Sign off the count",
        closing: "Signing off...",
        closed: "Signed off",
        draft: "Draft",
        closedNote: "This count is signed off. The shelves were set to what was counted, and these numbers no longer change.",
        movedNote: "Stock moved while the count was open (a sale, a purchase or an adjustment), so the adjustment written was measured against the shelf at closing, not at opening. Both numbers are kept here.",
        draftNote: "Saving is a draft: nothing in the warehouse changes until you sign the count off.",
        confirmClose: "Signing off sets the shelves to the numbers you counted and writes a movement for each difference. Continue?",
        mustCountAll: "Enter a count for every line before signing off.",
        differences: "Different",
        lines: "Products",
        empty: "This count has no lines because the warehouse has no recorded stock.",
        retry: "Try again",
    },
};

export default function AuditDetailPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params);
    const { locale } = useI18n();
    const text = TEXT[locale === "ar" ? "ar" : "en"];

    const [count, setCount] = useState<Count | null>(null);
    const [values, setValues] = useState<Record<string, string>>({});
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState<"save" | "close" | "">("");
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    const apply = useCallback((next: Count) => {
        setCount(next);
        const seeded: Record<string, string> = {};
        next.items.forEach((line) => {
            seeded[line.id] = line.counted ?? "";
        });
        setValues(seeded);
    }, []);

    const load = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            apply(await api<Count>(`/audits/${id}`));
        } catch (err) {
            setError(err instanceof ApiError ? err.message : String(err));
        } finally {
            setLoading(false);
        }
    }, [id, apply]);

    useEffect(() => {
        load();
    }, [load]);

    const save = async () => {
        if (!count) return;
        setError("");
        setNotice("");
        setBusy("save");
        try {
            const lines = count.items
                .filter((line) => values[line.id] !== undefined && values[line.id] !== "")
                .map((line) => ({ lineId: line.id, counted: values[line.id] }));
            apply(
                await api<Count>(`/audits/${count.id}/lines`, {
                    method: "PATCH",
                    body: JSON.stringify({ lines }),
                })
            );
            setNotice(text.saved);
        } catch (err) {
            setError(err instanceof ApiError ? err.message : String(err));
        } finally {
            setBusy("");
        }
    };

    const close = async () => {
        if (!count) return;
        setError("");
        setNotice("");
        if (count.items.some((line) => values[line.id] === undefined || values[line.id] === "")) {
            setError(text.mustCountAll);
            return;
        }
        if (!window.confirm(text.confirmClose)) return;
        setBusy("close");
        try {
            apply(
                await api<Count>(`/audits/${count.id}/close`, {
                    method: "POST",
                    body: JSON.stringify({}),
                })
            );
        } catch (err) {
            setError(err instanceof ApiError ? err.message : String(err));
        } finally {
            setBusy("");
        }
    };

    if (loading) {
        return (
            <div className="mx-auto max-w-5xl space-y-6 px-4 py-8">
                <Skeleton className="h-10 w-64" />
                <Skeleton className="h-72 w-full" />
            </div>
        );
    }

    if (error && !count) {
        return (
            <div className="mx-auto max-w-5xl px-4 py-8">
                <div className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
                    {error}
                    <Button variant="ghost" size="sm" className="ms-3" onClick={load}>
                        {text.retry}
                    </Button>
                </div>
            </div>
        );
    }

    if (!count) return null;

    const closed = Boolean(count.closedAt);
    const moved = count.items.some(
        (line) =>
            line.liveAtClose !== null &&
            line.expected !== null &&
            Number(line.liveAtClose) !== Number(line.expected)
    );

    return (
        <div className="mx-auto max-w-5xl space-y-6 px-4 py-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">{text.title}</h1>
                    <p className="text-muted-foreground mt-2">
                        {count.warehouseName} · {formatDate(count.countDate, locale)} ·{" "}
                        {closed ? text.closed : text.draft}
                    </p>
                </div>
                <Button asChild variant="outline">
                    <Link href="/dashboard/inventory/audits">{text.back}</Link>
                </Button>
            </div>

            {error ? (
                <div className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
                    {error}
                </div>
            ) : null}
            {notice ? (
                <div className="rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 text-sm">
                    {notice}
                </div>
            ) : null}

            <div className="rounded-xl border bg-muted/40 px-4 py-3 text-sm">
                <p>{closed ? text.closedNote : text.draftNote}</p>
                {closed && moved ? <p className="mt-2 text-muted-foreground">{text.movedNote}</p> : null}
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>
                        {text.lines}: {count.lines} · {text.differences}: {count.differences}
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    {count.items.length === 0 ? (
                        <p className="text-sm text-muted-foreground">{text.empty}</p>
                    ) : (
                        <div className="divide-y rounded-xl border">
                            <div className="hidden gap-3 px-4 py-2 text-xs text-muted-foreground sm:grid sm:grid-cols-6">
                                <span>{text.product}</span>
                                <span>{text.expected}</span>
                                <span>{text.counted}</span>
                                <span>{text.difference}</span>
                                {closed ? <span>{text.live}</span> : null}
                                {closed ? <span>{text.adjustment}</span> : null}
                            </div>
                            {count.items.map((line) => {
                                const typed = values[line.id] ?? "";
                                const difference =
                                    typed === "" ? null : Number(typed) - Number(line.expected);
                                return (
                                    <div
                                        key={line.id}
                                        className="grid gap-2 px-4 py-3 text-sm sm:grid-cols-6 sm:items-center"
                                    >
                                        <span>
                                            <span className="font-medium">{line.name}</span>
                                            <span className="text-muted-foreground"> · {line.sku}</span>
                                        </span>
                                        <span>{line.expected}</span>
                                        {closed ? (
                                            <>
                                                <span>{line.counted ?? "-"}</span>
                                                <span>{line.difference ?? "-"}</span>
                                                <span>{line.liveAtClose ?? "-"}</span>
                                                <span
                                                    className={
                                                        line.adjustment && Number(line.adjustment) !== 0
                                                            ? "font-semibold text-destructive"
                                                            : ""
                                                    }
                                                >
                                                    {line.adjustment ?? "-"}
                                                </span>
                                            </>
                                        ) : (
                                            <>
                                                <Input
                                                    type="number"
                                                    min="0"
                                                    step="0.001"
                                                    value={typed}
                                                    onChange={(event) =>
                                                        setValues((current) => ({
                                                            ...current,
                                                            [line.id]: event.target.value,
                                                        }))
                                                    }
                                                    placeholder="0"
                                                />
                                                <span
                                                    className={
                                                        difference !== null && difference !== 0
                                                            ? "font-semibold text-destructive"
                                                            : ""
                                                    }
                                                >
                                                    {difference === null ? "-" : difference}
                                                </span>
                                                <span />
                                                <span />
                                            </>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </CardContent>
            </Card>

            {!closed ? (
                <div className="flex gap-3">
                    <Button onClick={save} disabled={busy !== ""}>
                        {busy === "save" ? text.saving : text.save}
                    </Button>
                    <Button variant="outline" onClick={close} disabled={busy !== ""}>
                        {busy === "close" ? text.closing : text.close}
                    </Button>
                </div>
            ) : null}
        </div>
    );
}
