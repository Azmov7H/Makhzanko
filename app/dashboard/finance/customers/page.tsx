"use client";

import { useCallback, useEffect, useState } from "react";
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
import { api } from "@/lib/api/v1";
import { formatCurrency } from "@/lib/utils";
import { useI18n } from "@/lib/i18n/context";
import { Skeleton } from "@/components/ui/skeleton";

type Customer = { id: string; name: string; phone: string | null; email: string | null };
type Sale = { id: string; customerId: string | null; total: string; paid: boolean; voidedAt: string | null };

const TEXT = {
    ar: {
        title: "دليل العملاء",
        subtitle: "من يشتري منك، وكم بقي عليه. الرصيد هنا هو مجموع ما لم يُدفع من مبيعاته.",
        retry: "حاول مرة أخرى",
        error: "تعذّر تحميل العملاء",
        name: "العميل",
        phone: "الهاتف",
        sales: "مبيعات",
        paid: "مدفوع",
        balance: "الباقي عليه",
        empty: "لا عملاء بعد.",
        total: "إجمالي الباقي على العملاء",
        note: "المبيعات الملغاة لا تُحسب.",
    },
    en: {
        title: "Customer directory",
        subtitle: "Who buys from you, and what they still owe. The balance is the unpaid part of their sales.",
        retry: "Try again",
        error: "Could not load the customers",
        name: "Customer",
        phone: "Phone",
        sales: "Sales",
        paid: "Paid",
        balance: "Owed",
        empty: "No customers yet.",
        total: "Owed by all customers",
        note: "Cancelled sales are left out.",
    },
};

export default function CustomerDirectoryPage() {
    const { locale } = useI18n();
    const text = TEXT[locale === "ar" ? "ar" : "en"];
    const [customers, setCustomers] = useState<Customer[] | null>(null);
    const [sales, setSales] = useState<Sale[]>([]);
    const [error, setError] = useState<string | null>(null);

    const load = useCallback(async () => {
        setError(null);
        try {
            const [customerRows, saleRows] = await Promise.all([
                api<Customer[]>("/customers"),
                api<Sale[]>("/sales"),
            ]);
            setCustomers(customerRows);
            setSales(saleRows);
        } catch (e) {
            setError(e instanceof Error ? e.message : text.error);
        }
    }, [text.error]);

    useEffect(() => {
        load();
    }, [load]);

    if (!customers) {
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

    const rows = customers.map((customer) => {
        const mine = sales.filter((sale) => sale.customerId === customer.id && !sale.voidedAt);
        const total = mine.reduce((sum, sale) => sum + Number(sale.total), 0);
        const paid = mine.filter((sale) => sale.paid).reduce((sum, sale) => sum + Number(sale.total), 0);
        return { customer, count: mine.length, total, paid, balance: total - paid };
    });
    const owed = rows.reduce((sum, row) => sum + row.balance, 0);

    return (
        <div className="space-y-8 animate-in fade-in duration-700 text-start pb-20 max-w-5xl mx-auto">
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
                <div>
                    <h1 className="text-4xl md:text-5xl font-black tracking-tight text-foreground italic">{text.title}</h1>
                    <p className="text-muted-foreground mt-2 text-lg font-medium max-w-2xl">{text.subtitle}</p>
                </div>
                <div className="rounded-2xl bg-primary/5 px-6 py-4">
                    <div className="text-xs font-black text-muted-foreground uppercase tracking-widest">{text.total}</div>
                    <div className="text-2xl font-black tabular-nums text-primary mt-1">{formatCurrency(owed === 0 ? 0 : owed)}</div>
                </div>
            </div>

            <Card className="border-none shadow-3xl bg-card/60 backdrop-blur-2xl rounded-[2rem] overflow-hidden">
                <CardContent className="p-0">
                    {rows.length === 0 ? (
                        <div className="p-16 text-center font-bold text-muted-foreground">{text.empty}</div>
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow className="border-primary/5">
                                    <TableHead className="text-start px-8 font-black text-xs uppercase tracking-widest text-muted-foreground">
                                        {text.name}
                                    </TableHead>
                                    <TableHead className="text-start font-black text-xs uppercase tracking-widest text-muted-foreground">
                                        {text.phone}
                                    </TableHead>
                                    <TableHead className="text-end font-black text-xs uppercase tracking-widest text-muted-foreground">
                                        {text.sales}
                                    </TableHead>
                                    <TableHead className="text-end font-black text-xs uppercase tracking-widest text-muted-foreground">
                                        {text.paid}
                                    </TableHead>
                                    <TableHead className="text-end px-8 font-black text-xs uppercase tracking-widest text-muted-foreground">
                                        {text.balance}
                                    </TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {rows.map((row) => (
                                    <TableRow key={row.customer.id} className="border-primary/5">
                                        <TableCell className="px-8 font-bold">{row.customer.name}</TableCell>
                                        <TableCell className="font-mono text-sm text-muted-foreground" dir="ltr">
                                            {row.customer.phone ?? "—"}
                                        </TableCell>
                                        <TableCell className="text-end tabular-nums font-bold">{row.count}</TableCell>
                                        <TableCell className="text-end tabular-nums">{formatCurrency(row.paid)}</TableCell>
                                        <TableCell
                                            className={
                                                "px-8 text-end tabular-nums font-black " +
                                                (row.balance > 0 ? "text-destructive" : "text-muted-foreground")
                                            }
                                        >
                                            {formatCurrency(row.balance)}
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    )}
                </CardContent>
            </Card>

            <p className="text-sm font-bold text-muted-foreground">{text.note}</p>
        </div>
    );
}
