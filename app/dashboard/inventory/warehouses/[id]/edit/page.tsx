"use client";

import { use, useEffect, useState } from "react";
import EditWarehousePage from "../../_components/EditWarehousePage";
import { api, ApiError } from "@/lib/api/v1";
import { Skeleton } from "@/components/ui/skeleton";

type Warehouse = { id: string; name: string; code: string };

export default function Page({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params);
    const [warehouse, setWarehouse] = useState<Warehouse | null>(null);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        api<Warehouse>(`/warehouses/${id}`)
            .then(setWarehouse)
            .catch((err) => setError(err instanceof ApiError ? err.message : String(err)))
            .finally(() => setLoading(false));
    }, [id]);

    if (loading) {
        return (
            <div className="mx-auto max-w-3xl space-y-6 px-4 py-8">
                <Skeleton className="h-10 w-64" />
                <Skeleton className="h-64 w-full" />
            </div>
        );
    }

    if (error || !warehouse) {
        return (
            <div className="mx-auto max-w-3xl px-4 py-8">
                <div className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
                    {error || "المخزن غير موجود."}
                </div>
            </div>
        );
    }

    return <EditWarehousePage warehouse={warehouse} />;
}
