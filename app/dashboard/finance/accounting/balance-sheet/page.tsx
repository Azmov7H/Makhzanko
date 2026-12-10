"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { useI18n } from "@/lib/i18n/context";
import { api } from "@/lib/api/v1";
import { Skeleton } from "@/components/ui/skeleton";

type BalanceSheet = {
    assets: string;
    liabilities: string;
    equity: string;
    revenue: string;
    expenses: string;
    profit: string;
    balanced: boolean;
};

const TEXT = {
    ar: {
        title: "الميزانية العمومية",
        subtitle: "ما يملكه المتجر وما عليه، وربحه حتى الآن، كل ذلك من نفس القيود.",
        retry: "حاول مرة أخرى",
        error: "تعذّر تحميل الميزانية",
        assets: "الأصول",
        liabilities: "الخصوم",
        equity: "حقوق الملكية",
        revenue: "الإيرادات",
        expenses: "المصروفات",
        profit: "ربح الفترة",
        total: "الإجمالي",
        check: "الأصول = الخصوم + حقوق الملكية + الربح",
        ok: "الطرفان متساويان",
        bad: "الطرفان لا يتساويان، وهذه مشكلة في القيود نفسها",
        assets_hint: "ما في الصندوق، وما عند العملاء، وما على الموردين، وقيمة المخزون.",
        claims_hint: "ما عليك للموردين، ورأس المال، وما ربحه المتجر حتى الآن.",
        note: "كل رقم مقروء على طبيعة حسابه: الأصول والمصروفات بالمدين، والخصوم وحقوق الملكية والإيرادات بالدائن.",
    },
    en: {
        title: "Balance sheet",
        subtitle: "What the shop owns, what it owes, and what it has earned so far, all from the same entries.",
        retry: "Try again",
        error: "Could not load the balance sheet",
        assets: "Assets",
        liabilities: "Liabilities",
        equity: "Equity",
        revenue: "Revenue",
        expenses: "Expenses",
        profit: "Profit so far",
        total: "Total",
        check: "Assets = liabilities + equity + profit",
        ok: "Both sides agree",
        bad: "The two sides do not agree, which is a problem in the entries themselves",
        assets_hint: "Cash on hand, what customers owe, what suppliers owe you, and stock value.",
        claims_hint: "What you owe suppliers, the capital, and what the shop has earned so far.",
        note: "Every figure reads on its account's own side: assets and expenses as debit, liabilities, equity and revenue as credit.",
    },
};

/** Money in a ledger keeps its piasters: a 62.50 balance must not print as 63. */
function money(value: string | number) {
    const shown = Number(value);
    return new Intl.NumberFormat("en-EG", {
        style: "currency",
        currency: "EGP",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(shown === 0 ? 0 : shown);
}

export default function BalanceSheetPage() {
    const { locale } = useI18n();
    const text = TEXT[locale === "ar" ? "ar" : "en"];
    const [sheet, setSheet] = useState<BalanceSheet | null>(null);
    const [error, setError] = useState<string | null>(null);

    const load = useCallback(async () => {
        setError(null);
        try {
            setSheet(await api<BalanceSheet>("/balance-sheet"));
        } catch (e) {
            setError(e instanceof Error ? e.message : text.error);
        }
    }, [text.error]);

    useEffect(() => {
        load();
    }, [load]);

    if (!sheet) {
        if (!error) return <Skeleton className="h-96 w-full rounded-[2rem]" />;
        return (
            <div className="max-w-2xl mx-auto pt-16">
                <Card className="border-none shadow-xl bg-destructive/5 rounded-[2rem]">
                    <CardContent className="flex flex-wrap items-center justify-between gap-4 p-8">
                        <span className="font-bold text-destructive">{error}</span>
                        <Button variant="outline" className="rounded-xl font-black text-xs" onClick={load}>
                            {text.retry}
                        </Button>
                    </CardContent>
                </Card>
            </div>
        );
    }

    const claims = Number(sheet.liabilities) + Number(sheet.equity) + Number(sheet.profit);

    const rows = (items: { label: string; value: string | number; hint?: string }[]) => (
        <div className="divide-y divide-primary/5">
            {items.map((item) => (
                <div key={item.label} className="flex items-start justify-between gap-6 px-8 py-5">
                    <div>
                        <div className="font-bold">{item.label}</div>
                        {item.hint ? (
                            <div className="text-xs font-medium text-muted-foreground mt-1 max-w-xs">{item.hint}</div>
                        ) : null}
                    </div>
                    <div className="font-black tabular-nums text-lg whitespace-nowrap">{money(item.value)}</div>
                </div>
            ))}
        </div>
    );

    return (
        <div className="space-y-10 animate-in fade-in duration-700 text-start pb-20 max-w-5xl mx-auto">
            <div>
                <h1 className="text-5xl font-black tracking-tight text-foreground italic">{text.title}</h1>
                <p className="text-muted-foreground mt-3 text-lg font-medium max-w-2xl">{text.subtitle}</p>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
                <Card className="border-none shadow-3xl bg-card/60 backdrop-blur-2xl rounded-[2rem] overflow-hidden">
                    <CardContent className="p-0">
                        <div className="flex items-center justify-between px-8 py-5 border-b border-primary/5">
                            <h2 className="text-xl font-black">{text.assets}</h2>
                            <span className="text-2xl font-black tabular-nums text-primary">{money(sheet.assets)}</span>
                        </div>
                        {rows([{ label: text.assets, value: sheet.assets, hint: text.assets_hint }])}
                    </CardContent>
                </Card>

                <Card className="border-none shadow-3xl bg-card/60 backdrop-blur-2xl rounded-[2rem] overflow-hidden">
                    <CardContent className="p-0">
                        <div className="flex items-center justify-between px-8 py-5 border-b border-primary/5">
                            <h2 className="text-xl font-black">{text.liabilities} + {text.equity}</h2>
                            <span className="text-2xl font-black tabular-nums text-primary">{money(claims)}</span>
                        </div>
                        {rows([
                            { label: text.liabilities, value: sheet.liabilities, hint: text.claims_hint },
                            { label: text.equity, value: sheet.equity },
                            { label: text.profit, value: sheet.profit },
                        ])}
                    </CardContent>
                </Card>
            </div>

            <Card className="border-none shadow-3xl bg-card/60 backdrop-blur-2xl rounded-[2rem] overflow-hidden">
                <CardContent className="p-0">
                    <div className="flex items-center justify-between px-8 py-5 border-b border-primary/5">
                        <h2 className="text-xl font-black">{text.total}</h2>
                    </div>
                    {rows([
                        { label: text.assets, value: sheet.assets },
                        { label: `${text.liabilities} + ${text.equity} + ${text.profit}`, value: claims },
                    ])}
                </CardContent>
            </Card>

            <div
                className={
                    "flex items-center gap-3 rounded-[1.5rem] px-6 py-5 font-bold " +
                    (sheet.balanced ? "bg-emerald-500/10 text-emerald-700" : "bg-destructive/10 text-destructive")
                }
            >
                {sheet.balanced ? <CheckCircle2 className="h-5 w-5" /> : <AlertTriangle className="h-5 w-5" />}
                <div>
                    <div className="font-black">{sheet.balanced ? text.ok : text.bad}</div>
                    <div className="text-sm font-bold opacity-80">{text.check}</div>
                </div>
            </div>

            <p className="text-sm font-bold text-muted-foreground">{text.note}</p>
        </div>
    );
}
