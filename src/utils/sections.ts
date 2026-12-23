import type { ApplicationSection } from "../types/application";

/** The name and description shown for each section. */
export const SECTIONS: Record<
    ApplicationSection,
    { label: string; description: string }
> = {
    "college-placement": {
        label: "College Placements",
        description: "Keep track of opportunities through campus placements.",
    },
    "off-campus": {
        label: "Off Campus",
        description: "Keep track of applications submitted independently.",
    },
};
