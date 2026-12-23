import type {
    Application,
    ApplicationDraft,
    ApplicationSection,
} from "../types/application";

/**
 * Marks an entry as sample data. This must stay different from the old
 * "sample-..." IDs, which applicationStorage.ts deletes when loading.
 */
const SAMPLE_ID_PREFIX = "career-circus-example-";

const DAY_IN_MS = 24 * 60 * 60 * 1000;

/** Made-up companies that cover each role type and kind of pay. */
const SAMPLES: { daysAgo: number; draft: ApplicationDraft }[] = [
    {
        daysAgo: 2,
        draft: {
            section: "college-placement",
            companyName: "Marmalade Robotics",
            role: "Software Engineer",
            roleType: "internship-plus-full-time",
            currency: "INR",
            stipend: { kind: "fixed", amount: 40000 },
            ctc: { kind: "range", min: 1200000, max: 1500000 },
            status: "applied",
            reachedStage: "interview",
        },
    },
    {
        daysAgo: 9,
        draft: {
            section: "college-placement",
            companyName: "Paper Lantern Labs",
            role: "Data Analyst Intern",
            roleType: "internship",
            currency: "INR",
            stipend: { kind: "range", min: 20000, max: 25000 },
            ctc: null,
            status: "placed",
            reachedStage: "offer",
        },
    },
    {
        daysAgo: 24,
        draft: {
            section: "college-placement",
            companyName: "Tin Umbrella Finance",
            role: "Graduate Trainee",
            roleType: "full-time",
            currency: "INR",
            stipend: null,
            ctc: { kind: "tbd" },
            status: "not-placed",
            reachedStage: "oa",
        },
    },
    {
        daysAgo: 5,
        draft: {
            section: "off-campus",
            companyName: "Velvet Anchor Studio",
            role: "Frontend Developer",
            roleType: "full-time",
            currency: "INR",
            stipend: null,
            ctc: { kind: "fixed", amount: 900000 },
            status: "applied",
            reachedStage: "screening",
        },
    },
    {
        daysAgo: 40,
        draft: {
            section: "off-campus",
            companyName: "Copper Kite Systems",
            role: "Backend Engineer (Remote)",
            roleType: "full-time",
            currency: "USD",
            stipend: null,
            ctc: { kind: "fixed", amount: 60000 },
            status: "applied",
            reachedStage: "interview",
        },
    },
];

export function createSampleApplications(
    sections: ApplicationSection[],
    now: Date = new Date(),
): Application[] {
    return SAMPLES.map(
        ({ daysAgo, draft }, index): Application => ({
            ...draft,
            id: `${SAMPLE_ID_PREFIX}${index + 1}`,
            createdAt: new Date(
                now.getTime() - daysAgo * DAY_IN_MS,
            ).toISOString(),
        }),
    ).filter((application) => sections.includes(application.section));
}

export function isSampleApplication(application: Application): boolean {
    return application.id.startsWith(SAMPLE_ID_PREFIX);
}
