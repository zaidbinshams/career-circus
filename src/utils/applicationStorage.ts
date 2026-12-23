import type { Application } from "../types/application";
import { validateApplicationDraft } from "./applicationValidation";

export const APPLICATIONS_STORAGE_KEY = "career-circus-applications-v1";

/** Holds saved data that could not be read, so that it is never lost. */
export const UNREADABLE_STORAGE_KEY = "career-circus-unreadable-v1";

/**
 * IDs belonging to the fictional records previously used during development.
 * These are removed from existing browser storage without affecting
 * applications created by users.
 */
const DEMO_APPLICATION_IDS: ReadonlySet<string> = new Set([
    "sample-college-1",
    "sample-college-2",
    "sample-college-3",
    "sample-off-campus-1",
    "sample-off-campus-2",
]);

function isRecord(value: unknown): value is Record<string, unknown> {
    return (
        typeof value === "object" &&
        value !== null &&
        !Array.isArray(value)
    );
}

/**
 * Checks stored data before trusting it.
 */
function isStoredApplication(value: unknown): value is Application {
    if (!isRecord(value)) return false;

    const { id, createdAt, ...draft } = value;

    if (typeof id !== "string" || id.trim() === "") {
        return false;
    }

    if (
        typeof createdAt !== "string" ||
        !Number.isFinite(Date.parse(createdAt))
    ) {
        return false;
    }

    return validateApplicationDraft(draft).valid;
}

function isDemoRecord(value: unknown): boolean {
    return (
        isRecord(value) &&
        typeof value.id === "string" &&
        DEMO_APPLICATION_IDS.has(value.id)
    );
}

/** Returns the saved data that was set aside, oldest first. */
export function readUnreadableBackup(): unknown[] {
    let saved: string | null;

    try {
        saved = localStorage.getItem(UNREADABLE_STORAGE_KEY);
    } catch {
        return [];
    }

    if (saved === null) return [];

    try {
        const parsed: unknown = JSON.parse(saved);

        return Array.isArray(parsed) ? parsed : [parsed];
    } catch {
        return [saved];
    }
}

/** Adds to the backup. Returns false if the browser could not store it. */
function backUpUnreadable(values: unknown[]): boolean {
    const backup = readUnreadableBackup();
    const known = new Set(backup.map((value) => JSON.stringify(value)));

    const added = values.filter((value) => !known.has(JSON.stringify(value)));

    if (added.length === 0) return true;

    try {
        localStorage.setItem(
            UNREADABLE_STORAGE_KEY,
            JSON.stringify([...backup, ...added]),
        );

        return true;
    } catch {
        return false;
    }
}

export function deleteUnreadableBackup(): boolean {
    try {
        localStorage.removeItem(UNREADABLE_STORAGE_KEY);

        return true;
    } catch {
        return false;
    }
}

/** Separates the entries the app can use from the ones it cannot read. */
function parseStored(stored: string): {
    readable: Application[] | null;
    unreadable: unknown[];
} {
    let parsed: unknown;

    try {
        parsed = JSON.parse(stored);
    } catch {
        // Nothing can be read, so keep the whole text.
        return { readable: null, unreadable: [stored] };
    }

    if (!Array.isArray(parsed)) {
        return { readable: null, unreadable: [parsed] };
    }

    const entries: unknown[] = parsed.filter((entry) => !isDemoRecord(entry));

    return {
        readable: entries.filter(isStoredApplication),
        unreadable: entries.filter((entry) => !isStoredApplication(entry)),
    };
}

/**
 * Loads saved applications, without the old development sample records.
 *
 * Entries that cannot be read are copied to a backup first. If that fails,
 * canSave is false: saving would erase the only copy of those entries.
 */
export function loadApplications(initialApplications: Application[]): {
    applications: Application[];
    canSave: boolean;
} {
    let stored: string | null;

    try {
        stored = localStorage.getItem(APPLICATIONS_STORAGE_KEY);
    } catch {
        return { applications: initialApplications, canSave: false };
    }

    if (stored === null) {
        return { applications: initialApplications, canSave: true };
    }

    const { readable, unreadable } = parseStored(stored);

    return {
        applications: readable ?? initialApplications,
        canSave: backUpUnreadable(unreadable),
    };
}

/**
 * Saves the complete application list.
 */
export function saveApplications(
    applications: Application[],
): boolean {
    try {
        localStorage.setItem(
            APPLICATIONS_STORAGE_KEY,
            JSON.stringify(applications),
        );

        return true;
    } catch {
        return false;
    }
}
