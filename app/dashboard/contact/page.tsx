"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useI18n } from "@/lib/i18n/context";

type Step = { title: string; lines: string[] };

const TEXT: Record<"ar" | "en", { title: string; subtitle: string; sections: Step[] }> = {
    ar: {
        title: "دليل الاستخدام",
        subtitle: "كل خطوة هنا مكتوبة من طريقة عمل البرنامج نفسه، مش من شرح نظري.",
        sections: [
            {
                title: "تسجيل بيع",
                lines: [
                    "من المبيعات، اختر المخزن اللي الصنف خارج منه، وبعدين أضف الأصناف والكميات.",
                    "لو العميل دفع فورًا سيب «مدفوعة» زي ما هي. لو هيدفع بعدين شيل العلامة واختار العميل، والفلوس هتتحول لمديونية عليه.",
                    "الحفظ بينزّل الكمية من المخزن في نفس اللحظة ويكتب قيد في اليومية. لو الكمية مش موجودة، البيع بيترفض كله ومفيش حاجة بتتسجل.",
                ],
            },
            {
                title: "تسجيل مرتجع",
                lines: [
                    "المرتجع لازم يكون مربوط بفاتورة مسجّلة، لأن البرنامج بياخد سعر الصنف من الفاتورة نفسها.",
                    "لو مش عارف رقم الفاتورة، دوّر بالعميل، أو بالصنف مع تحديد مدة. لو مفيش فاتورة مطابقة، البرنامج بيقولك كده وبيقترح توسّع البحث، والصنف في الحالة دي بيتسجل كتسوية مخزون مش مرتجع.",
                    "البرنامج بيسألك كل مرة عن طريقة التسوية: خصم من المديونية، أو نقدي من الدرج. مفيش اختيار افتراضي، وحالة الفاتورة (مدفوعة أو آجلة) بتظهر جنب الاختيار عشان تعرف ليه.",
                    "الخصم من المديونية بيلغي اللي على العميل فعلًا في الفاتورة دي. أي مبلغ أكبر من كده بيتدفع نقدي، والشاشة بتوريك المبلغين والمديونية بعد المرتجع قبل الحفظ.",
                ],
            },
            {
                title: "تسجيل مشتريات",
                lines: [
                    "من المشتريات، اختار المورد والمخزن، وأضف الأصناف بسعر الشراء.",
                    "المدفوعة فورًا بتخرج من الدرج، والآجلة بتتحول لمستحق للمورد.",
                    "الكمية بتزيد في المخزن في نفس اللحظة، والقيد بيتكتب مع الفاتورة.",
                ],
            },
            {
                title: "تعديل مخزن",
                lines: [
                    "من المخازن، افتح المخزن وعدّل الاسم أو الكود.",
                    "تغيير الاسم أو الكود مش بيلمس الرصيد ولا الحركات ولا الفواتير المرتبطة بيه.",
                    "الكود لازم يكون مختلف عن أي مخزن تاني في نفس المتجر، ولو مكرر البرنامج بيقولك.",
                ],
            },
            {
                title: "أرقام لوحة التحكم",
                lines: [
                    "المبيعات: مجموع الفواتير اللي اتعملت في المدة، بدون الفواتير الملغاة.",
                    "الربح: المبيعات ناقص المصروفات والمشتريات.",
                    "النقدية: اللي في الدرج فعليًا، محسوب من حركات الخزنة والبيع والشراء النقدي.",
                    "مستحق على العملاء: الفواتير الآجلة اللي لسه ما اتدفعتش.",
                    "مستحق للموردين: المشتريات الآجلة اللي لسه ما اتدفعتش.",
                    "قيمة المخزون: الكمية الموجودة مضروبة في سعر الصنف.",
                ],
            },
        ],
    },
    en: {
        title: "How to use the shop",
        subtitle: "Every step here is written from how the app actually behaves, not from theory.",
        sections: [
            {
                title: "Record a sale",
                lines: [
                    "In Sales, pick the warehouse the goods leave from, then add the products and quantities.",
                    "Leave Paid on if the customer paid there and then. If they will pay later, clear it and choose the customer: the money becomes what they owe.",
                    "Saving takes the stock down in the same moment and writes the ledger entry. If the stock is not there, the whole sale is refused and nothing is stored.",
                ],
            },
            {
                title: "Record a return",
                lines: [
                    "A return has to point at a sale that is in the app, because the price comes from that sale's own line.",
                    "If the invoice number is not to hand, search by customer, or by product over a range of dates. If no sale matches, the app says so and suggests widening the search - goods from a sale that was never recorded belong in a stock adjustment instead.",
                    "Every return asks how it is settled: against what is owed, or cash from the till. There is no default, and the sale's paid state sits next to the choice so it is clear why.",
                    "Credit cancels what is actually still owed on that sale. Anything beyond that is paid in cash, and the screen shows both amounts and what is owed afterwards before saving.",
                ],
            },
            {
                title: "Record a purchase",
                lines: [
                    "In Purchases, pick the supplier and the warehouse, then add the products at their purchase price.",
                    "Paid on the spot leaves the drawer; unpaid becomes what the shop owes the supplier.",
                    "The stock goes up in the same moment, and the ledger entry is written with the purchase.",
                ],
            },
            {
                title: "Edit a warehouse",
                lines: [
                    "In Warehouses, open the warehouse and change its name or code.",
                    "Renaming it or changing its code does not touch the stock, the movements or any sale that left from it.",
                    "The code has to differ from every other warehouse in the shop; if it is taken, the app says so.",
                ],
            },
            {
                title: "What the dashboard numbers count",
                lines: [
                    "Revenue: the sales made in the range, leaving out cancelled ones.",
                    "Profit: revenue minus expenses and purchases.",
                    "Cash: what is actually in the drawer, from the treasury movements and cash sales and purchases.",
                    "Owed by customers: unpaid sales.",
                    "Owed to suppliers: unpaid purchases.",
                    "Stock value: the quantity on hand times the product price.",
                ],
            },
        ],
    },
};

export default function HelpPage() {
    const { locale } = useI18n();
    const text = TEXT[locale === "ar" ? "ar" : "en"];

    return (
        <div className="mx-auto max-w-4xl space-y-8 px-4 py-8">
            <div>
                <h1 className="text-3xl font-bold tracking-tight">{text.title}</h1>
                <p className="text-muted-foreground mt-2">{text.subtitle}</p>
            </div>

            <div className="space-y-4">
                {text.sections.map((section) => (
                    <Card key={section.title}>
                        <CardHeader>
                            <CardTitle>{section.title}</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <ul className="space-y-2 text-sm leading-6">
                                {section.lines.map((line) => (
                                    <li key={line} className="flex gap-2">
                                        <span className="text-muted-foreground">-</span>
                                        <span>{line}</span>
                                    </li>
                                ))}
                            </ul>
                        </CardContent>
                    </Card>
                ))}
            </div>
        </div>
    );
}
