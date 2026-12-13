"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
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
import { Eye, RefreshCw } from "lucide-react";
import { api } from "@/lib/api/v1";
import { formatDate } from "@/lib/dates";
import { useI18n } from "@/lib/i18n/context";
import { Skeleton } from "@/components/ui/skeleton";

type Sale = {
    id: string;
    number: number;
    customerId: string | null;
    total: string;
    returnedTotal: string;
    paid: boolean;
    createdAt: string;
    voidedAt: string | null;
};

type Customer = { id: string; name: string };

const TEXT = {
    ar: {
        title: "الفواتير",
        subtitle: "كل عملية بيع بفاتورتها: اضغط عرض لتفتح الفاتورة وتطبعها.",
        retry: "حاول مرة أخرى",
        error: "تعذّر تحميل الفواتير",
        number: "الفاتورة",
        date: "التاريخ",
        customer: "العميل",
        total: "الإجمالي",
        status: "الحالة",
        walk_in: "بدون عميل",
        paid: "مدفوعة",
        unpaid: "غير مدفوعة",
        cancelled: "ملغاة",
        open: "عرض",
        empty: "لا فواتير بعد.",
        count: "فاتورة",
    },
    en: {
        title: "Invoices",
        subtitle: "Every sale with its invoice. Open one to see it and print it.",
        retry: "Try again",
        error: "Could not load the invoices",
        number: "Invoice",
        date: "Date",
        customer: "Customer",
        total: "Total",
        status: "Status",
        walk_in: "Walk-in",
        paid: "Paid",
        unpaid: "Unpaid",
        cancelled: "Cancelled",
        open: "Open",
        empty: "No invoices yet.",
        count: "invoices",
    },
};

function money(value: string | number) {
    const shown = Number(value);
    return new Intl.NumberFormat("en-EG", {
        style: "currency",
        currency: "EGP",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(shown === 0 ? 0 : shown);
}

export default function InvoicesPage() {
    const { locale } = useI18n();
    const text = TEXT[locale === "ar" ? "ar" : "en"];
    const [sales, setSales] = useState<Sale[] | null>(null);
    const [customers, setCustomers] = useState<Map<string, string>>(new Map());
    const [error, setError] = useState<string | null>(null);

    const load = useCallback(async () => {
        setError(null);
        try {
            const [saleRows, customerRows] = await Promise.all([
                api<Sale[]>("/sales"),
                api<Customer[]>("/customers"),
            ]);
            setSales(saleRows);
            setCustomers(new Map(customerRows.map((customer) => [customer.id, customer.name])));
        } catch (e) {
            setError(e instanceof Error ? e.message : text.error);
        }
    }, [text.error]);

    useEffect(() => {
        load();
    }, [load]);

    if (!sales) {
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
        <div className="space-y-8 animate-in fade-in duration-700 text-start pb-20 max-w-5xl mx-auto">
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
                <div>
                    <h1 className="text-4xl md:text-5xl font-black tracking-tight text-foreground italic">{text.title}</h1>
                    <p className="text-muted-foreground mt-2 text-lg font-medium max-w-2xl">{text.subtitle}</p>
                </div>
                <Button variant="outline" className="rounded-xl font-bold gap-2 w-fit" onClick={load}>
                    <RefreshCw className="h-4 w-4" />
                    {sales.length} {text.count}
                </Button>
            </div>

            <Card className="border-none shadow-3xl bg-card/60 backdrop-blur-2xl rounded-[2rem] overflow-hidden">
                <CardContent className="p-0">
                    {sales.length === 0 ? (
                        <div className="p-16 text-center font-bold text-muted-foreground">{text.empty}</div>
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow className="border-primary/5">
                                    <TableHead className="text-start px-8 font-black text-xs uppercase tracking-widest text-muted-foreground w-[110px]">
                                        {text.number}
                                    </TableHead>
                                    <TableHead className="text-start font-black text-xs uppercase tracking-widest text-muted-foreground w-[150px]">
                                        {text.date}
                                    </TableHead>
                                    <TableHead className="text-start font-black text-xs uppercase tracking-widest text-muted-foreground">
                                        {text.customer}
                                    </TableHead>
                                    <TableHead className="text-start font-black text-xs uppercase tracking-widest text-muted-foreground w-[120px]">
                                        {text.status}
                                    </TableHead>
                                    <TableHead className="text-end font-black text-xs uppercase tracking-widest text-muted-foreground w-[140px]">
                                        {text.total}
                                    </TableHead>
                                    <TableHead className="px-8 w-[90px]" />
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {sales.map((sale) => (
                                    <TableRow key={sale.id} className="border-primary/5">
                                        <TableCell className="px-8 font-mono font-black text-sm">#{sale.number}</TableCell>
                                        <TableCell className="font-bold text-sm tabular-nums">
                                            {formatDate(sale.createdAt, locale)}
                                        </TableCell>
                                        <TableCell className="font-bold">
                                            {sale.customerId ? customers.get(sale.customerId) ?? "—" : text.walk_in}
                                        </TableCell>
                                        <TableCell>
                                            <span
                                                className={
                                                    "rounded-full px-2 py-0.5 text-[11px] font-bold " +
                                                    (sale.voidedAt
                                                        ? "bg-destructive/10 text-destructive"
                                                        : sale.paid
                                                          ? "bg-emerald-500/10 text-emerald-600"
                                                          : "bg-amber-500/10 text-amber-600")
                                                }
                                            >
                                                {sale.voidedAt ? text.cancelled : sale.paid ? text.paid : text.unpaid}
                                            </span>
                                        </TableCell>
                                        <TableCell
                                            className={
                                                "text-end font-black tabular-nums " +
                                                (sale.voidedAt ? "line-through text-muted-foreground" : "")
                                            }
                                        >
                                            {money(sale.total)}
                                            {Number(sale.returnedTotal ?? 0) > 0 ? (
                                                <span className="block text-xs font-normal text-destructive">
                                                    {locale === "ar" ? "مرتجع" : "Returned"}: {money(Number(sale.returnedTotal))}
                                                </span>
                                            ) : null}
                                        </TableCell>
                                        <TableCell className="px-8 text-end">
                                            <Button asChild variant="ghost" size="sm" className="font-black text-xs gap-1">
                                                <Link href={`/dashboard/sales-flow/invoices/${sale.id}`}>
                                                    <Eye className="h-3 w-3" />
                                                    {text.open}
                                                </Link>
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
