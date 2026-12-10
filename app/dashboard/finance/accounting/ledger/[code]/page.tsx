"use client";

import { useCallback, useEffect, useState, use } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { ArrowRight, Calculator, Landmark, TrendingDown, TrendingUp, Wallet } from "lucide-react";
import { useI18n } from "@/lib/i18n/context";
import { api } from "@/lib/api/v1";
import { Skeleton } from "@/components/ui/skeleton";

type Kind = "asset" | "liability" | "equity" | "revenue" | "expense";

type LedgerLine = {
    entryId: string;
    number: number;
    date: string;
    description: string;
    source: string;
    debit: string;
    credit: string;
    running: string;
};

type Ledger = {
    account: { id: string; code: string; name: string; kind: Kind; balance: string };
    lines: LedgerLine[];
    closing: string;
};

const TEXT = {
    ar: {
        back: "كل الحسابات",
        retry: "حاول مرة أخرى",
        error: "تعذّر تحميل أستاذ الحساب",
        closing: "الرصيد الآن",
        lines_count: "حركة",
        entry: "القيد",
        date: "التاريخ",
        description: "البيان",
        source: "المصدر",
        debit: "مدين",
        credit: "دائن",
        running: "الرصيد بعدها",
        empty: "لم تمرّ أي حركة بهذا الحساب بعد.",
        note: "الرصيد يُقرأ على طبيعة الحساب: الأصول والمصروفات بالمدين، والخصوم وحقوق الملكية والإيرادات بالدائن.",
        kinds: { asset: "أصول", liability: "خصوم", equity: "حقوق ملكية", revenue: "إيرادات", expense: "مصروفات" },
        sources: {
            manual: "قيد يدوي",
            sale: "بيع",
            purchase: "شراء",
            expense: "مصروف",
            treasury: "خزينة",
        } as Record<string, string>,
    },
    en: {
        back: "All accounts",
        retry: "Try again",
        error: "Could not load this account's ledger",
        closing: "Balance now",
        lines_count: "movements",
        entry: "Entry",
        date: "Date",
        description: "Description",
        source: "Source",
        debit: "Debit",
        credit: "Credit",
        running: "Balance after",
        empty: "Nothing has moved through this account yet.",
        note: "The balance reads on the account's own side: assets and expenses as debit, liabilities, equity and revenue as credit.",
        kinds: { asset: "Assets", liability: "Liabilities", equity: "Equity", revenue: "Revenue", expense: "Expenses" },
        sources: {
            manual: "Manual entry",
            sale: "Sale",
            purchase: "Purchase",
            expense: "Expense",
            treasury: "Treasury",
        } as Record<string, string>,
    },
};

function KindIcon({ kind }: { kind: Kind }) {
    const className = "h-4 w-4";
    switch (kind) {
        case "asset":
            return <Wallet className={className} />;
        case "liability":
            return <TrendingDown className={className} />;
        case "equity":
            return <Landmark className={className} />;
        case "revenue":
            return <TrendingUp className={className} />;
        default:
            return <Calculator className={className} />;
    }
}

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

export default function AccountLedgerPage(props: { params: Promise<{ code: string }> }) {
    const { code } = use(props.params);
    const { locale } = useI18n();
    const text = TEXT[locale === "ar" ? "ar" : "en"];
    const [ledger, setLedger] = useState<Ledger | null>(null);
    const [error, setError] = useState<string | null>(null);

    const load = useCallback(async () => {
        setError(null);
        try {
            setLedger(await api<Ledger>(`/accounts/${encodeURIComponent(code)}/ledger`));
        } catch (e) {
            setError(e instanceof Error ? e.message : text.error);
        }
    }, [code, text.error]);

    useEffect(() => {
        load();
    }, [load]);

    const backLink = (
        <Button asChild variant="ghost" className="rounded-xl font-black text-xs gap-2 w-fit">
            <Link href="/dashboard/finance/accounting/ledger">
                <ArrowRight className="h-4 w-4" />
                {text.back}
            </Link>
        </Button>
    );

    if (!ledger) {
        if (!error) return <Skeleton className="h-96 w-full rounded-[2rem]" />;
        return (
            <div className="max-w-2xl mx-auto pt-16 space-y-6">
                {backLink}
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

    const { account, lines, closing } = ledger;

    return (
        <div className="space-y-8 animate-in fade-in duration-700 text-start pb-20 max-w-5xl mx-auto">
            {backLink}

            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div>
                    <div className="flex items-center gap-3 mb-2">
                        <Badge className="bg-primary/10 text-primary border-none font-black text-[10px] rounded-full gap-1">
                            <KindIcon kind={account.kind} />
                            {text.kinds[account.kind]}
                        </Badge>
                        <span className="font-mono font-black text-sm text-muted-foreground">{account.code}</span>
                    </div>
                    <h1 className="text-4xl md:text-5xl font-black tracking-tight text-foreground italic">{account.name}</h1>
                    <p className="text-muted-foreground mt-2 font-bold">
                        {lines.length} {text.lines_count}
                    </p>
                </div>
                <div className="rounded-[1.5rem] bg-primary/5 px-8 py-5">
                    <div className="text-xs font-black text-muted-foreground uppercase tracking-widest">{text.closing}</div>
                    <div className="text-3xl font-black tabular-nums text-primary mt-1">{money(closing)}</div>
                </div>
            </div>

            <p className="text-sm font-bold text-muted-foreground">{text.note}</p>

            <Card className="border-none shadow-3xl bg-card/60 backdrop-blur-2xl rounded-[2rem] overflow-hidden">
                <CardContent className="p-0">
                    {lines.length === 0 ? (
                        <div className="p-16 text-center font-bold text-muted-foreground">{text.empty}</div>
                    ) : (
                        <div className="overflow-x-auto">
                            <Table>
                                <TableHeader>
                                    <TableRow className="border-primary/5">
                                        <TableHead className="text-start font-black text-xs uppercase tracking-widest text-muted-foreground px-6 w-[70px]">
                                            {text.entry}
                                        </TableHead>
                                        <TableHead className="text-start font-black text-xs uppercase tracking-widest text-muted-foreground w-[120px]">
                                            {text.date}
                                        </TableHead>
                                        <TableHead className="text-start font-black text-xs uppercase tracking-widest text-muted-foreground">
                                            {text.description}
                                        </TableHead>
                                        <TableHead className="text-start font-black text-xs uppercase tracking-widest text-muted-foreground w-[110px]">
                                            {text.source}
                                        </TableHead>
                                        <TableHead className="text-end font-black text-xs uppercase tracking-widest text-muted-foreground w-[120px]">
                                            {text.debit}
                                        </TableHead>
                                        <TableHead className="text-end font-black text-xs uppercase tracking-widest text-muted-foreground w-[120px]">
                                            {text.credit}
                                        </TableHead>
                                        <TableHead className="text-end font-black text-xs uppercase tracking-widest text-muted-foreground px-6 w-[150px]">
                                            {text.running}
                                        </TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {lines.map((line) => (
                                        <TableRow key={`${line.entryId}-${line.number}`} className="border-primary/5">
                                            <TableCell className="px-6 font-mono font-black text-sm text-muted-foreground">
                                                #{line.number}
                                            </TableCell>
                                            <TableCell className="font-bold text-sm tabular-nums">
                                                {new Date(line.date).toLocaleDateString(locale === "ar" ? "ar-EG" : "en-GB")}
                                            </TableCell>
                                            <TableCell className="font-bold">{line.description}</TableCell>
                                            <TableCell>
                                                <Badge variant="secondary" className="border-none font-black text-[10px] rounded-full">
                                                    {text.sources[line.source] ?? line.source}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-end font-black tabular-nums">
                                                {Number(line.debit) === 0 ? (
                                                    <span className="text-muted-foreground/40">—</span>
                                                ) : (
                                                    money(line.debit)
                                                )}
                                            </TableCell>
                                            <TableCell className="text-end font-black tabular-nums">
                                                {Number(line.credit) === 0 ? (
                                                    <span className="text-muted-foreground/40">—</span>
                                                ) : (
                                                    money(line.credit)
                                                )}
                                            </TableCell>
                                            <TableCell className="px-6 text-end font-black tabular-nums text-primary">
                                                {money(line.running)}
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
