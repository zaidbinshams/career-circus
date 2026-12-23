import { describe, expect, it } from "vitest";

import type { Application, Compensation } from "../types/application";

import {
    countActivePayFilters,
    EMPTY_PAY_FILTER,
    hasTypedLimits,
    isInvalidLimit,
    matchesPayFilter,
    readPayFilter,
    type PayFilterInput,
} from "./payFilter";

const TBD: Compensation = { kind: "tbd" };

const fixed = (amount: number): Compensation => ({ kind: "fixed", amount });

const range = (min: number, max: number): Compensation => ({
    kind: "range",
    min,
    max,
});

const base = {
    id: "1",
    companyName: "Testco",
    role: "Engineer",
    section: "college-placement" as const,
    currency: "INR" as const,
    status: null,
    reachedStage: null,
    createdAt: "2026-10-10T10:00:00.000Z",
};

const fullTime = (ctc: Compensation): Application => ({
    ...base,
    roleType: "full-time",
    stipend: null,
    ctc,
});

const internship = (stipend: Compensation): Application => ({
    ...base,
    roleType: "internship",
    stipend,
    ctc: null,
});

const both = (stipend: Compensation, ctc: Compensation): Application => ({
    ...base,
    roleType: "internship-plus-full-time",
    stipend,
    ctc,
});

function matches(
    application: Application,
    input: Partial<PayFilterInput>,
): boolean {
    return matchesPayFilter(
        application,
        readPayFilter({ ...EMPTY_PAY_FILTER, ...input }),
    );
}

describe("blank limits", () => {
    it("matches everything when no limit is set", () => {
        expect(matches(fullTime(TBD), {})).toBe(true);
        expect(matches(internship(fixed(20000)), {})).toBe(true);
        expect(
            matches({ ...fullTime(fixed(90000)), currency: "USD" }, {}),
        ).toBe(true);
    });

    it("treats spaces as blank", () => {
        expect(matches(fullTime(TBD), { ctcMin: "  " })).toBe(true);
    });

    it("allows only a minimum", () => {
        expect(matches(fullTime(fixed(1200000)), { ctcMin: "12" })).toBe(true);
        expect(matches(fullTime(fixed(1199999)), { ctcMin: "12" })).toBe(false);
    });

    it("allows only a maximum", () => {
        expect(matches(fullTime(fixed(1200000)), { ctcMax: "12" })).toBe(true);
        expect(matches(fullTime(fixed(1200001)), { ctcMax: "12" })).toBe(false);
    });

    it("treats zero as a real limit", () => {
        expect(matches(internship(fixed(0)), { stipendMax: "0" })).toBe(true);
        expect(matches(internship(fixed(1)), { stipendMax: "0" })).toBe(false);
        expect(matches(internship(TBD), { stipendMin: "0" })).toBe(false);
    });
});

describe("reversed limits", () => {
    it("swaps a minimum that is above the maximum", () => {
        const filter = readPayFilter({
            ...EMPTY_PAY_FILTER,
            stipendMin: "50000",
            stipendMax: "20000",
            ctcMin: "20",
            ctcMax: "10",
        });

        expect(filter.stipend).toEqual({ min: 20000, max: 50000 });
        expect(filter.ctc).toEqual({ min: 1000000, max: 2000000 });
    });
});

describe("applications with a pay range", () => {
    const application = fullTime(range(1000000, 1500000));

    it.each([
        ["overlaps the lower end", "8", "11"],
        ["overlaps the upper end", "14", "20"],
        ["sits inside the pay range", "12", "13"],
        ["contains the pay range", "5", "30"],
        ["touches the lower end", "5", "10"],
        ["touches the upper end", "15", "20"],
    ])("matches when the filter %s", (_name, ctcMin, ctcMax) => {
        expect(matches(application, { ctcMin, ctcMax })).toBe(true);
    });

    it.each([
        ["below", "5", "9.99"],
        ["above", "15.01", "20"],
    ])("does not match when the filter is %s", (_name, ctcMin, ctcMax) => {
        expect(matches(application, { ctcMin, ctcMax })).toBe(false);
    });
});

describe("TBD and NA", () => {
    it("hides them while that pay filter is active", () => {
        expect(matches(fullTime(TBD), { ctcMin: "1" })).toBe(false);
        expect(matches(internship(fixed(20000)), { ctcMin: "1" })).toBe(false);
        expect(matches(fullTime(fixed(1200000)), { stipendMin: "1" })).toBe(
            false,
        );
    });

    it("ignores a TBD in the pay field that is not being filtered", () => {
        expect(matches(both(TBD, fixed(1200000)), { ctcMin: "10" })).toBe(true);
    });
});

describe("stipend and CTC together", () => {
    it("needs both to match", () => {
        const application = both(fixed(30000), fixed(1200000));

        expect(
            matches(application, { stipendMin: "25000", ctcMin: "10" }),
        ).toBe(true);
        expect(
            matches(application, { stipendMin: "25000", ctcMin: "15" }),
        ).toBe(false);
    });
});

describe("currencies", () => {
    it("only matches the chosen currency once a limit is set", () => {
        const dollars: Application = {
            ...fullTime(fixed(90000)),
            currency: "USD",
        };

        expect(matches(dollars, { ctcMax: "100" })).toBe(false);
        expect(matches(dollars, { currency: "USD", ctcMin: "80000" })).toBe(
            true,
        );
    });

    it("reads CTC in lakhs for INR and in full for other currencies", () => {
        const input = { ...EMPTY_PAY_FILTER, ctcMin: "12.5" };

        expect(readPayFilter(input).ctc.min).toBe(1250000);
        expect(readPayFilter({ ...input, currency: "USD" }).ctc.min).toBe(12.5);
    });

    it("never treats a stipend as lakhs", () => {
        expect(
            readPayFilter({ ...EMPTY_PAY_FILTER, stipendMin: "20000" }).stipend
                .min,
        ).toBe(20000);
    });

    it("is not affected by decimal rounding errors", () => {
        // 4.35 * 100000 is 434999.99999999994 in JavaScript.
        expect(
            matches(fullTime(fixed(4.35 * 100000)), {
                ctcMin: "4.35",
                ctcMax: "4.35",
            }),
        ).toBe(true);
    });
});

describe("typed text", () => {
    it("accepts commas in either style", () => {
        const read = (stipendMin: string) =>
            readPayFilter({ ...EMPTY_PAY_FILTER, stipendMin }).stipend.min;

        expect(read("1,50,000")).toBe(150000);
        expect(read("150,000")).toBe(150000);
    });

    it.each(["abc", "-5", "12k", "1.2.3", ","])(
        "flags %s as invalid and does not filter by it",
        (text) => {
            expect(isInvalidLimit(text)).toBe(true);
            expect(matches(fullTime(TBD), { ctcMin: text })).toBe(true);
        },
    );

    it("does not flag blank or valid text", () => {
        expect(isInvalidLimit("")).toBe(false);
        expect(isInvalidLimit("12.5")).toBe(false);
    });

    it("counts active filters and notices any typed text", () => {
        const input = { ...EMPTY_PAY_FILTER, stipendMin: "1", stipendMax: "2" };

        expect(countActivePayFilters(readPayFilter(input))).toBe(1);
        expect(hasTypedLimits(input)).toBe(true);
        expect(hasTypedLimits({ ...EMPTY_PAY_FILTER, ctcMin: "abc" })).toBe(
            true,
        );
        expect(hasTypedLimits(EMPTY_PAY_FILTER)).toBe(false);
    });
});
