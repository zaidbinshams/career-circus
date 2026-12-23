import { afterEach, describe, expect, it, vi } from "vitest";

import type { Application } from "../types/application";
import { loadApplications } from "../utils/applicationStorage";

import {
    createSampleApplications,
    isSampleApplication,
} from "./sampleApplications";

const samples = createSampleApplications(["college-placement", "off-campus"]);

const realApplication: Application = {
    ...samples[0],
    id: "7b0c9c1e-0000-4000-8000-000000000000",
    companyName: "Real Company",
};

afterEach(() => vi.unstubAllGlobals());

describe("sample applications", () => {
    it("survives being saved and loaded again", () => {
        vi.stubGlobal("localStorage", {
            getItem: () => JSON.stringify(samples),
        });

        expect(loadApplications([]).applications).toEqual(samples);
    });

    it("can be removed without touching real entries", () => {
        const remaining = [...samples, realApplication].filter(
            (application) => !isSampleApplication(application),
        );

        expect(remaining).toEqual([realApplication]);
    });

    it("only creates entries for the visible sections", () => {
        const offCampus = createSampleApplications(["off-campus"]);

        expect(offCampus.length).toBeGreaterThan(0);
        expect(
            offCampus.every(({ section }) => section === "off-campus"),
        ).toBe(true);
    });
});
