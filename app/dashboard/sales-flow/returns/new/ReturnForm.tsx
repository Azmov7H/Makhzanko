"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { DateField } from "@/components/ui/date-field";
import { Label } from "@/components/ui/label";
import { useI18n } from "@/lib/i18n/context";
import { api, ApiError } from "@/lib/api/v1";
import { formatCurrency } from "@/lib/utils";
import { formatDate } from "@/lib/dates";

type Customer = { id: string; name: string };
type Product = { id: string; sku: string; name: string };
type Sale = {
    id: string;
    number: number;
    customerId: string | null;
    total: string;
    paid: boolean;
    createdAt: string;
    voidedAt: string | null;
    returnedTotal: string;
};
type SaleItem = {
    id: string;
    productId: string;
    quantity: string;
    unitPrice: string;
    lineTotal: string;
    returnedQuantity: string;
};
type SaleReturn = {
    id: string;
    number: number;
    total: string;
    credited: string;
    cash: string;
    method: string;
    reason: string | null;
    createdAt: string;
};
type SaleDetail = Sale & { items: SaleItem[]; returns: SaleReturn[] };

const TEXT = {
    ar: {
        title: "تسجيل مرتجع",
        subtitle: "اختر الفاتورة التي رجع منها الصنف، ثم حدد الكمية وطريقة التسوية.",
        findSale: "ابحث عن الفاتورة",
        customer: "العميل",
        anyCustomer: "أي عميل",
        product: "الصنف",
        anyProduct: "أي صنف",
        from: "من تاريخ",
        to: "إلى تاريخ",
        search: "بحث",
        searching: "جارٍ البحث...",
        noSales: "لا توجد فاتورة مطابقة لهذا البحث.",
        noSalesHelp: "جرّب عميلًا آخر، أو ابحث بالصنف خلال مدة أوسع، أو اترك التاريخ فارغًا. المرتجع لازم يكون مرتبط بفاتورة مسجّلة: لو البيع نفسه مش مسجّل في البرنامج، ما ينفعش يتسجل مرتجع، وسجّل الصنف كتسوية مخزون بدل كده.",
        saleNumber: "فاتورة",
        saleDate: "التاريخ",
        saleTotal: "الإجمالي",
        alreadyReturned: "مرتجع سابقًا",
        paid: "مدفوعة",
        unpaid: "آجلة",
        cancelled: "ملغاة",
        choose: "اختيار",
        lines: "الأصناف التي رجعت",
        quantity: "الكمية",
        sold: "المباع",
        returned: "المرتجع سابقًا",
        canReturn: "المتاح",
        method: "طريقة التسوية",
        credit: "خصم من المديونية",
        cash: "نقدي من الدرج",
        creditHint: "ينقص ما على العميل من هذا الصنف.",
        cashHint: "يخرج من درج النقدية.",
        methodRequired: "اختر طريقة التسوية قبل الحفظ.",
        reason: "سبب الإرجاع",
        reasonHint: "مثال: المقاس غلط، الصنف تالف.",
        total: "إجمالي المرتجع",
        credited: "يخصم من المديونية",
        cashOut: "نقدي للعميل",
        debtBefore: "المديونية الحالية",
        debtAfter: "المديونية بعد المرتجع",
        remainderNote: "أي مبلغ لا تقابله مديونية يُرد نقدًا.",
        save: "حفظ المرتجع",
        saving: "جارٍ الحفظ...",
        cancel: "إلغاء",
        emptyLine: "أدخل كمية في صنف واحد على الأقل.",
        tooMuch: "الكمية أكبر من المتاح في هذا الصنف.",
        back: "رجوع",
        done: "تم تسجيل المرتجع.",
    },
    en: {
        title: "Record a return",
        subtitle: "Pick the sale the goods came back from, then the quantity and how it is settled.",
        findSale: "Find the sale",
        customer: "Customer",
        anyCustomer: "Any customer",
        product: "Product",
        anyProduct: "Any product",
        from: "From",
        to: "To",
        search: "Search",
        searching: "Searching...",
        noSales: "No sale matches this search.",
        noSalesHelp: "Try another customer, search by product over a wider range, or leave the dates empty. A return has to point at a sale that is in the system: if the sale was never recorded here, it cannot be entered as a return - record the goods as a stock adjustment instead.",
        saleNumber: "Sale",
        saleDate: "Date",
        saleTotal: "Total",
        alreadyReturned: "Returned so far",
        paid: "Paid",
        unpaid: "Unpaid",
        cancelled: "Cancelled",
        choose: "Choose",
        lines: "What came back",
        quantity: "Quantity",
        sold: "Sold",
        returned: "Already back",
        canReturn: "Available",
        method: "How it is settled",
        credit: "Against what is owed",
        cash: "Cash from the till",
        creditHint: "Lowers what the customer owes on this sale.",
        cashHint: "Leaves the cash drawer.",
        methodRequired: "Choose how the return is settled before saving.",
        reason: "Why it came back",
        reasonHint: "For example: wrong size, damaged item.",
        total: "Return total",
        credited: "Cancels debt",
        cashOut: "Cash to the customer",
        debtBefore: "Owed now",
        debtAfter: "Owed after the return",
        remainderNote: "Anything that cannot cancel real debt is paid in cash.",
        save: "Save the return",
        saving: "Saving...",
        cancel: "Cancel",
        emptyLine: "Enter a quantity on at least one line.",
        tooMuch: "That is more than is available on this line.",
        back: "Back",
        done: "The return is recorded.",
    },
};

function money(value: string | number) {
    return formatCurrency(typeof value === "number" ? value : Number(value || 0));
}

export default function ReturnForm() {
    const { locale } = useI18n();
    const text = TEXT[locale === "ar" ? "ar" : "en"];
    const router = useRouter();

    const [customers, setCustomers] = useState<Customer[]>([]);
    const [products, setProducts] = useState<Product[]>([]);

    const [customerId, setCustomerId] = useState("");
    const [productId, setProductId] = useState("");
    const [from, setFrom] = useState("");
    const [to, setTo] = useState("");

    const [sales, setSales] = useState<Sale[]>([]);
    const [searching, setSearching] = useState(false);
    const [searched, setSearched] = useState(false);

    const [sale, setSale] = useState<SaleDetail | null>(null);
    const [quantities, setQuantities] = useState<Record<string, string>>({});
    const [method, setMethod] = useState<"credit" | "cash" | "">("");
    const [reason, setReason] = useState("");
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        api<Customer[]>("/customers")
            .then(setCustomers)
            .catch(() => setCustomers([]));
        api<Product[]>("/products")
            .then(setProducts)
            .catch(() => setProducts([]));
    }, []);

    const search = useCallback(async () => {
        setSearching(true);
        setError("");
        setSale(null);
        try {
            const params = new URLSearchParams();
            if (customerId) params.set("customerId", customerId);
            if (productId) params.set("productId", productId);
            if (from) params.set("from", from);
            if (to) params.set("to", to);
            const rows = await api<Sale[]>(`/sales?${params.toString()}`);
            setSales(rows);
            setSearched(true);
        } catch (err) {
            setError(err instanceof ApiError ? err.message : String(err));
            setSales([]);
        } finally {
            setSearching(false);
        }
    }, [customerId, productId, from, to]);

    const openSale = useCallback(async (id: string) => {
        setError("");
        setMethod("");
        setQuantities({});
        try {
            const detail = await api<SaleDetail>(`/sales/${id}`);
            setSale(detail);
            setSearched(false);
            setSales([]);
        } catch (err) {
            setError(err instanceof ApiError ? err.message : String(err));
        }
    }, []);

    const lines = useMemo(() => {
        if (!sale) return [];
        return sale.items.map((item) => {
            const available = Number(item.quantity) - Number(item.returnedQuantity);
            const typed = Number(quantities[item.id] ?? "");
            const quantity = Number.isFinite(typed) && typed > 0 ? typed : 0;
            return { item, available, quantity };
        });
    }, [sale, quantities]);

    const total = lines.reduce(
        (sum, line) => sum + line.quantity * Number(line.item.unitPrice),
        0
    );

    const creditedSoFar = sale
        ? sale.returns.reduce((sum, ret) => sum + Number(ret.credited), 0)
        : 0;
    const debt = sale && !sale.paid ? Math.max(0, Number(sale.total) - creditedSoFar) : 0;
    const credit = method === "credit" ? Math.min(total, debt) : 0;
    const cash = Math.max(0, total - credit);
    const debtAfter = Math.max(0, debt - credit);

    const tooMuch = lines.some((line) => line.quantity > line.available + 0.0005);
    const hasLine = lines.some((line) => line.quantity > 0);

    const save = async () => {
        if (!sale) return;
        setError("");
        if (!hasLine) {
            setError(text.emptyLine);
            return;
        }
        if (tooMuch) {
            setError(text.tooMuch);
            return;
        }
        if (!method) {
            setError(text.methodRequired);
            return;
        }
        setSaving(true);
        try {
            await api("/returns", {
                method: "POST",
                body: JSON.stringify({
                    saleId: sale.id,
                    method,
                    reason: reason.trim() || null,
                    items: lines
                        .filter((line) => line.quantity > 0)
                        .map((line) => ({
                            saleItemId: line.item.id,
                            quantity: String(line.quantity),
                        })),
                }),
            });
            router.push("/dashboard/sales-flow/returns");
            router.refresh();
        } catch (err) {
            setError(err instanceof ApiError ? err.message : String(err));
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-3xl font-bold tracking-tight">{text.title}</h1>
                <p className="text-muted-foreground mt-2">{text.subtitle}</p>
            </div>

            {error ? (
                <div className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
                    {error}
                </div>
            ) : null}

            {!sale ? (
                <Card>
                    <CardHeader>
                        <CardTitle>{text.findSale}</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            <div className="space-y-2">
                                <Label>{text.customer}</Label>
                                <select
                                    className="h-10 w-full rounded-lg border bg-background px-3 text-sm"
                                    value={customerId}
                                    onChange={(event) => setCustomerId(event.target.value)}
                                >
                                    <option value="">{text.anyCustomer}</option>
                                    {customers.map((customer) => (
                                        <option key={customer.id} value={customer.id}>
                                            {customer.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="space-y-2">
                                <Label>{text.product}</Label>
                                <select
                                    className="h-10 w-full rounded-lg border bg-background px-3 text-sm"
                                    value={productId}
                                    onChange={(event) => setProductId(event.target.value)}
                                >
                                    <option value="">{text.anyProduct}</option>
                                    {products.map((product) => (
                                        <option key={product.id} value={product.id}>
                                            {product.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="space-y-2">
                                <Label>{text.from}</Label>
                                <DateField
                                    value={from}
                                    onChange={setFrom}
                                    placeholder={locale === "ar" ? "يوم/شهر/سنة" : "dd/mm/yyyy"}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>{text.to}</Label>
                                <DateField
                                    value={to}
                                    onChange={setTo}
                                    placeholder={locale === "ar" ? "يوم/شهر/سنة" : "dd/mm/yyyy"}
                                />
                            </div>
                        </div>
                        <Button onClick={search} disabled={searching}>
                            <Search className="me-2 h-4 w-4" />
                            {searching ? text.searching : text.search}
                        </Button>

                        {searched && sales.length === 0 ? (
                            <div className="rounded-xl border bg-muted/40 px-4 py-3">
                                <p className="font-medium">{text.noSales}</p>
                                <p className="mt-1 text-sm text-muted-foreground">{text.noSalesHelp}</p>
                            </div>
                        ) : null}

                        {sales.length > 0 ? (
                            <div className="divide-y rounded-xl border">
                                {sales.map((row) => (
                                    <div
                                        key={row.id}
                                        className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                                    >
                                        <div className="space-y-1">
                                            <p className="font-semibold">
                                                {text.saleNumber} #{row.number}
                                            </p>
                                            <p className="text-xs text-muted-foreground">
                                                {formatDate(row.createdAt, locale)} ·{" "}
                                                {row.voidedAt
                                                    ? text.cancelled
                                                    : row.paid
                                                      ? text.paid
                                                      : text.unpaid}
                                            </p>
                                        </div>
                                        <div className="text-sm">
                                            {text.saleTotal}: {money(row.total)}
                                            {Number(row.returnedTotal) > 0 ? (
                                                <span className="text-muted-foreground">
                                                    {" "}
                                                    · {text.alreadyReturned}: {money(row.returnedTotal)}
                                                </span>
                                            ) : null}
                                        </div>
                                        <Button variant="outline" onClick={() => openSale(row.id)}>
                                            {text.choose}
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        ) : null}
                    </CardContent>
                </Card>
            ) : (
                <div className="space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>
                                {text.saleNumber} #{sale.number} · {formatDate(sale.createdAt, locale)}
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid gap-4 text-sm sm:grid-cols-3">
                                <div>
                                    <p className="text-muted-foreground">{text.saleTotal}</p>
                                    <p className="font-semibold">{money(sale.total)}</p>
                                </div>
                                <div>
                                    <p className="text-muted-foreground">{text.debtBefore}</p>
                                    <p className="font-semibold">{money(debt)}</p>
                                </div>
                                <div>
                                    <p className="text-muted-foreground">{text.method}</p>
                                    <p className="font-semibold">
                                        {sale.paid ? text.paid : text.unpaid}
                                    </p>
                                </div>
                            </div>

                            <div className="space-y-3">
                                <p className="font-semibold">{text.lines}</p>
                                {lines.map(({ item, available }) => {
                                    const product = products.find((row) => row.id === item.productId);
                                    return (
                                        <div
                                            key={item.id}
                                            className="flex flex-wrap items-center justify-between gap-3 rounded-lg border px-4 py-3"
                                        >
                                            <div>
                                                <p className="font-medium">
                                                    {product ? product.name : item.productId}
                                                </p>
                                                <p className="text-xs text-muted-foreground">
                                                    {text.sold}: {item.quantity} · {text.returned}:{" "}
                                                    {item.returnedQuantity} · {text.canReturn}:{" "}
                                                    {available} · {money(item.unitPrice)}
                                                </p>
                                            </div>
                                            <div className="w-28">
                                                <Input
                                                    type="number"
                                                    min="0"
                                                    step="0.001"
                                                    max={available}
                                                    value={quantities[item.id] ?? ""}
                                                    onChange={(event) =>
                                                        setQuantities((current) => ({
                                                            ...current,
                                                            [item.id]: event.target.value,
                                                        }))
                                                    }
                                                    placeholder="0"
                                                />
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>

                            <div className="space-y-3">
                                <p className="font-semibold">{text.method}</p>
                                <div className="grid gap-3 sm:grid-cols-2">
                                    {(sale.paid
                                        ? (["cash", "credit"] as const)
                                        : (["credit", "cash"] as const)
                                    ).map((option) => (
                                        <button
                                            key={option}
                                            type="button"
                                            onClick={() => setMethod(option)}
                                            className={`rounded-xl border px-4 py-3 text-start transition ${
                                                method === option
                                                    ? "border-primary bg-primary/5"
                                                    : "hover:border-primary/40"
                                            }`}
                                        >
                                            <p className="font-semibold">
                                                {option === "credit" ? text.credit : text.cash}
                                            </p>
                                            <p className="text-xs text-muted-foreground">
                                                {option === "credit" ? text.creditHint : text.cashHint}
                                            </p>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label>{text.reason}</Label>
                                <Input
                                    value={reason}
                                    onChange={(event) => setReason(event.target.value)}
                                    placeholder={text.reasonHint}
                                />
                            </div>

                            <div className="rounded-xl border bg-muted/40 px-4 py-3 text-sm">
                                <div className="flex justify-between">
                                    <span>{text.total}</span>
                                    <span className="font-semibold">{money(total)}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span>{text.credited}</span>
                                    <span>{money(credit)}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span>{text.cashOut}</span>
                                    <span>{money(cash)}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span>{text.debtAfter}</span>
                                    <span>{money(debtAfter)}</span>
                                </div>
                                <p className="mt-2 text-xs text-muted-foreground">{text.remainderNote}</p>
                            </div>

                            <div className="flex gap-3">
                                <Button onClick={save} disabled={saving}>
                                    {saving ? text.saving : text.save}
                                </Button>
                                <Button
                                    variant="outline"
                                    onClick={() => {
                                        setSale(null);
                                        setSearched(true);
                                    }}
                                >
                                    {text.back}
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            )}
        </div>
    );
}
