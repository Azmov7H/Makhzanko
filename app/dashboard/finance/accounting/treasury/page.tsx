"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Download, History, Landmark, Wallet } from "lucide-react";
import { formatCurrency, cn } from "@/lib/utils";
import { downloadCSV } from "@/lib/utils/export";
import { useI18n } from "@/lib/i18n/context";
import { api } from "@/lib/api/v1";
import { Skeleton } from "@/components/ui/skeleton";
import { TreasuryActions } from "./TreasuryActions";

type Movement = {
    id: string;
    direction: string;
    amount: string;
    description: string;
    movedAt: string;
    createdAt: string;
};

type Treasury = { balance: string; movements: Movement[] };

const TEXT = {
    en: {
        title: "Treasury",
        subtitle: "The cash you hold, and every movement in and out of it.",
        balance: "Current balance",
        cashInHand: "Cash in hand",
        movements: "Movements",
        movementsDesc: "Every deposit and withdrawal, newest first.",
        lastMovement: "Last movement",
        none: "None yet",
        date: "Date",
        description: "Description",
        type: "Type",
        amount: "Amount",
        inflow: "In",
        outflow: "Out",
        empty: "No movements yet.",
        error: "Could not load the treasury",
        retry: "Try again",
        export: "Export CSV",
        noDescription: "No description",
    },
    ar: {
        title: "الخزينة",
        subtitle: "النقد الذي بحوزتك، وكل حركة داخلة أو خارجة منه.",
        balance: "الرصيد الحالي",
        cashInHand: "نقد في الصندوق",
        movements: "الحركات",
        movementsDesc: "كل إيداع وسحب، الأحدث أولًا.",
        lastMovement: "آخر حركة",
        none: "لا يوجد بعد",
        date: "التاريخ",
        description: "البيان",
        type: "النوع",
        amount: "المبلغ",
        inflow: "إيداع",
        outflow: "سحب",
        empty: "لا توجد حركات بعد.",
        error: "تعذّر تحميل الخزينة",
        retry: "حاول مرة أخرى",
        export: "تصدير CSV",
        noDescription: "بدون بيان",
    },
};

export default function TreasuryPage() {
    const { locale } = useI18n();
    const text = TEXT[locale === "ar" ? "ar" : "en"];
    const [data, setData] = useState<Treasury | null>(null);
    const [error, setError] = useState<string | null>(null);

    const load = useCallback(async () => {
        setError(null);
        try {
            const treasury = await api<Treasury>("/treasury");
            setData(treasury);
        } catch (e) {
            // Show what went wrong and nothing else: a balance card reading zero
            // would claim the shop has no money when the request simply failed.
            setError(e instanceof Error ? e.message : text.error);
        }
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    if (!data) {
        if (!error) return <TreasurySkeleton />;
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

    const movements = data.movements;
    const lastMovement = movements[0]?.movedAt ?? text.none;
    const csvRows = movements.map((m) => ({
        date: m.movedAt,
        description: m.description,
        direction: m.direction,
        amount: m.amount,
    }));

    return (
        <div className="space-y-10 animate-in fade-in duration-700 text-start pb-20 max-w-6xl mx-auto">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-8">
                <div>
                    <h1 className="text-5xl font-black tracking-tight text-foreground italic">{text.title}</h1>
                    <p className="text-muted-foreground mt-3 text-lg font-medium max-w-2xl">{text.subtitle}</p>
                </div>
                <Button
                    variant="outline"
                    onClick={() => downloadCSV(csvRows, "Makhzanko_Treasury_Export")}
                    disabled={movements.length === 0}
                    className="h-14 px-8 rounded-2xl border-primary/10 hover:bg-primary/5 font-black text-xs gap-3 group"
                >
                    <Download className="h-5 w-5 opacity-40 group-hover:opacity-100 transition-opacity" />
                    {text.export}
                </Button>
            </div>

            <Separator className="bg-primary/5 h-px" />

            {error && (
                <Card className="border-none shadow-xl bg-destructive/5 rounded-[2rem]">
                    <CardContent className="flex flex-wrap items-center justify-between gap-4 p-6">
                        <span className="font-bold text-destructive">
                            {text.error}: {error}
                        </span>
                        <Button variant="outline" className="rounded-xl font-black text-xs" onClick={load}>
                            {text.retry}
                        </Button>
                    </CardContent>
                </Card>
            )}

            <div className="grid gap-8 md:grid-cols-3">
                <Card className="border-none shadow-3xl bg-card/40 backdrop-blur-3xl rounded-[2.5rem] overflow-hidden relative group">
                    <div className="absolute -right-8 -top-8 bg-primary/10 w-40 h-40 rounded-full blur-3xl" />
                    <CardHeader className="pb-2">
                        <CardTitle className="text-xs font-black text-muted-foreground tracking-widest">
                            {text.balance}
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="relative z-10">
                        <div className="text-5xl font-black text-primary tracking-tighter">
                            {formatCurrency(Number(data.balance))}
                        </div>
                        <p className="text-sm font-bold text-muted-foreground mt-2 flex items-center gap-2">
                            <Landmark className="h-4 w-4 opacity-50" />
                            {text.cashInHand}
                        </p>
                    </CardContent>
                </Card>

                <Card className="border-none shadow-3xl bg-card/40 backdrop-blur-3xl rounded-[2.5rem] overflow-hidden">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-xs font-black text-muted-foreground tracking-widest">
                            {text.movements}
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4 pt-4">
                        <div className="text-5xl font-black tracking-tighter">{movements.length}</div>
                        <div className="flex justify-between items-center">
                            <span className="text-sm font-bold text-muted-foreground">{text.lastMovement}</span>
                            <Badge className="bg-primary/10 text-primary border-none font-black text-[10px] rounded-full">
                                {lastMovement}
                            </Badge>
                        </div>
                    </CardContent>
                </Card>

                <Card className="border-none shadow-3xl bg-card/40 backdrop-blur-3xl rounded-[2.5rem] p-4 flex items-center justify-center">
                    <TreasuryActions onSuccess={load} />
                </Card>
            </div>

            <Card className="border-none shadow-3xl bg-card/60 backdrop-blur-2xl rounded-[3rem] overflow-hidden">
                <CardHeader className="bg-primary/5 border-b border-primary/5 p-8">
                    <CardTitle className="flex items-center gap-4 text-2xl font-black italic">
                        <div className="p-3 bg-primary/10 rounded-2xl">
                            <History className="h-7 w-7 text-primary" />
                        </div>
                        {text.movements}
                    </CardTitle>
                    <CardDescription className="text-base font-medium mt-1">{text.movementsDesc}</CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                    <Table>
                        <TableHeader className="bg-muted/30">
                            <TableRow className="hover:bg-transparent border-primary/5 h-16">
                                <TableHead className="px-8 text-xs font-black w-[150px]">{text.date}</TableHead>
                                <TableHead className="text-xs font-black">{text.description}</TableHead>
                                <TableHead className="text-xs font-black w-[140px]">{text.type}</TableHead>
                                <TableHead className="text-end px-8 text-xs font-black w-[180px]">{text.amount}</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {movements.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={4} className="h-64 text-center">
                                        <div className="flex flex-col items-center justify-center gap-4 text-muted-foreground/40">
                                            <Wallet className="h-20 w-20" />
                                            <p className="text-xl font-black italic">{text.empty}</p>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ) : (
                                movements.map((m) => {
                                    const isIn = m.direction === "in";
                                    return (
                                        <TableRow key={m.id} className="border-primary/5 hover:bg-primary/[0.04] h-24">
                                            <TableCell className="px-10 font-bold text-sm">
                                                {new Date(m.movedAt).toLocaleDateString(
                                                    locale === "ar" ? "ar-EG" : "en-US"
                                                )}
                                            </TableCell>
                                            <TableCell className="max-w-[320px]">
                                                <span className="font-black text-lg">
                                                    {m.description || text.noDescription}
                                                </span>
                                            </TableCell>
                                            <TableCell>
                                                <Badge
                                                    className={cn(
                                                        "font-black text-[10px] rounded-xl border-none px-4 py-2",
                                                        isIn
                                                            ? "bg-emerald-500/10 text-emerald-500"
                                                            : "bg-destructive/10 text-destructive"
                                                    )}
                                                >
                                                    {isIn ? text.inflow : text.outflow}
                                                </Badge>
                                            </TableCell>
                                            <TableCell
                                                className={cn(
                                                    "text-end px-10 font-black text-2xl tracking-tighter",
                                                    isIn ? "text-emerald-500" : "text-destructive/80"
                                                )}
                                            >
                                                {isIn ? "+" : "-"}
                                                {formatCurrency(Number(m.amount))}
                                            </TableCell>
                                        </TableRow>
                                    );
                                })
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    );
}

function TreasurySkeleton() {
    return (
        <div className="space-y-10 py-12 px-4 max-w-6xl mx-auto animate-pulse">
            <Skeleton className="h-20 w-1/3 rounded-xl" />
            <div className="grid gap-8 md:grid-cols-3">
                <Skeleton className="h-40 rounded-[2.5rem]" />
                <Skeleton className="h-40 rounded-[2.5rem]" />
                <Skeleton className="h-40 rounded-[2.5rem]" />
            </div>
            <Skeleton className="h-72 w-full rounded-[3rem]" />
        </div>
    );
}
