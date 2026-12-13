"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
    AlertCircle,
    ArrowDownLeft,
    ArrowUpRight,
    CheckCircle2,
    Clock,
    Search,
    TrendingDown,
    TrendingUp,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { useI18n } from "@/lib/i18n/context";
import { formatCurrency, cn } from "@/lib/utils";
import { api } from "@/lib/api/v1";
import { toast } from "sonner";
import { formatDate } from "@/lib/dates";

export type DebtRow = {
    id: string;
    amount: string;
    dueDate: string;
    status: string;
    side: "collection" | "repayment";
    partnerName: string;
};

const TEXT = {
    en: {
        title: "Debts and installments",
        subtitle: "What customers still owe you and what you still owe suppliers.",
        all: "All",
        collections: "Collections",
        repayments: "Repayments",
        toCollect: "To collect",
        toCollectDesc: "Still due from customers",
        toRepay: "To repay",
        toRepayDesc: "Still owed to suppliers",
        overdue: "Overdue",
        overdueDesc: "Unpaid and past the due date",
        schedule: "Installment schedule",
        scheduleDesc: "Every planned payment, unpaid first.",
        partner: "Partner",
        dueDate: "Due date",
        amount: "Amount",
        status: "Status",
        actions: "Actions",
        unpaid: "Unpaid",
        paid: "Paid",
        overdueTag: "Overdue",
        noPartner: "Unknown partner",
        empty: "No installments yet.",
        error: "Could not load installments",
        retry: "Try again",
        settle: "Mark paid",
        settled: "Installment marked paid",
        settleError: "Could not mark the installment paid",
    },
    ar: {
        title: "الديون والأقساط",
        subtitle: "ما ما زال العملاء مدينين به لك وما ما زلت مدينًا به للموردين.",
        all: "الكل",
        collections: "تحصيل",
        repayments: "سداد",
        toCollect: "مستحق لك",
        toCollectDesc: "ما زال مستحقًا من العملاء",
        toRepay: "مستحق عليك",
        toRepayDesc: "ما زلت مدينًا به للموردين",
        overdue: "متأخر",
        overdueDesc: "غير مدفوع وتجاوز تاريخ الاستحقاق",
        schedule: "جدول الأقساط",
        scheduleDesc: "كل الدفعات المخططة، غير المدفوعة أولًا.",
        partner: "الطرف",
        dueDate: "تاريخ الاستحقاق",
        amount: "المبلغ",
        status: "الحالة",
        actions: "إجراءات",
        unpaid: "غير مدفوع",
        paid: "مدفوع",
        overdueTag: "متأخر",
        noPartner: "طرف غير معروف",
        empty: "لا توجد أقساط بعد.",
        error: "تعذّر تحميل الأقساط",
        retry: "حاول مرة أخرى",
        settle: "تسجيل السداد",
        settled: "تم تسجيل سداد القسط",
        settleError: "تعذّر تسجيل سداد القسط",
    },
};

export function DebtDashboardClient({
    rows,
    error,
    onReload,
}: {
    rows: DebtRow[];
    error: string | null;
    onReload: () => void;
}) {
    const { locale } = useI18n();
    const text = TEXT[locale === "ar" ? "ar" : "en"];
    const [filter, setFilter] = useState<"ALL" | "COLLECTIONS" | "REPAYMENTS">("ALL");
    const [pendingId, setPendingId] = useState<string | null>(null);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const unpaid = rows.filter((r) => r.status !== "paid");
    const totalCollections = unpaid
        .filter((r) => r.side === "collection")
        .reduce((sum, r) => sum + Number(r.amount), 0);
    const totalRepayments = unpaid
        .filter((r) => r.side === "repayment")
        .reduce((sum, r) => sum + Number(r.amount), 0);
    const overdueCount = unpaid.filter((r) => new Date(r.dueDate) < today).length;

    const visible = rows.filter((r) => {
        if (filter === "COLLECTIONS") return r.side === "collection";
        if (filter === "REPAYMENTS") return r.side === "repayment";
        return true;
    });

    const settle = async (id: string) => {
        setPendingId(id);
        try {
            await api(`/installments/${id}/settle`, { method: "POST" });
            toast.success(text.settled);
            onReload();
        } catch (e) {
            toast.error(e instanceof Error ? e.message : text.settleError);
        } finally {
            setPendingId(null);
        }
    };

    const container = {
        hidden: { opacity: 0 },
        show: { opacity: 1, transition: { staggerChildren: 0.1 } },
    };
    const item = { hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } };

    const stats = [
        {
            title: text.toCollect,
            value: formatCurrency(totalCollections),
            desc: text.toCollectDesc,
            icon: TrendingUp,
            color: "text-emerald-500",
            bg: "bg-emerald-500/10",
        },
        {
            title: text.toRepay,
            value: formatCurrency(totalRepayments),
            desc: text.toRepayDesc,
            icon: TrendingDown,
            color: "text-destructive",
            bg: "bg-destructive/10",
        },
        {
            title: text.overdue,
            value: overdueCount.toString(),
            desc: text.overdueDesc,
            icon: AlertCircle,
            color: "text-amber-500",
            bg: "bg-amber-500/10",
        },
    ];

    return (
        <motion.div
            initial="hidden"
            animate="show"
            variants={container}
            className="space-y-12 text-start pb-20 px-4 md:px-0 max-w-7xl mx-auto"
        >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-8">
                <motion.div variants={item} className="relative">
                    <div className="absolute -left-6 top-1/2 -translate-y-1/2 w-1.5 h-16 bg-primary/20 rounded-full blur-sm" />
                    <h1 className="text-5xl font-black tracking-tight bg-gradient-to-r from-primary via-primary/80 to-accent bg-clip-text text-transparent italic">
                        {text.title}
                    </h1>
                    <p className="text-muted-foreground mt-3 text-lg font-medium max-w-2xl">{text.subtitle}</p>
                </motion.div>

                <motion.div variants={item} className="flex items-center gap-3">
                    <div className="flex p-1.5 bg-muted/40 rounded-2xl backdrop-blur-3xl border border-primary/5">
                        <Button
                            variant={filter === "ALL" ? "secondary" : "ghost"}
                            onClick={() => setFilter("ALL")}
                            className="rounded-xl px-6 font-black text-xs"
                        >
                            {text.all}
                        </Button>
                        <Button
                            variant={filter === "COLLECTIONS" ? "secondary" : "ghost"}
                            onClick={() => setFilter("COLLECTIONS")}
                            className="rounded-xl px-6 font-black text-xs gap-2"
                        >
                            <ArrowDownLeft className="h-4 w-4 text-emerald-500" />
                            {text.collections}
                        </Button>
                        <Button
                            variant={filter === "REPAYMENTS" ? "secondary" : "ghost"}
                            onClick={() => setFilter("REPAYMENTS")}
                            className="rounded-xl px-6 font-black text-xs gap-2"
                        >
                            <ArrowUpRight className="h-4 w-4 text-destructive" />
                            {text.repayments}
                        </Button>
                    </div>
                </motion.div>
            </div>

            {error && (
                <Card className="border-none shadow-xl bg-destructive/5 rounded-[2rem]">
                    <CardContent className="flex flex-wrap items-center justify-between gap-4 p-6">
                        <div className="flex items-center gap-3 text-destructive font-bold">
                            <AlertCircle className="h-5 w-5" />
                            <span>
                                {text.error}: {error}
                            </span>
                        </div>
                        <Button variant="outline" className="rounded-xl font-black text-xs" onClick={onReload}>
                            {text.retry}
                        </Button>
                    </CardContent>
                </Card>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {stats.map((stat, i) => (
                    <motion.div key={i} variants={item}>
                        <Card className="border-none shadow-3xl bg-card/60 backdrop-blur-3xl rounded-[2.5rem] overflow-hidden relative">
                            <div
                                className={cn(
                                    "absolute top-0 right-0 w-32 h-32 rounded-full -mr-16 -mt-16 blur-3xl opacity-20",
                                    stat.bg
                                )}
                            />
                            <CardHeader className="pb-2">
                                <div className="flex items-center justify-between">
                                    <Badge
                                        variant="outline"
                                        className="rounded-xl px-3 py-1 font-black text-[10px] border-primary/10"
                                    >
                                        {stat.title}
                                    </Badge>
                                    <div className={cn("p-2 rounded-xl bg-muted/40", stat.color)}>
                                        <stat.icon className="h-4 w-4" />
                                    </div>
                                </div>
                            </CardHeader>
                            <CardContent>
                                <div className={cn("text-4xl font-black tracking-tighter mb-1", stat.color)}>
                                    {stat.value}
                                </div>
                                <p className="text-xs font-bold text-muted-foreground/50">{stat.desc}</p>
                            </CardContent>
                        </Card>
                    </motion.div>
                ))}
            </div>

            <motion.div variants={item}>
                <Card className="border-none shadow-3xl bg-card/60 backdrop-blur-3xl rounded-[3rem] overflow-hidden">
                    <CardHeader className="p-10 border-b border-primary/5 bg-primary/5">
                        <div className="flex items-center gap-5">
                            <div className="p-4 bg-primary/10 rounded-2xl text-primary">
                                <Clock className="h-7 w-7" />
                            </div>
                            <div>
                                <CardTitle className="text-2xl font-black italic">{text.schedule}</CardTitle>
                                <CardDescription className="text-base font-medium mt-1">
                                    {text.scheduleDesc}
                                </CardDescription>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="p-0">
                        <Table>
                            <TableHeader className="bg-muted/30">
                                <TableRow className="h-16 hover:bg-transparent border-primary/5">
                                    <TableHead className="px-10 text-xs font-black">{text.partner}</TableHead>
                                    <TableHead className="text-xs font-black">{text.dueDate}</TableHead>
                                    <TableHead className="text-xs font-black">{text.amount}</TableHead>
                                    <TableHead className="text-xs font-black text-center">{text.status}</TableHead>
                                    <TableHead className="px-10 text-end text-xs font-black w-[120px]">
                                        {text.actions}
                                    </TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {visible.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={5} className="h-48 text-center">
                                            <div className="flex flex-col items-center justify-center gap-4 text-muted-foreground/40">
                                                <Search className="h-12 w-12" />
                                                <p className="text-xl font-black">{text.empty}</p>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    visible.map((row) => {
                                        const isOverdue = row.status !== "paid" && new Date(row.dueDate) < today;
                                        const isCollection = row.side === "collection";
                                        const isPaid = row.status === "paid";

                                        return (
                                            <TableRow
                                                key={row.id}
                                                className="hover:bg-primary/[0.02] transition-all border-primary/5 h-24"
                                            >
                                                <TableCell className="px-10">
                                                    <div className="flex items-center gap-4">
                                                        <div
                                                            className={cn(
                                                                "h-10 w-10 rounded-xl flex items-center justify-center",
                                                                isCollection
                                                                    ? "bg-emerald-500/10 text-emerald-500"
                                                                    : "bg-destructive/10 text-destructive"
                                                            )}
                                                        >
                                                            {isCollection ? (
                                                                <ArrowDownLeft className="h-4 w-4" />
                                                            ) : (
                                                                <ArrowUpRight className="h-4 w-4" />
                                                            )}
                                                        </div>
                                                        <span className="font-black text-lg">
                                                            {row.partnerName || text.noPartner}
                                                        </span>
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex flex-col gap-1">
                                                        <span className="font-bold text-sm">
                                                            {formatDate(row.dueDate, locale)}
                                                        </span>
                                                        {isOverdue && (
                                                            <span className="text-[10px] font-black text-amber-500">
                                                                {text.overdueTag}
                                                            </span>
                                                        )}
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    <span
                                                        className={cn(
                                                            "text-xl font-black tracking-tighter",
                                                            isCollection ? "text-emerald-500" : "text-destructive"
                                                        )}
                                                    >
                                                        {formatCurrency(Number(row.amount))}
                                                    </span>
                                                </TableCell>
                                                <TableCell className="text-center">
                                                    <Badge
                                                        className={cn(
                                                            "rounded-lg px-3 py-1 font-black text-[10px] border-none",
                                                            isPaid
                                                                ? "bg-emerald-500/10 text-emerald-500"
                                                                : "bg-amber-500/10 text-amber-500"
                                                        )}
                                                    >
                                                        {isPaid ? text.paid : text.unpaid}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell className="px-10 text-end">
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        title={text.settle}
                                                        disabled={isPaid || pendingId === row.id}
                                                        onClick={() => settle(row.id)}
                                                        className="h-10 w-10 rounded-xl hover:bg-emerald-500/10 hover:text-emerald-500 disabled:opacity-40"
                                                    >
                                                        <CheckCircle2 className="h-5 w-5" />
                                                    </Button>
                                                </TableCell>
                                            </TableRow>
                                        );
                                    })
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </motion.div>
        </motion.div>
    );
}
