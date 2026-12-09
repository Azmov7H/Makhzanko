"use client";

import { useCallback, useEffect, useState } from "react";
import { DebtDashboardClient, type DebtRow } from "./_components/DebtDashboardClient";
import { api } from "@/lib/api/v1";
import { Skeleton } from "@/components/ui/skeleton";

type Installment = {
    id: string;
    amount: string;
    dueDate: string;
    status: string;
    customerId: string | null;
    supplierId: string | null;
    notes: string | null;
};

type Party = { id: string; name: string };

export default function Page() {
    const [rows, setRows] = useState<DebtRow[] | null>(null);
    const [error, setError] = useState<string | null>(null);

    const load = useCallback(async () => {
        setError(null);
        try {
            const [installments, customers, suppliers] = await Promise.all([
                api<Installment[]>("/installments"),
                api<Party[]>("/customers"),
                api<Party[]>("/suppliers"),
            ]);
            const names = new Map<string, string>();
            customers.forEach((c) => names.set(c.id, c.name));
            suppliers.forEach((s) => names.set(s.id, s.name));

            setRows(
                installments.map((i) => {
                    const isCollection = !!i.customerId;
                    const partnerId = i.customerId ?? i.supplierId ?? "";
                    return {
                        id: i.id,
                        amount: i.amount,
                        dueDate: i.dueDate,
                        status: (i.status || "").toLowerCase(),
                        side: isCollection ? "collection" : "repayment",
                        partnerName: names.get(partnerId) ?? "",
                    } as DebtRow;
                })
            );
        } catch (e) {
            setError(e instanceof Error ? e.message : "Request failed");
            setRows([]);
        }
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    if (rows === null) return <DebtDashboardSkeleton />;

    return <DebtDashboardClient rows={rows} error={error} onReload={load} />;
}

function DebtDashboardSkeleton() {
    return (
        <div className="space-y-10 py-12 px-4 max-w-7xl mx-auto animate-pulse">
            <Skeleton className="h-16 w-1/2 rounded-2xl" />
            <div className="grid gap-8 md:grid-cols-3">
                <Skeleton className="h-[200px] rounded-[2.5rem]" />
                <Skeleton className="h-[200px] rounded-[2.5rem]" />
                <Skeleton className="h-[200px] rounded-[2.5rem]" />
            </div>
            <Skeleton className="h-[500px] w-full rounded-[2.5rem]" />
        </div>
    );
}
