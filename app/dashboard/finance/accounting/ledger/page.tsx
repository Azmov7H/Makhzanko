"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Calculator, ChevronLeft, Landmark, TrendingDown, TrendingUp, Wallet } from "lucide-react";
import { useI18n } from "@/lib/i18n/context";
import { api } from "@/lib/api/v1";
import { Skeleton } from "@/components/ui/skeleton";

type Account = {
    id: string;
    code: string;
    name: string;
    kind: "asset" | "liability" | "equity" | "revenue" | "expense";
    balance: string;
};

const TEXT = {
    ar: {
        title: "الأستاذ العام",
        subtitle: "اختر حساباً لترى كل حركة مرّت به، ورصيده بعد كل حركة.",
        retry: "حاول مرة أخرى",
        error: "تعذّر تحميل الحسابات",
        code: "الكود",
        account: "الحساب",
        kind: "النوع",
        balance: "الرصيد الآن",
        empty: "لا توجد حسابات بعد.",
        open: "عرض الأستاذ",
        note: "كل رصيد معروض على طبيعته: الأصول والمصروفات بالمدين، والخصوم وحقوق الملكية والإيرادات بالدائن.",
        kinds: {
            asset: "أصول",
            liability: "خصوم",
            equity: "حقوق ملكية",
            revenue: "إيرادات",
            expense: "مصروفات",
        },
    },
    en: {
        title: "General ledger",
        subtitle: "Pick an account to see every movement that touched it, and where it stood after each one.",
        retry: "Try again",
        error: "Could not load the accounts",
        code: "Code",
        account: "Account",
        kind: "Kind",
        balance: "Balance now",
        empty: "No accounts yet.",
        open: "Open ledger",
        note: "Each balance is shown on its natural side: assets and expenses as debit, liabilities, equity and revenue as credit.",
        kinds: {
            asset: "Assets",
            liability: "Liabilities",
            equity: "Equity",
            revenue: "Revenue",
            expense: "Expenses",
        },
    },
};

/** Credit-normal accounts read the other way round, so capital is never shown as a minus. */
function naturalBalance(account: Account) {
    const value = Number(account.balance);
    const creditNormal = account.kind === "liability" || account.kind === "equity" || account.kind === "revenue";
    const shown = creditNormal ? -value : value;
    return shown === 0 ? 0 : shown;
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

function KindIcon({ kind }: { kind: Account["kind"] }) {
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

export default function LedgerIndexPage() {
    const { locale } = useI18n();
    const text = TEXT[locale === "ar" ? "ar" : "en"];
    const [accounts, setAccounts] = useState<Account[] | null>(null);
    const [error, setError] = useState<string | null>(null);

    const load = useCallback(async () => {
        setError(null);
        try {
            setAccounts(await api<Account[]>("/accounts"));
        } catch (e) {
            setError(e instanceof Error ? e.message : text.error);
        }
    }, [text.error]);

    useEffect(() => {
        load();
    }, [load]);

    if (!accounts) {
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

    return (
        <div className="space-y-10 animate-in fade-in duration-700 text-start pb-20 max-w-5xl mx-auto">
            <div>
                <h1 className="text-5xl font-black tracking-tight text-foreground italic">{text.title}</h1>
                <p className="text-muted-foreground mt-3 text-lg font-medium max-w-2xl">{text.subtitle}</p>
            </div>

            <p className="text-sm font-bold text-muted-foreground">{text.note}</p>

            <Card className="border-none shadow-3xl bg-card/60 backdrop-blur-2xl rounded-[2rem] overflow-hidden">
                <CardContent className="p-0">
                    {accounts.length === 0 ? (
                        <div className="p-16 text-center font-bold text-muted-foreground">{text.empty}</div>
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow className="border-primary/5">
                                    <TableHead className="text-start font-black text-xs uppercase tracking-widest text-muted-foreground px-8">
                                        {text.code}
                                    </TableHead>
                                    <TableHead className="text-start font-black text-xs uppercase tracking-widest text-muted-foreground">
                                        {text.account}
                                    </TableHead>
                                    <TableHead className="text-start font-black text-xs uppercase tracking-widest text-muted-foreground">
                                        {text.kind}
                                    </TableHead>
                                    <TableHead className="text-end font-black text-xs uppercase tracking-widest text-muted-foreground">
                                        {text.balance}
                                    </TableHead>
                                    <TableHead className="px-8" />
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {accounts.map((account) => {
                                    const value = naturalBalance(account);
                                    return (
                                        <TableRow key={account.id} className="border-primary/5">
                                            <TableCell className="px-8 font-mono font-black text-sm">{account.code}</TableCell>
                                            <TableCell className="font-bold">
                                                <Link
                                                    href={`/dashboard/finance/accounting/ledger/${account.code}`}
                                                    className="hover:text-primary transition-colors"
                                                >
                                                    {account.name}
                                                </Link>
                                            </TableCell>
                                            <TableCell>
                                                <Badge className="bg-primary/10 text-primary border-none font-black text-[10px] rounded-full gap-1">
                                                    <KindIcon kind={account.kind} />
                                                    {text.kinds[account.kind]}
                                                </Badge>
                                            </TableCell>
                                            <TableCell
                                                className={
                                                    "text-end font-black tabular-nums " +
                                                    (value === 0 ? "text-muted-foreground" : "")
                                                }
                                            >
                                                {money(value)}
                                            </TableCell>
                                            <TableCell className="px-8 text-end">
                                                <Button asChild variant="ghost" className="rounded-xl font-black text-xs gap-1">
                                                    <Link href={`/dashboard/finance/accounting/ledger/${account.code}`}>
                                                        {text.open}
                                                        <ChevronLeft className="h-4 w-4 rtl:rotate-0 ltr:rotate-180" />
                                                    </Link>
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    );
                                })}
                            </TableBody>
                        </Table>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
