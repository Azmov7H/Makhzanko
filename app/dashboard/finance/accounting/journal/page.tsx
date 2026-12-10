"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { History, ScrollText } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { useI18n } from "@/lib/i18n/context";
import { api } from "@/lib/api/v1";
import { Skeleton } from "@/components/ui/skeleton";

type Line = {
    id: string;
    accountId: string;
    code: string;
    name: string;
    debit: string;
    credit: string;
    memo: string;
};

type Entry = {
    id: string;
    number: number;
    entryDate: string;
    description: string;
    source: string;
    sourceId: string | null;
    createdAt: string;
    total: string;
    lines: Line[];
};

const TEXT = {
    ar: {
        title: "اليومية",
        subtitle: "كل حركة في المتجر مسجلة بقيدها: طرف مدين وطرف دائن متساويان.",
        retry: "حاول مرة أخرى",
        error: "تعذّر تحميل اليومية",
        empty: "لا توجد قيود بعد. أول عملية بيع أو شراء أو مصروف أو حركة خزينة ستظهر هنا.",
        number: "القيد",
        date: "التاريخ",
        description: "البيان",
        source: "المصدر",
        debit: "مدين",
        credit: "دائن",
        total: "الإجمالي",
        balanced: "متوازن",
        sources: {
            manual: "قيد يدوي",
            sale: "بيع",
            purchase: "شراء",
            expense: "مصروف",
            treasury: "خزينة",
        } as Record<string, string>,
    },
    en: {
        title: "Journal",
        subtitle: "Every movement in the shop with its own entry: two equal sides, debit and credit.",
        retry: "Try again",
        error: "Could not load the journal",
        empty: "No entries yet. The first sale, purchase, expense or treasury movement appears here.",
        number: "Entry",
        date: "Date",
        description: "Description",
        source: "Source",
        debit: "Debit",
        credit: "Credit",
        total: "Total",
        balanced: "Balanced",
        sources: {
            manual: "Manual entry",
            sale: "Sale",
            purchase: "Purchase",
            expense: "Expense",
            treasury: "Treasury",
        } as Record<string, string>,
    },
};

export default function JournalPage() {
    const { locale } = useI18n();
    const text = TEXT[locale === "ar" ? "ar" : "en"];
    const [entries, setEntries] = useState<Entry[] | null>(null);
    const [error, setError] = useState<string | null>(null);

    const load = useCallback(async () => {
        setError(null);
        try {
            setEntries(await api<Entry[]>("/journal"));
        } catch (e) {
            setError(e instanceof Error ? e.message : text.error);
        }
    }, [text.error]);

    useEffect(() => {
        load();
    }, [load]);

    if (!entries) {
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

            {entries.length === 0 ? (
                <Card className="border-none shadow-3xl bg-card/60 backdrop-blur-2xl rounded-[3rem]">
                    <CardContent className="flex flex-col items-center gap-4 p-16 text-center">
                        <div className="p-4 bg-primary/10 rounded-3xl">
                            <ScrollText className="h-8 w-8 text-primary" />
                        </div>
                        <p className="font-bold text-muted-foreground max-w-md">{text.empty}</p>
                    </CardContent>
                </Card>
            ) : (
                entries.map((entry) => (
                    <Card
                        key={entry.id}
                        className="border-none shadow-3xl bg-card/60 backdrop-blur-2xl rounded-[2.5rem] overflow-hidden"
                    >
                        <CardHeader className="bg-primary/5 border-b border-primary/5 p-6">
                            <CardTitle className="flex flex-wrap items-center gap-3 text-xl font-black">
                                <span className="p-2 bg-primary/10 rounded-xl">
                                    <History className="h-5 w-5 text-primary" />
                                </span>
                                <span>#{entry.number}</span>
                                <span className="font-bold text-base">{entry.description}</span>
                                <Badge className="bg-primary/10 text-primary border-none font-black text-[10px] rounded-full">
                                    {text.sources[entry.source] ?? entry.source}
                                </Badge>
                                <Badge className="bg-emerald-500/10 text-emerald-600 border-none font-black text-[10px] rounded-full">
                                    {text.balanced}
                                </Badge>
                            </CardTitle>
                            <CardDescription className="text-sm font-bold mt-1">{entry.entryDate}</CardDescription>
                        </CardHeader>
                        <CardContent className="p-0">
                            <Table>
                                <TableHeader>
                                    <TableRow className="border-primary/5">
                                        <TableHead className="text-start font-black text-xs uppercase tracking-widest text-muted-foreground px-6">
                                            {text.description}
                                        </TableHead>
                                        <TableHead className="text-end font-black text-xs uppercase tracking-widest text-muted-foreground">
                                            {text.debit}
                                        </TableHead>
                                        <TableHead className="text-end font-black text-xs uppercase tracking-widest text-muted-foreground px-6">
                                            {text.credit}
                                        </TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {entry.lines.map((line) => (
                                        <TableRow key={line.id} className="border-primary/5">
                                            <TableCell className="px-6">
                                                <span className="font-mono text-xs text-muted-foreground me-2">{line.code}</span>
                                                <span className="font-bold">{line.name}</span>
                                            </TableCell>
                                            <TableCell className="text-end font-black tabular-nums">
                                                {Number(line.debit) > 0 ? formatCurrency(Number(line.debit)) : "—"}
                                            </TableCell>
                                            <TableCell className="px-6 text-end font-black tabular-nums">
                                                {Number(line.credit) > 0 ? formatCurrency(Number(line.credit)) : "—"}
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                ))
            )}
        </div>
    );
}
