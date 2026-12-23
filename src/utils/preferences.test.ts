import { describe, expect, it } from "vitest";

import {
    changeSectionVisibility,
    DEFAULT_PREFERENCES,
    getVisibleSections,
    parsePreferences,
} from "./preferences";

describe("parsePreferences", () => {
    it("uses the defaults when nothing usable is saved", () => {
        for (const saved of [null, "", "not json", "null", "5"]) {
            expect(parsePreferences(saved)).toEqual(DEFAULT_PREFERENCES);
        }
    });

    it("keeps saved choices", () => {
        const saved = {
            defaultSection: "off-campus",
            showCollegePlacements: false,
            showOffCampus: true,
        };

        expect(parsePreferences(JSON.stringify(saved))).toEqual(saved);
    });

    it("replaces values of the wrong type", () => {
        expect(
            parsePreferences(
                '{"defaultSection":"moon","showCollegePlacements":"no","showOffCampus":0}',
            ),
        ).toEqual(DEFAULT_PREFERENCES);
    });

    it("never hides both sections", () => {
        expect(
            parsePreferences(
                '{"showCollegePlacements":false,"showOffCampus":false}',
            ),
        ).toEqual(DEFAULT_PREFERENCES);
    });

    it("moves the default away from a hidden section", () => {
        expect(
            parsePreferences(
                '{"defaultSection":"off-campus","showOffCampus":false}',
            ).defaultSection,
        ).toBe("college-placement");
    });
});

describe("changeSectionVisibility", () => {
    it("moves the default when its section is hidden", () => {
        const next = changeSectionVisibility(
            DEFAULT_PREFERENCES,
            "college-placement",
            false,
        );

        expect(next).toEqual({
            defaultSection: "off-campus",
            showCollegePlacements: false,
            showOffCampus: true,
        });
    });

    it("refuses to hide the last visible section", () => {
        const onlyCollege = { ...DEFAULT_PREFERENCES, showOffCampus: false };

        expect(getVisibleSections(onlyCollege)).toEqual(["college-placement"]);
        expect(
            changeSectionVisibility(onlyCollege, "college-placement", false),
        ).toBeNull();
    });
});
