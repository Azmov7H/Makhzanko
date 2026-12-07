"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus, Receipt, RefreshCw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useI18n } from "@/lib/i18n/context";
import { api, ApiError } from "@/lib/api/v1";

type Expense = {
    id: string;
    amount: string;
    category: string;
    description: string;
    spentAt: string;
    note: string | null;
    createdAt: string;
};

const CATEGORIES = ["RENT", "UTILITIES", "SALARIES", "MARKETING", "MAINTENANCE", "SUPPLIES", "OTHER"] as const;

const TEXT = {
    en: {
        title: "Expenses",
        subtitle: "What the shop spent that is not stock.",
        add: "Add an expense",
        amount: "Amount",
        category: "Category",
        description: "Description",
        date: "Date",
        note: "Note",
        save: "Save expense",
        saving: "Saving...",
        cancel: "Cancel",
        count: (n: number) => `${n} expense${n === 1 ? "" : "s"}`,
        total: "Total",
        empty: "No expenses yet.",
        loading: "Loading expenses...",
        retry: "Try again",
        error: "Could not load expenses",
        saveError: "Could not save the expense",
        deleteError: "Could not delete the expense",
        remove: "Delete",
        categories: {
            RENT: "Rent",
            UTILITIES: "Utilities",
            SALARIES: "Salaries",
            MARKETING: "Marketing",
            MAINTENANCE: "Maintenance",
            SUPPLIES: "Supplies",
            OTHER: "Other",
        } as Record<string, string>,
    },
    ar: {
        title: "المصروفات",
        subtitle: "ما أنفقته من غير المخزون.",
        add: "إضافة مصروف",
        amount: "المبلغ",
        category: "التصنيف",
        description: "الوصف",
        date: "التاريخ",
        note: "ملاحظات",
        save: "حفظ المصروف",
        saving: "جارٍ الحفظ...",
        cancel: "إلغاء",
        count: (n: number) => `${n} مصروف`,
        total: "الإجمالي",
        empty: "لا توجد مصروفات بعد.",
        loading: "جارٍ تحميل المصروفات...",
        retry: "حاول مرة أخرى",
        error: "تعذّر تحميل المصروفات",
        saveError: "تعذّر حفظ المصروف",
        deleteError: "تعذّر حذف المصروف",
        remove: "حذف",
        categories: {
            RENT: "إيجار",
            UTILITIES: "مرافق",
            SALARIES: "رواتب",
            MARKETING: "تسويق",
            MAINTENANCE: "صيانة",
            SUPPLIES: "مستلزمات",
            OTHER: "أخرى",
        } as Record<string, string>,
    },
};

function money(value: string | number) {
    const n = Number(value);
    if (!Number.isFinite(n)) return String(value);
    return n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function ExpensesManager() {
    const { locale } = useI18n();
    const isArabic = locale === "ar";
    const text = TEXT[isArabic ? "ar" : "en"];

    const [expenses, setExpenses] = useState<Expense[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [formOpen, setFormOpen] = useState(false);
    const [saving, setSaving] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);
    const [deleting, setDeleting] = useState<string | null>(null);
    const [form, setForm] = useState({
        amount: "",
        category: "OTHER",
        description: "",
        date: "",
        note: "",
    });

    const load = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            setExpenses(await api<Expense[]>("/expenses"));
        } catch (cause) {
            setError(cause instanceof ApiError ? cause.message : text.error);
        } finally {
            setLoading(false);
        }
    }, [text.error]);

    useEffect(() => {
        void load();
    }, [load]);

    const total = useMemo(
        () => expenses.reduce((sum, row) => sum + Number(row.amount), 0),
        [expenses],
    );

    async function submit(event: React.FormEvent) {
        event.preventDefault();
        setSaving(true);
        setFormError(null);
        try {
            const created = await api<Expense>("/expenses", {
                method: "POST",
                body: JSON.stringify({
                    amount: form.amount,
                    category: form.category,
                    description: form.description,
                    spentAt: form.date || undefined,
                    note: form.note || undefined,
                }),
            });
            setExpenses((current) => [created, ...current]);
            setForm({ amount: "", category: "OTHER", description: "", date: "", note: "" });
            setFormOpen(false);
        } catch (cause) {
            setFormError(cause instanceof ApiError ? cause.message : text.saveError);
        } finally {
            setSaving(false);
        }
    }

    async function remove(row: Expense) {
        setDeleting(row.id);
        setError(null);
        try {
            await api(`/expenses/${row.id}`, { method: "DELETE" });
            setExpenses((current) => current.filter((item) => item.id !== row.id));
        } catch (cause) {
            setError(cause instanceof ApiError ? cause.message : text.deleteError);
        } finally {
            setDeleting(null);
        }
    }

    return (
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pb-20 space-y-6 text-start">
            <div>
                <h1 className="text-3xl font-bold flex items-center gap-3">
                    <Receipt className="h-7 w-7 text-primary" />
                    {text.title}
                </h1>
                <p className="text-muted-foreground mt-1">{text.subtitle}</p>
            </div>

            <Card>
                <CardHeader className="flex flex-row items-center justify-between gap-3 flex-wrap">
                    <div>
                        <CardTitle className="text-lg">{text.count(expenses.length)}</CardTitle>
                        <p className="text-sm text-muted-foreground mt-1">
                            {text.total}: {money(total)}
                        </p>
                    </div>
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
                                    <Label htmlFor="category">{text.category}</Label>
                                    <select
                                        id="category"
                                        className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                                        value={form.category}
                                        onChange={(event) => setForm({ ...form, category: event.target.value })}
                                    >
                                        {CATEGORIES.map((category) => (
                                            <option key={category} value={category}>
                                                {text.categories[category]}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div className="space-y-1">
                                    <Label htmlFor="description">{text.description}</Label>
                                    <Input
                                        id="description"
                                        value={form.description}
                                        onChange={(event) => setForm({ ...form, description: event.target.value })}
                                        required
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label htmlFor="date">{text.date}</Label>
                                    <Input
                                        id="date"
                                        type="date"
                                        value={form.date}
                                        onChange={(event) => setForm({ ...form, date: event.target.value })}
                                    />
                                </div>
                            </div>
                            <div className="space-y-1">
                                <Label htmlFor="note">{text.note}</Label>
                                <Input
                                    id="note"
                                    value={form.note}
                                    onChange={(event) => setForm({ ...form, note: event.target.value })}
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
                    ) : expenses.length === 0 ? (
                        <p className="text-sm text-muted-foreground">{text.empty}</p>
                    ) : (
                        <ul className="divide-y rounded-lg border">
                            {expenses.map((row) => (
                                <li key={row.id} className="flex items-center justify-between gap-3 p-3">
                                    <div className="min-w-0">
                                        <p className="font-medium truncate">{row.description}</p>
                                        <p className="text-xs text-muted-foreground">
                                            {row.spentAt.slice(0, 10)} · {text.categories[row.category] ?? row.category}
                                            {row.note ? ` · ${row.note}` : ""}
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-3 shrink-0">
                                        <span className="font-bold">{money(row.amount)}</span>
                                        <Button
                                            size="sm"
                                            variant="ghost"
                                            disabled={deleting === row.id}
                                            onClick={() => void remove(row)}
                                            aria-label={text.remove}
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
