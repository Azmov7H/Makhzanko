"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useI18n } from "@/lib/i18n/context";
import { api, ApiError } from "@/lib/api/v1";

type Warehouse = { id: string; name: string; code: string };

const TEXT = {
    ar: {
        title: "جرد جديد",
        subtitle: "اختر المخزن، والبرنامج هيجيب الأرصدة المسجّلة وقت الفتح وتفضل ثابتة طوال الجرد.",
        warehouse: "المخزن",
        choose: "اختر المخزن",
        note: "ملاحظة (اختياري)",
        open: "فتح الجرد",
        opening: "جارٍ الفتح...",
        warehouseRequired: "اختر المخزن أولًا.",
        openExists: "فيه جرد مفتوح للمخزن ده. اقفله الأول قبل ما تفتح جرد جديد.",
    },
    en: {
        title: "New count",
        subtitle: "Pick the warehouse. The books' quantities are copied in at opening and stay frozen for the whole count.",
        warehouse: "Warehouse",
        choose: "Choose a warehouse",
        note: "Note (optional)",
        open: "Open the count",
        opening: "Opening...",
        warehouseRequired: "Choose a warehouse first.",
        openExists: "This warehouse already has a count that is not closed yet. Close it before opening another.",
    },
};

export default function NewAuditPage() {
    const { locale } = useI18n();
    const text = TEXT[locale === "ar" ? "ar" : "en"];
    const router = useRouter();

    const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
    const [warehouseId, setWarehouseId] = useState("");
    const [note, setNote] = useState("");
    const [opening, setOpening] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        api<Warehouse[]>("/warehouses")
            .then(setWarehouses)
            .catch(() => setWarehouses([]));
    }, []);

    const open = async () => {
        setError("");
        if (!warehouseId) {
            setError(text.warehouseRequired);
            return;
        }
        setOpening(true);
        try {
            const count = await api<{ id: string }>("/audits", {
                method: "POST",
                body: JSON.stringify({ warehouseId, note: note.trim() || null }),
            });
            router.push(`/dashboard/inventory/audits/${count.id}`);
        } catch (err) {
            if (err instanceof ApiError && err.status === 409) {
                setError(text.openExists);
            } else {
                setError(err instanceof ApiError ? err.message : String(err));
            }
        } finally {
            setOpening(false);
        }
    };

    return (
        <div className="mx-auto max-w-3xl space-y-6 px-4 py-8">
            <div>
                <h1 className="text-3xl font-bold tracking-tight">{text.title}</h1>
                <p className="text-muted-foreground mt-2">{text.subtitle}</p>
            </div>

            {error ? (
                <div className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
                    {error}
                </div>
            ) : null}

            <Card>
                <CardHeader>
                    <CardTitle>{text.warehouse}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="space-y-2">
                        <Label>{text.warehouse}</Label>
                        <select
                            className="h-10 w-full rounded-lg border bg-background px-3 text-sm"
                            value={warehouseId}
                            onChange={(event) => setWarehouseId(event.target.value)}
                        >
                            <option value="">{text.choose}</option>
                            {warehouses.map((warehouse) => (
                                <option key={warehouse.id} value={warehouse.id}>
                                    {warehouse.name} ({warehouse.code})
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="space-y-2">
                        <Label>{text.note}</Label>
                        <Input value={note} onChange={(event) => setNote(event.target.value)} />
                    </div>
                    <Button onClick={open} disabled={opening}>
                        {opening ? text.opening : text.open}
                    </Button>
                </CardContent>
            </Card>
        </div>
    );
}
