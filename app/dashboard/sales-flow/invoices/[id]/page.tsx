"use client";

import { useCallback, useEffect, useState, use } from "react";
import Link from "next/link";
import { ArrowRight, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { InvoiceDocument } from "./InvoiceDocument";
import { api } from "@/lib/api/v1";
import { useI18n } from "@/lib/i18n/context";
import { Skeleton } from "@/components/ui/skeleton";

type SaleItem = { id: string; productId: string; quantity: string; unitPrice: string; lineTotal: string };
type SaleDetail = {
    id: string;
    number: number;
    customerId: string | null;
    total: string;
    paid: boolean;
    createdAt: string;
    voidedAt: string | null;
    voidedReason: string | null;
    items: SaleItem[];
};
type Product = { id: string; sku: string; name: string };
type Customer = { id: string; name: string };
type Tenant = { id: string; name: string; slug: string; currency: string };

const TEXT = {
    ar: {
        back: "كل الفواتير",
        print: "طباعة",
        retry: "حاول مرة أخرى",
        error: "تعذّر تحميل الفاتورة",
    },
    en: {
        back: "All invoices",
        print: "Print",
        retry: "Try again",
        error: "Could not load the invoice",
    },
};

export default function InvoicePage(props: { params: Promise<{ id: string }> }) {
    const { id } = use(props.params);
    const { locale } = useI18n();
    const text = TEXT[locale === "ar" ? "ar" : "en"];

    const [sale, setSale] = useState<SaleDetail | null>(null);
    const [products, setProducts] = useState<Map<string, Product>>(new Map());
    const [customer, setCustomer] = useState<string | null>(null);
    const [tenant, setTenant] = useState<Tenant | null>(null);
    const [error, setError] = useState<string | null>(null);

    const load = useCallback(async () => {
        setError(null);
        try {
            const [saleRow, productRows, customerRows, tenantRow] = await Promise.all([
                api<SaleDetail>(`/sales/${id}`),
                api<Product[]>("/products"),
                api<Customer[]>("/customers"),
                api<Tenant>("/tenant"),
            ]);
            setSale(saleRow);
            setProducts(new Map(productRows.map((product) => [product.id, product])));
            setTenant(tenantRow);
            setCustomer(
                saleRow.customerId
                    ? customerRows.find((row) => row.id === saleRow.customerId)?.name ?? null
                    : null
            );
        } catch (e) {
            setError(e instanceof Error ? e.message : text.error);
        }
    }, [id, text.error]);

    useEffect(() => {
        load();
    }, [load]);

    const backLink = (
        <Button asChild variant="ghost" className="rounded-xl font-black text-xs gap-2 w-fit print:hidden">
            <Link href="/dashboard/sales-flow/invoices">
                <ArrowRight className="h-4 w-4" />
                {text.back}
            </Link>
        </Button>
    );

    if (!sale || !tenant) {
        if (!error) {
            return (
                <div className="p-12 space-y-8">
                    <Skeleton className="h-20 w-1/3" />
                    <Skeleton className="h-[600px] w-full" />
                </div>
            );
        }
        return (
            <div className="max-w-2xl mx-auto pt-16 space-y-6">
                {backLink}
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

    const status = sale.voidedAt ? "voided" : sale.paid ? "paid" : "unpaid";

    return (
        <div className="space-y-6 pb-16">
            <div className="flex items-center justify-between print:hidden">
                {backLink}
                <Button onClick={() => window.print()} variant="outline" className="rounded-xl font-black text-xs gap-2">
                    <Printer className="h-4 w-4" />
                    {text.print}
                </Button>
            </div>

            <div className="min-h-screen bg-gray-50/50 print:bg-white py-6 print:py-0">
                <InvoiceDocument
                    data={{
                        id: sale.id,
                        token: String(sale.number),
                        customerName: customer ?? undefined,
                        date: sale.createdAt,
                        items: sale.items.map((item) => {
                            const product = products.get(item.productId);
                            return {
                                name: product?.name ?? item.productId,
                                sku: product?.sku ?? "",
                                quantity: Number(item.quantity),
                                price: Number(item.unitPrice),
                            };
                        }),
                        subtotal: Number(sale.total),
                        discountAmount: 0,
                        total: Number(sale.total),
                        companyName: tenant.name,
                        currency: tenant.currency,
                        status,
                        locale,
                    }}
                />
            </div>
        </div>
    );
}
