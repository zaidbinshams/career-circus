import type { ApplicationSection } from "../types/application";

const PREFERENCES_STORAGE_KEY = "career-circus-preferences";

export type SectionPreferences = {
    defaultSection: ApplicationSection;
    showCollegePlacements: boolean;
    showOffCampus: boolean;
};

export const DEFAULT_PREFERENCES: SectionPreferences = {
    defaultSection: "college-placement",
    showCollegePlacements: true,
    showOffCampus: true,
};

export function getVisibleSections(
    preferences: SectionPreferences,
): ApplicationSection[] {
    const visible: ApplicationSection[] = [];

    if (preferences.showCollegePlacements) visible.push("college-placement");
    if (preferences.showOffCampus) visible.push("off-campus");

    return visible;
}

/** The default section must be visible, so switch it if it was hidden. */
function withVisibleDefault(
    preferences: SectionPreferences,
): SectionPreferences {
    const visible = getVisibleSections(preferences);

    return visible.includes(preferences.defaultSection)
        ? preferences
        : { ...preferences, defaultSection: visible[0] };
}

/**
 * Shows or hides one section. Returns null if that would hide both,
 * because the dashboard would then have nothing to show.
 */
export function changeSectionVisibility(
    preferences: SectionPreferences,
    section: ApplicationSection,
    visible: boolean,
): SectionPreferences | null {
    const next: SectionPreferences =
        section === "college-placement"
            ? { ...preferences, showCollegePlacements: visible }
            : { ...preferences, showOffCampus: visible };

    if (getVisibleSections(next).length === 0) return null;

    return withVisibleDefault(next);
}

/** Turns saved text into preferences, replacing anything that is not valid. */
export function parsePreferences(saved: string | null): SectionPreferences {
    if (!saved) return DEFAULT_PREFERENCES;

    try {
        const parsed: unknown = JSON.parse(saved);

        if (typeof parsed !== "object" || parsed === null) {
            return DEFAULT_PREFERENCES;
        }

        const value = parsed as Partial<SectionPreferences>;

        const preferences: SectionPreferences = {
            defaultSection:
                value.defaultSection === "off-campus"
                    ? "off-campus"
                    : "college-placement",
            showCollegePlacements: value.showCollegePlacements !== false,
            showOffCampus: value.showOffCampus !== false,
        };

        if (getVisibleSections(preferences).length === 0) {
            return DEFAULT_PREFERENCES;
        }

        return withVisibleDefault(preferences);
    } catch {
        return DEFAULT_PREFERENCES;
    }
}

export function loadPreferences(): SectionPreferences {
    try {
        return parsePreferences(localStorage.getItem(PREFERENCES_STORAGE_KEY));
    } catch {
        return DEFAULT_PREFERENCES;
    }
}

export function savePreferences(preferences: SectionPreferences) {
    try {
        localStorage.setItem(
            PREFERENCES_STORAGE_KEY,
            JSON.stringify(preferences),
        );
    } catch {
        // Preferences remain usable during this session.
    }
}
