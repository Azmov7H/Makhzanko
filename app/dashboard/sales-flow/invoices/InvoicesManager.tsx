"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronDown, Printer, Receipt, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useI18n } from "@/lib/i18n/context";
import { api, ApiError } from "@/lib/api/v1";

type Sale = {
    id: string;
    number: number;
    customerId: string | null;
    warehouseId: string;
    total: string;
    note: string | null;
    createdAt: string;
};

type SaleItem = {
    id: string;
    productId: string;
    quantity: string;
    unitPrice: string;
    lineTotal: string;
};

type SaleDetail = Sale & { items: SaleItem[] };
type Customer = { id: string; name: string };
type Product = { id: string; sku: string; name: string };

const TEXT = {
    en: {
        title: "Invoices",
        subtitle: "Every invoice is a recorded sale. Open one to see its lines and print it.",
        number: "Invoice",
        date: "Date",
        customer: "Customer",
        total: "Total",
        walkIn: "Walk-in customer",
        product: "Product",
        quantity: "Qty",
        price: "Unit price",
        line: "Line total",
        print: "Print",
        empty: "No sales yet, so no invoices yet.",
        loading: "Loading invoices...",
        retry: "Try again",
        count: (n: number) => `${n} invoice${n === 1 ? "" : "s"}`,
        note: "Payments and invoice status are not recorded yet; a sale is the invoice.",
    },
    ar: {
        title: "الفواتير",
        subtitle: "كل فاتورة هي عملية بيع مسجلة. افتح أي فاتورة لترى بنودها وتطبعها.",
        number: "فاتورة",
        date: "التاريخ",
        customer: "العميل",
        total: "الإجمالي",
        walkIn: "عميل نقدي",
        product: "المنتج",
        quantity: "الكمية",
        price: "سعر الوحدة",
        line: "إجمالي البند",
        print: "طباعة",
        empty: "لا توجد مبيعات بعد، فلا فواتير بعد.",
        loading: "جارٍ تحميل الفواتير...",
        retry: "حاول مرة أخرى",
        count: (n: number) => `${n} فاتورة`,
        note: "الدفع وحالة الفاتورة غير مسجلين بعد؛ الفاتورة هي عملية البيع نفسها.",
    },
};

export function InvoicesManager() {
    const { locale } = useI18n();
    const isArabic = locale === "ar";
    const text = TEXT[isArabic ? "ar" : "en"];

    const [sales, setSales] = useState<Sale[]>([]);
    const [customers, setCustomers] = useState<Record<string, string>>({});
    const [products, setProducts] = useState<Record<string, Product>>({});
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [openId, setOpenId] = useState<string | null>(null);
    const [detail, setDetail] = useState<SaleDetail | null>(null);

    const load = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const [saleList, customerList, productList] = await Promise.all([
                api<Sale[]>("/sales"),
                api<Customer[]>("/customers"),
                api<Product[]>("/products"),
            ]);
            setSales(saleList);
            setCustomers(Object.fromEntries(customerList.map((row) => [row.id, row.name])));
            setProducts(Object.fromEntries(productList.map((row) => [row.id, row])));
        } catch (cause) {
            setError(cause instanceof ApiError ? cause.message : "Could not load invoices");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void load();
    }, [load]);

    async function toggle(sale: Sale) {
        if (openId === sale.id) {
            setOpenId(null);
            setDetail(null);
            return;
        }
        setOpenId(sale.id);
        setDetail(null);
        try {
            setDetail(await api<SaleDetail>(`/sales/${sale.id}`));
        } catch (cause) {
            setError(cause instanceof ApiError ? cause.message : "Could not load the invoice");
        }
    }

    const money = (value: string) =>
        Number(value).toLocaleString(isArabic ? "ar-EG" : "en-US", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        });

    return (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pb-20 space-y-6 text-start">
            <div>
                <h1 className="text-3xl font-bold flex items-center gap-3">
                    <Receipt className="h-7 w-7 text-primary" />
                    {text.title}
                </h1>
                <p className="text-muted-foreground mt-1">{text.subtitle}</p>
            </div>

            <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle className="text-lg">{text.count(sales.length)}</CardTitle>
                    <Button variant="outline" size="sm" onClick={() => void load()} className="gap-2">
                        <RefreshCw className="h-4 w-4" />
                        {text.retry}
                    </Button>
                </CardHeader>
                <CardContent className="space-y-3">
                    {error && <p className="text-sm text-destructive">{error}</p>}

                    {loading ? (
                        <div className="space-y-3">
                            {[0, 1, 2].map((row) => (
                                <div key={row} className="h-14 rounded-lg bg-muted animate-pulse" />
                            ))}
                        </div>
                    ) : sales.length === 0 ? (
                        <p className="text-sm text-muted-foreground">{text.empty}</p>
                    ) : (
                        <ul className="divide-y">
                            {sales.map((sale) => (
                                <li key={sale.id} className="py-3">
                                    <button
                                        type="button"
                                        onClick={() => void toggle(sale)}
                                        className="w-full flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-start"
                                    >
                                        <span className="flex items-center gap-2 font-medium">
                                            <ChevronDown
                                                className={`h-4 w-4 transition-transform ${openId === sale.id ? "rotate-180" : ""}`}
                                            />
                                            {text.number} #{sale.number}
                                        </span>
                                        <span className="text-sm text-muted-foreground">
                                            {new Date(sale.createdAt).toLocaleString(isArabic ? "ar-EG" : "en-US")}
                                        </span>
                                        <span className="text-sm">
                                            {sale.customerId ? customers[sale.customerId] ?? "—" : text.walkIn}
                                        </span>
                                        <span className="font-semibold tabular-nums">{money(sale.total)}</span>
                                    </button>

                                    {openId === sale.id && (
                                        <div className="mt-4 rounded-lg border p-4 space-y-3">
                                            {!detail ? (
                                                <div className="h-10 rounded bg-muted animate-pulse" />
                                            ) : (
                                                <>
                                                    <table className="w-full text-sm">
                                                        <thead className="text-muted-foreground">
                                                            <tr>
                                                                <th className="text-start font-normal pb-2">{text.product}</th>
                                                                <th className="text-start font-normal pb-2">{text.quantity}</th>
                                                                <th className="text-start font-normal pb-2">{text.price}</th>
                                                                <th className="text-start font-normal pb-2">{text.line}</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody>
                                                            {detail.items.map((item) => {
                                                                const product = products[item.productId];
                                                                return (
                                                                    <tr key={item.id} className="border-t">
                                                                        <td className="py-2">
                                                                            {product ? `${product.name} (${product.sku})` : item.productId}
                                                                        </td>
                                                                        <td className="py-2 tabular-nums">{item.quantity}</td>
                                                                        <td className="py-2 tabular-nums">{money(item.unitPrice)}</td>
                                                                        <td className="py-2 tabular-nums">{money(item.lineTotal)}</td>
                                                                    </tr>
                                                                );
                                                            })}
                                                        </tbody>
                                                    </table>
                                                    <div className="flex items-center justify-between pt-2 border-t">
                                                        <Button size="sm" variant="outline" onClick={() => window.print()} className="gap-2">
                                                            <Printer className="h-4 w-4" />
                                                            {text.print}
                                                        </Button>
                                                        <p className="font-semibold tabular-nums">
                                                            {text.total}: {money(detail.total)}
                                                        </p>
                                                    </div>
                                                </>
                                            )}
                                        </div>
                                    )}
                                </li>
                            ))}
                        </ul>
                    )}
                    <p className="text-xs text-muted-foreground pt-2">{text.note}</p>
                </CardContent>
            </Card>
        </div>
    );
}
