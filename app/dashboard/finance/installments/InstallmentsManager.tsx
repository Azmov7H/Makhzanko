"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarClock, Check, Plus, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useI18n } from "@/lib/i18n/context";
import { api, ApiError } from "@/lib/api/v1";

type Installment = {
    id: string;
    amount: string;
    dueDate: string;
    status: "unpaid" | "paid" | "cancelled";
    customerId: string | null;
    supplierId: string | null;
    notes: string | null;
    settledAt: string | null;
    createdAt: string;
};

type Party = { id: string; name: string };

type Filter = "all" | "collections" | "repayments";

const TEXT = {
    en: {
        title: "Installments",
        subtitle: "What you still have to collect from customers and repay to suppliers.",
        add: "Add an installment",
        amount: "Amount",
        dueDate: "Due date",
        party: "Party",
        customer: "Customer",
        supplier: "Supplier",
        chooseCustomer: "Choose a customer",
        chooseSupplier: "Choose a supplier",
        notes: "Notes",
        save: "Save installment",
        saving: "Saving...",
        cancel: "Cancel",
        all: "All",
        collections: "Collections",
        repayments: "Repayments",
        toCollect: "To collect",
        toRepay: "To repay",
        overdue: "Overdue",
        empty: "No installments yet.",
        loading: "Loading installments...",
        retry: "Try again",
        settle: "Mark as settled",
        settled: "Settled",
        due: "Due",
        count: (n: number) => `${n} installment${n === 1 ? "" : "s"}`,
        error: "Could not load installments",
        saveError: "Could not save the installment",
        settleError: "Could not settle the installment",
        cancelled: "Cancelled",
        cancelError: "Could not cancel the installment",
        noParties: "Add a customer or a supplier first.",
    },
    ar: {
        title: "الأقساط",
        subtitle: "ما بقي لك تحصيله من العملاء وما بقي عليك سداده للموردين.",
        add: "إضافة قسط",
        amount: "المبلغ",
        dueDate: "تاريخ الاستحقاق",
        party: "الطرف",
        customer: "عميل",
        supplier: "مورد",
        chooseCustomer: "اختر عميلاً",
        chooseSupplier: "اختر مورداً",
        notes: "ملاحظات",
        save: "حفظ القسط",
        saving: "جارٍ الحفظ...",
        cancel: "إلغاء",
        all: "الكل",
        collections: "تحصيل",
        repayments: "سداد",
        toCollect: "للتحصيل",
        toRepay: "للسداد",
        overdue: "متأخر",
        empty: "لا توجد أقساط بعد.",
        loading: "جارٍ تحميل الأقساط...",
        retry: "حاول مرة أخرى",
        settle: "تسجيل السداد",
        settled: "مسدَّد",
        due: "الاستحقاق",
        count: (n: number) => `${n} قسط`,
        error: "تعذّر تحميل الأقساط",
        saveError: "تعذّر حفظ القسط",
        settleError: "تعذّر تسجيل السداد",
        cancelled: "ملغى",
        cancelError: "تعذّر إلغاء القسط",
        noParties: "أضف عميلاً أو مورداً أولاً.",
    },
};

function money(value: string) {
    const n = Number(value);
    if (!Number.isFinite(n)) return value;
    return n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function day(value: string) {
    return value.slice(0, 10);
}

export function InstallmentsManager() {
    const { locale } = useI18n();
    const isArabic = locale === "ar";
    const text = TEXT[isArabic ? "ar" : "en"];

    const [installments, setInstallments] = useState<Installment[]>([]);
    const [customers, setCustomers] = useState<Party[]>([]);
    const [suppliers, setSuppliers] = useState<Party[]>([]);
    const [filter, setFilter] = useState<Filter>("all");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [formOpen, setFormOpen] = useState(false);
    const [saving, setSaving] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);
    const [settling, setSettling] = useState<string | null>(null);
    const [form, setForm] = useState({
        amount: "",
        dueDate: "",
        party: "customer" as "customer" | "supplier",
        partyId: "",
        notes: "",
    });

    const load = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const [rows, customerRows, supplierRows] = await Promise.all([
                api<Installment[]>("/installments"),
                api<Party[]>("/customers"),
                api<Party[]>("/suppliers"),
            ]);
            setInstallments(rows);
            setCustomers(customerRows);
            setSuppliers(supplierRows);
        } catch (cause) {
            setError(cause instanceof ApiError ? cause.message : text.error);
        } finally {
            setLoading(false);
        }
    }, [text.error]);

    useEffect(() => {
        void load();
    }, [load]);

    const visible = useMemo(() => {
        if (filter === "collections") return installments.filter((row) => row.customerId);
        if (filter === "repayments") return installments.filter((row) => row.supplierId);
        return installments;
    }, [filter, installments]);

    const open = installments.filter((row) => row.status === "unpaid");
    const toCollect = open
        .filter((row) => row.customerId)
        .reduce((sum, row) => sum + Number(row.amount), 0);
    const toRepay = open
        .filter((row) => row.supplierId)
        .reduce((sum, row) => sum + Number(row.amount), 0);
    const overdue = open.filter((row) => day(row.dueDate) < new Date().toISOString().slice(0, 10)).length;

    function partyName(row: Installment) {
        if (row.customerId) {
            return customers.find((c) => c.id === row.customerId)?.name ?? "";
        }
        if (row.supplierId) {
            return suppliers.find((s) => s.id === row.supplierId)?.name ?? "";
        }
        return "";
    }

    async function submit(event: React.FormEvent) {
        event.preventDefault();
        setSaving(true);
        setFormError(null);
        try {
            const created = await api<Installment>("/installments", {
                method: "POST",
                body: JSON.stringify({
                    amount: form.amount,
                    dueDate: form.dueDate,
                    customerId: form.party === "customer" ? form.partyId : undefined,
                    supplierId: form.party === "supplier" ? form.partyId : undefined,
                    notes: form.notes || undefined,
                }),
            });
            setInstallments((current) => [created, ...current]);
            setForm({ amount: "", dueDate: "", party: "customer", partyId: "", notes: "" });
            setFormOpen(false);
        } catch (cause) {
            setFormError(cause instanceof ApiError ? cause.message : text.saveError);
        } finally {
            setSaving(false);
        }
    }

    async function cancel(row: Installment) {
        setError(null);
        try {
            const cancelled = await api<Installment>(`/installments/${row.id}/cancel`, { method: "POST" });
            setInstallments((current) => current.map((item) => (item.id === row.id ? cancelled : item)));
        } catch (cause) {
            setError(cause instanceof ApiError ? cause.message : text.cancelError);
        }
    }

    async function settle(row: Installment) {
        setSettling(row.id);
        setError(null);
        try {
            const settled = await api<Installment>(`/installments/${row.id}/settle`, { method: "POST" });
            setInstallments((current) => current.map((item) => (item.id === row.id ? settled : item)));
        } catch (cause) {
            setError(cause instanceof ApiError ? cause.message : text.settleError);
        } finally {
            setSettling(null);
        }
    }

    const partyOptions = form.party === "customer" ? customers : suppliers;
    const noParties = customers.length === 0 && suppliers.length === 0;

    return (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pb-20 space-y-6 text-start">
            <div>
                <h1 className="text-3xl font-bold flex items-center gap-3">
                    <CalendarClock className="h-7 w-7 text-primary" />
                    {text.title}
                </h1>
                <p className="text-muted-foreground mt-1">{text.subtitle}</p>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm text-muted-foreground">{text.toCollect}</CardTitle>
                    </CardHeader>
                    <CardContent className="text-2xl font-bold">{money(String(toCollect))}</CardContent>
                </Card>
                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm text-muted-foreground">{text.toRepay}</CardTitle>
                    </CardHeader>
                    <CardContent className="text-2xl font-bold">{money(String(toRepay))}</CardContent>
                </Card>
                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm text-muted-foreground">{text.overdue}</CardTitle>
                    </CardHeader>
                    <CardContent className="text-2xl font-bold">{overdue}</CardContent>
                </Card>
            </div>

            <Card>
                <CardHeader className="flex flex-row items-center justify-between gap-3 flex-wrap">
                    <CardTitle className="text-lg">{text.count(installments.length)}</CardTitle>
                    <div className="flex items-center gap-2">
                        <Button variant="outline" size="sm" onClick={() => void load()} className="gap-2">
                            <RefreshCw className="h-4 w-4" />
                            {text.retry}
                        </Button>
                        <Button size="sm" onClick={() => setFormOpen((value) => !value)} className="gap-2">
                            <Plus className="h-4 w-4" />
                            {text.add}
                        </Button>
                    </div>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="flex items-center gap-2 flex-wrap">
                        {(["all", "collections", "repayments"] as Filter[]).map((key) => (
                            <Button
                                key={key}
                                size="sm"
                                variant={filter === key ? "default" : "outline"}
                                onClick={() => setFilter(key)}
                            >
                                {text[key]}
                            </Button>
                        ))}
                    </div>

                    {formOpen ? (
                        <form onSubmit={submit} className="rounded-lg border p-4 space-y-3">
                            <div className="grid gap-3 sm:grid-cols-2">
                                <div className="space-y-1">
                                    <Label htmlFor="amount">{text.amount}</Label>
                                    <Input
                                        id="amount"
                                        inputMode="decimal"
                                        value={form.amount}
                                        onChange={(event) => setForm({ ...form, amount: event.target.value })}
                                        required
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label htmlFor="dueDate">{text.dueDate}</Label>
                                    <Input
                                        id="dueDate"
                                        type="date"
                                        value={form.dueDate}
                                        onChange={(event) => setForm({ ...form, dueDate: event.target.value })}
                                        required
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label htmlFor="party">{text.party}</Label>
                                    <select
                                        id="party"
                                        className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                                        value={form.party}
                                        onChange={(event) =>
                                            setForm({
                                                ...form,
                                                party: event.target.value as "customer" | "supplier",
                                                partyId: "",
                                            })
                                        }
                                    >
                                        <option value="customer">{text.customer}</option>
                                        <option value="supplier">{text.supplier}</option>
                                    </select>
                                </div>
                                <div className="space-y-1">
                                    <Label htmlFor="partyId">{form.party === "customer" ? text.customer : text.supplier}</Label>
                                    <select
                                        id="partyId"
                                        className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                                        value={form.partyId}
                                        onChange={(event) => setForm({ ...form, partyId: event.target.value })}
                                        required
                                    >
                                        <option value="">
                                            {form.party === "customer" ? text.chooseCustomer : text.chooseSupplier}
                                        </option>
                                        {partyOptions.map((option) => (
                                            <option key={option.id} value={option.id}>
                                                {option.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                            <div className="space-y-1">
                                <Label htmlFor="notes">{text.notes}</Label>
                                <Input
                                    id="notes"
                                    value={form.notes}
                                    onChange={(event) => setForm({ ...form, notes: event.target.value })}
                                />
                            </div>
                            {formError ? <p className="text-sm text-destructive">{formError}</p> : null}
                            <div className="flex items-center gap-2">
                                <Button type="submit" disabled={saving}>
                                    {saving ? text.saving : text.save}
                                </Button>
                                <Button type="button" variant="ghost" onClick={() => setFormOpen(false)}>
                                    {text.cancel}
                                </Button>
                            </div>
                        </form>
                    ) : null}

                    {error ? (
                        <div className="rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm">
                            {error}
                        </div>
                    ) : null}

                    {loading ? (
                        <p className="text-sm text-muted-foreground">{text.loading}</p>
                    ) : visible.length === 0 ? (
                        <p className="text-sm text-muted-foreground">{text.empty}</p>
                    ) : (
                        <ul className="divide-y rounded-lg border">
                            {visible.map((row) => (
                                <li key={row.id} className="flex items-center justify-between gap-3 p-3">
                                    <div className="min-w-0">
                                        <p className="font-medium truncate">{partyName(row)}</p>
                                        <p className="text-xs text-muted-foreground">
                                            {text.due}: {day(row.dueDate)}
                                            {row.notes ? ` · ${row.notes}` : ""}
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-3 shrink-0">
                                        <span className="font-bold">{money(row.amount)}</span>
                                        {row.status === "paid" ? (
                                            <span className="text-xs text-muted-foreground flex items-center gap-1">
                                                <Check className="h-4 w-4" />
                                                {text.settled}
                                            </span>
                                        ) : row.status === "cancelled" ? (
                                            <span className="rounded-full bg-destructive/10 px-2 py-0.5 text-[11px] font-bold text-destructive">
                                                {text.cancelled}
                                            </span>
                                        ) : (
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                disabled={settling === row.id}
                                                onClick={() => void settle(row)}
                                            >
                                                {text.settle}
                                            </Button>
                                        )}
                                        {row.status !== "cancelled" && (
                                            <Button
                                                size="sm"
                                                variant="ghost"
                                                className="text-destructive"
                                                onClick={() => void cancel(row)}
                                            >
                                                {text.cancel}
                                            </Button>
                                        )}
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}

                    {noParties ? (
                        <p className="text-xs text-muted-foreground">{text.noParties}</p>
                    ) : null}
                </CardContent>
            </Card>
        </div>
    );
}
