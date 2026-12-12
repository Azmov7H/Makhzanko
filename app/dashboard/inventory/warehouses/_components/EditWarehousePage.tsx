"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useI18n } from "@/lib/i18n/context";
import { api, ApiError } from "@/lib/api/v1";
import { toast } from "sonner";

type Warehouse = { id: string; name: string; code: string };

const TEXT = {
    ar: {
        title: "تعديل المخزن",
        subtitle: "تغيير الاسم أو الكود لا يمس الرصيد ولا الحركات ولا الفواتير المرتبطة به.",
        name: "اسم المخزن",
        code: "الكود",
        save: "حفظ",
        saving: "جارٍ الحفظ...",
        saved: "تم الحفظ.",
        back: "رجوع",
        nameRequired: "اسم المخزن مطلوب.",
        codeRequired: "الكود مطلوب.",
        duplicate: "يوجد مخزن آخر بنفس الكود.",
    },
    en: {
        title: "Edit warehouse",
        subtitle: "Renaming it or changing its code leaves the stock, the movements and every sale untouched.",
        name: "Warehouse name",
        code: "Code",
        save: "Save",
        saving: "Saving...",
        saved: "Saved.",
        back: "Back",
        nameRequired: "The warehouse name is required.",
        codeRequired: "The code is required.",
        duplicate: "Another warehouse already uses that code.",
    },
};

export default function EditWarehousePage({ warehouse }: { warehouse: Warehouse }) {
    const { locale } = useI18n();
    const text = TEXT[locale === "ar" ? "ar" : "en"];
    const router = useRouter();

    const [name, setName] = useState(warehouse.name);
    const [code, setCode] = useState(warehouse.code);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const save = async () => {
        setError("");
        if (!name.trim()) {
            setError(text.nameRequired);
            return;
        }
        if (!code.trim()) {
            setError(text.codeRequired);
            return;
        }
        setSaving(true);
        try {
            await api(`/warehouses/${warehouse.id}`, {
                method: "PATCH",
                body: JSON.stringify({ name: name.trim(), code: code.trim() }),
            });
            toast.success(text.saved);
            router.push("/dashboard/inventory/warehouses");
            router.refresh();
        } catch (err) {
            if (err instanceof ApiError && err.status === 409) {
                setError(text.duplicate);
            } else {
                setError(err instanceof ApiError ? err.message : String(err));
            }
        } finally {
            setSaving(false);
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
                    <CardTitle>{warehouse.name}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="warehouse-name">{text.name}</Label>
                        <Input
                            id="warehouse-name"
                            value={name}
                            onChange={(event) => setName(event.target.value)}
                        />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="warehouse-code">{text.code}</Label>
                        <Input
                            id="warehouse-code"
                            value={code}
                            onChange={(event) => setCode(event.target.value)}
                        />
                    </div>
                    <div className="flex gap-3">
                        <Button onClick={save} disabled={saving}>
                            {saving ? text.saving : text.save}
                        </Button>
                        <Button
                            variant="outline"
                            onClick={() => router.push("/dashboard/inventory/warehouses")}
                        >
                            {text.back}
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
