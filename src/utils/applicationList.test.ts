import { describe, expect, it } from "vitest";

import type { Application } from "../types/application";
import {
    countActiveFilters,
    EMPTY_FILTERS,
    filterApplications,
    hasAnyFilter,
    sortApplications,
    type SortOption,
} from "./applicationList";

function make(id: string, changes: Partial<Application> = {}): Application {
    return {
        id,
        createdAt: "2026-01-01T00:00:00.000Z",
        section: "college-placement",
        companyName: id,
        role: "Engineer",
        roleType: "full-time",
        currency: "INR",
        stipend: null,
        ctc: { kind: "tbd" },
        status: "applied",
        reachedStage: "oa",
        ...changes,
    } as Application;
}

const applications = [
    make("Beta", {
        createdAt: "2026-03-01T00:00:00.000Z",
        ctc: { kind: "range", min: 500000, max: 2000000 },
        status: "placed",
    }),
    make("Alpha", { role: "Data Analyst" }),
    make("Gamma", {
        createdAt: "2026-02-01T00:00:00.000Z",
        ctc: { kind: "fixed", amount: 900000 },
        reachedStage: "interview",
    }),
];

const ids = (list: Application[]) => list.map(({ id }) => id);

describe("filterApplications", () => {
    it("keeps everything when no filter is set", () => {
        expect(filterApplications(applications, EMPTY_FILTERS)).toEqual(
            applications,
        );
    });

    it("searches company and role, ignoring case and outer spaces", () => {
        const search = (text: string) =>
            ids(
                filterApplications(applications, {
                    ...EMPTY_FILTERS,
                    search: text,
                }),
            );

        expect(search("  GAMMA ")).toEqual(["Gamma"]);
        expect(search("analyst")).toEqual(["Alpha"]);
    });

    it("requires every filter to match", () => {
        expect(
            ids(
                filterApplications(applications, {
                    ...EMPTY_FILTERS,
                    status: "applied",
                    stage: "interview",
                }),
            ),
        ).toEqual(["Gamma"]);
    });
});

describe("counting filters", () => {
    it("does not count search on the button", () => {
        const filters = { ...EMPTY_FILTERS, search: "a" };

        expect(countActiveFilters(filters)).toBe(0);
        expect(hasAnyFilter(filters)).toBe(true);
        expect(hasAnyFilter(EMPTY_FILTERS)).toBe(false);
    });

    it("counts selects and pay limits", () => {
        expect(
            countActiveFilters({
                ...EMPTY_FILTERS,
                status: "placed",
                pay: { ...EMPTY_FILTERS.pay, ctcMin: "5" },
            }),
        ).toBe(2);
    });
});

describe("sortApplications", () => {
    const cases: [SortOption, string[]][] = [
        ["date-desc", ["Beta", "Gamma", "Alpha"]],
        ["date-asc", ["Alpha", "Gamma", "Beta"]],
        ["company-asc", ["Alpha", "Beta", "Gamma"]],
        ["company-desc", ["Gamma", "Beta", "Alpha"]],
        // Alpha is TBD, so it stays last in both directions.
        ["ctc-asc", ["Beta", "Gamma", "Alpha"]],
        ["ctc-desc", ["Gamma", "Beta", "Alpha"]],
    ];

    it.each(cases)("sorts by %s", (sortBy, expected) => {
        expect(ids(sortApplications(applications, sortBy))).toEqual(expected);
    });

    it("does not change the original list", () => {
        sortApplications(applications, "company-asc");

        expect(ids(applications)).toEqual(["Beta", "Alpha", "Gamma"]);
    });
});
