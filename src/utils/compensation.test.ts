import { describe, expect, it } from "vitest";

import { formatCompensation } from "./compensation";

describe("INR amounts", () => {
    it.each([
        [1200000, "₹12 LPA"],
        [1250000, "₹12.5 LPA"],
        [1234567, "₹12.34567 LPA"],
        [50000, "₹0.5 LPA"],
        [12000000, "₹120 LPA"],
        [0, "₹0 LPA"],
    ])("shows a CTC of %d as %s", (amount, expected) => {
        expect(
            formatCompensation({ kind: "fixed", amount }, "ctc", "INR"),
        ).toBe(expected);
    });

    it("shows a CTC range in LPA", () => {
        expect(
            formatCompensation(
                { kind: "range", min: 1200000, max: 1550000 },
                "ctc",
                "INR",
            ),
        ).toBe("₹12–15.5 LPA");
    });

    it("groups stipends the Indian way", () => {
        expect(
            formatCompensation(
                { kind: "fixed", amount: 125000 },
                "stipend",
                "INR",
            ),
        ).toBe("₹1,25,000/month");

        expect(
            formatCompensation(
                { kind: "range", min: 20000, max: 100000 },
                "stipend",
                "INR",
            ),
        ).toBe("₹20,000–₹1,00,000/month");
    });
});

describe("other values", () => {
    it("leaves other currencies unchanged", () => {
        expect(
            formatCompensation(
                { kind: "range", min: 90000, max: 1200000 },
                "ctc",
                "USD",
            ),
        ).toBe("$90,000–$1,200,000/year");
    });

    it("shows NA and TBD", () => {
        expect(formatCompensation(null, "ctc", "INR")).toBe("NA");
        expect(formatCompensation({ kind: "tbd" }, "ctc", "INR")).toBe("TBD");
    });
});
