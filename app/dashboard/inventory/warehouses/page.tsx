"use client";

import { useCallback, useEffect, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { WarehousesClient } from "./WarehousesClient";
import { api, ApiError } from "@/lib/api/v1";

type Warehouse = { id: string; name: string; code: string };

export default function WarehousesPage() {
    const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const load = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            setWarehouses(await api<Warehouse[]>("/warehouses"));
        } catch (err) {
            setError(err instanceof ApiError ? err.message : String(err));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    if (loading) return <WarehousesSkeleton />;

    return (
        <div className="max-w-7xl mx-auto pb-20 px-4 sm:px-6 lg:px-8">
            {error ? (
                <div className="mb-6 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
                    {error}
                </div>
            ) : null}
            <WarehousesClient warehouses={warehouses} />
        </div>
    );
}

function WarehousesSkeleton() {
    return (
        <div className="space-y-12 text-start max-w-7xl mx-auto pb-20 px-4 sm:px-6 lg:px-8 animate-pulse">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                <div className="space-y-4">
                    <Skeleton className="h-14 w-80 rounded-[1.5rem]" />
                    <Skeleton className="h-6 w-[32rem] rounded-xl opacity-50" />
                </div>
                <Skeleton className="h-14 w-full md:w-48 rounded-2xl" />
            </div>
            <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
                <Skeleton className="h-64 w-full rounded-[2.5rem] shadow-xl" />
                <Skeleton className="h-64 w-full rounded-[2.5rem] shadow-xl" />
                <Skeleton className="h-64 w-full rounded-[2.5rem] shadow-xl" />
            </div>
        </div>
    );
}
