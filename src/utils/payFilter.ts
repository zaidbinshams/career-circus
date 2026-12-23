import type {
    Application,
    Compensation,
    CurrencyCode,
} from "../types/application";

const RUPEES_PER_LAKH = 100_000;

/** Exactly what the user has typed. Blank means "no limit". */
export type PayFilterInput = {
    currency: CurrencyCode;
    stipendMin: string;
    stipendMax: string;
    ctcMin: string;
    ctcMax: string;
};

export type PayLimitField = Exclude<keyof PayFilterInput, "currency">;

/** A limit of null means there is no limit on that side. */
export type PayLimits = {
    min: number | null;
    max: number | null;
};

/** The typed values, converted to full amounts and ready to compare. */
export type PayFilter = {
    currency: CurrencyCode;
    stipend: PayLimits;
    ctc: PayLimits;
};

export const EMPTY_PAY_FILTER: PayFilterInput = {
    currency: "INR",
    stipendMin: "",
    stipendMax: "",
    ctcMin: "",
    ctcMax: "",
};

/** CTC limits are typed in lakhs for INR, and in full amounts otherwise. */
export function ctcIsInLakhs(currency: CurrencyCode): boolean {
    return currency === "INR";
}

/**
 * Reads a typed amount such as "12", "12.5" or "12,00,000".
 * Returns null when the text is blank or is not a non-negative number.
 */
function parseAmount(text: string): number | null {
    const cleaned = text.replace(/[,\s]/g, "");

    if (!/^(\d+\.?\d*|\.\d+)$/.test(cleaned)) return null;

    const amount = Number(cleaned);

    return Number.isFinite(amount) ? amount : null;
}

/** True when something was typed but it cannot be used as a limit. */
export function isInvalidLimit(text: string): boolean {
    return text.trim() !== "" && parseAmount(text) === null;
}

/**
 * Rounds to two decimal places. Without this, 4.35 lakh becomes
 * 434999.99999999994 and would not match a limit of 435000.
 */
function roundAmount(amount: number): number {
    return Math.round(amount * 100) / 100;
}

function readLimits(
    minText: string,
    maxText: string,
    multiplier: number,
): PayLimits {
    const toFullAmount = (text: string): number | null => {
        const amount = parseAmount(text);

        return amount === null ? null : roundAmount(amount * multiplier);
    };

    const min = toFullAmount(minText);
    const max = toFullAmount(maxText);

    // Limits typed the wrong way round are swapped.
    if (min !== null && max !== null && min > max) {
        return { min: max, max: min };
    }

    return { min, max };
}

export function readPayFilter(input: PayFilterInput): PayFilter {
    return {
        currency: input.currency,
        stipend: readLimits(input.stipendMin, input.stipendMax, 1),
        ctc: readLimits(
            input.ctcMin,
            input.ctcMax,
            ctcIsInLakhs(input.currency) ? RUPEES_PER_LAKH : 1,
        ),
    };
}

function hasLimit(limits: PayLimits): boolean {
    return limits.min !== null || limits.max !== null;
}

/** Counts how many of the two pay filters (stipend, CTC) are in use. */
export function countActivePayFilters(filter: PayFilter): number {
    return [filter.stipend, filter.ctc].filter(hasLimit).length;
}

/** True when any limit box contains text, even if it is not valid. */
export function hasTypedLimits(input: PayFilterInput): boolean {
    return [
        input.stipendMin,
        input.stipendMax,
        input.ctcMin,
        input.ctcMax,
    ].some((text) => text.trim() !== "");
}

/**
 * Checks one pay value against one pair of limits.
 *
 * Two ranges overlap when each one starts before the other ends.
 * A fixed amount is treated as a range whose two ends are equal.
 */
function matchesLimits(
    compensation: Compensation | null,
    limits: PayLimits,
): boolean {
    if (!hasLimit(limits)) return true;

    // NA (null) and TBD have no amount to compare.
    if (compensation === null || compensation.kind === "tbd") return false;

    const isRange = compensation.kind === "range";
    const lowest = roundAmount(
        isRange ? compensation.min : compensation.amount,
    );
    const highest = roundAmount(
        isRange ? compensation.max : compensation.amount,
    );

    return (
        (limits.min === null || highest >= limits.min) &&
        (limits.max === null || lowest <= limits.max)
    );
}

/**
 * Applies both pay filters to an application.
 *
 * Amounts in different currencies cannot be compared, so once a limit
 * is set only applications in the chosen currency can match.
 */
export function matchesPayFilter(
    application: Application,
    filter: PayFilter,
): boolean {
    if (countActivePayFilters(filter) === 0) return true;

    return (
        application.currency === filter.currency &&
        matchesLimits(application.stipend, filter.stipend) &&
        matchesLimits(application.ctc, filter.ctc)
    );
}
