/** Values whose label is not simply the value with capital letters. */
const SPECIAL_LABELS: Record<string, string> = {
    oa: "OA",
    ppt: "PPT",
    "not-eligible": "Not eligible",
    "not-applied": "Not applied",
    "not-placed": "Not placed",
    "full-time": "Full time",
    "internship-plus-full-time": "Internship + full time",
};

/**
 * Turns a stored role type, status or stage into the text shown to users,
 * so that the table, form and import preview all use the same words.
 */
export function formatLabel(value: string | null): string {
    if (value === null) return "Not set";
    if (SPECIAL_LABELS[value]) return SPECIAL_LABELS[value];

    return value
        .split("-")
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ");
}
