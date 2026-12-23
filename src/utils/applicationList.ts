import type {
    Application,
    Compensation,
    RoleType,
} from "../types/application";

import {
    countActivePayFilters,
    EMPTY_PAY_FILTER,
    hasTypedLimits,
    matchesPayFilter,
    readPayFilter,
    type PayFilterInput,
} from "./payFilter";

export type SortOption =
    | "date-desc"
    | "date-asc"
    | "company-asc"
    | "company-desc"
    | "stipend-asc"
    | "stipend-desc"
    | "ctc-asc"
    | "ctc-desc";

export type ApplicationFilters = {
    search: string;
    roleType: RoleType | "all";
    status: string;
    stage: string;
    pay: PayFilterInput;
};

export const EMPTY_FILTERS: ApplicationFilters = {
    search: "",
    roleType: "all",
    status: "all",
    stage: "all",
    pay: EMPTY_PAY_FILTER,
};

export function filterApplications(
    applications: Application[],
    filters: ApplicationFilters,
): Application[] {
    const query = filters.search.trim().toLocaleLowerCase();
    const payFilter = readPayFilter(filters.pay);

    return applications.filter((application) => {
        const matchesSearch =
            application.companyName.toLocaleLowerCase().includes(query) ||
            application.role.toLocaleLowerCase().includes(query);

        return (
            matchesSearch &&
            (filters.roleType === "all" ||
                application.roleType === filters.roleType) &&
            (filters.status === "all" ||
                application.status === filters.status) &&
            (filters.stage === "all" ||
                application.reachedStage === filters.stage) &&
            matchesPayFilter(application, payFilter)
        );
    });
}

/**
 * Counts the filters in use. Search is left out, because it is always
 * visible and does not need a number on the Filters button.
 */
export function countActiveFilters(filters: ApplicationFilters): number {
    const activeSelects = [
        filters.roleType,
        filters.status,
        filters.stage,
    ].filter((value) => value !== "all").length;

    return activeSelects + countActivePayFilters(readPayFilter(filters.pay));
}

/** Whether there is anything for "Clear filters" to clear. */
export function hasAnyFilter(filters: ApplicationFilters): boolean {
    return (
        filters.search.trim() !== "" ||
        filters.roleType !== "all" ||
        filters.status !== "all" ||
        filters.stage !== "all" ||
        hasTypedLimits(filters.pay)
    );
}

/** Ranges are sorted by their lower amount. */
function amountForSort(value: Compensation | null): number | null {
    if (value === null || value.kind === "tbd") return null;
    if (value.kind === "fixed") return value.amount;
    return value.min;
}

/** Entries without an amount go last in both directions. */
function compareCompensation(
    a: Compensation | null,
    b: Compensation | null,
    descending: boolean,
): number {
    const first = amountForSort(a);
    const second = amountForSort(b);

    if (first === null && second === null) return 0;
    if (first === null) return 1;
    if (second === null) return -1;

    return descending ? second - first : first - second;
}

/** Returns a sorted copy and leaves the original list unchanged. */
export function sortApplications(
    applications: Application[],
    sortBy: SortOption,
): Application[] {
    return [...applications].sort((a, b) => {
        switch (sortBy) {
            case "date-asc":
                return Date.parse(a.createdAt) - Date.parse(b.createdAt);
            case "date-desc":
                return Date.parse(b.createdAt) - Date.parse(a.createdAt);
            case "company-asc":
                return a.companyName.localeCompare(b.companyName, "en-US");
            case "company-desc":
                return b.companyName.localeCompare(a.companyName, "en-US");
            case "stipend-asc":
                return compareCompensation(a.stipend, b.stipend, false);
            case "stipend-desc":
                return compareCompensation(a.stipend, b.stipend, true);
            case "ctc-asc":
                return compareCompensation(a.ctc, b.ctc, false);
            case "ctc-desc":
                return compareCompensation(a.ctc, b.ctc, true);
        }
    });
}
