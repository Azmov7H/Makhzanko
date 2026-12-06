import { describe, expect, it } from "vitest";
import {
    calculateDiscount,
    calculateProportionalRefund,
    calculateTax,
} from "@/lib/invoice-utils";

describe("calculateDiscount", () => {
    it("takes a percentage of the subtotal", () => {
        expect(calculateDiscount(200, "percentage", 10)).toBe(20);
    });

    it("never discounts more than 100 percent", () => {
        expect(calculateDiscount(200, "percentage", 150)).toBe(200);
    });

    it("caps a fixed discount at the subtotal", () => {
        expect(calculateDiscount(80, "fixed", 100)).toBe(80);
    });
});

describe("calculateTax", () => {
    it("applies the rate to the amount after discount", () => {
        expect(calculateTax(180, 14)).toBeCloseTo(25.2);
    });
});

describe("calculateProportionalRefund", () => {
    it("shares the invoice discount across the returned items", () => {
        // Invoice: 100 subtotal, 10 discount. Returning 40 worth of items.
        const result = calculateProportionalRefund(40, 100, 10);
        expect(result).toEqual({ discountShare: 4, refundAmount: 36 });
    });

    it("refunds nothing when the invoice subtotal is zero", () => {
        expect(calculateProportionalRefund(40, 0, 0)).toEqual({
            discountShare: 0,
            refundAmount: 0,
        });
    });
});
