import { useState } from "react";

import {
    createSampleApplications,
    isSampleApplication,
} from "../data/sampleApplications";
import type { Application, ApplicationSection } from "../types/application";
import { loadApplications, saveApplications } from "../utils/applicationStorage";

/**
 * Holds the list of applications and saves it after every change.
 * isSaved is false when the list could not be stored safely.
 */
export function useApplications() {
    const [{ applications, canSave, isSaved }, setState] = useState(() => {
        const loaded = loadApplications([]);

        return {
            ...loaded,
            // Saving straight away shows whether storage works at all.
            isSaved: loaded.canSave && saveApplications(loaded.applications),
        };
    });

    function changeApplications(next: Application[]) {
        setState({
            applications: next,
            canSave,
            isSaved: canSave && saveApplications(next),
        });
    }

    const withoutSamples = applications.filter(
        (application) => !isSampleApplication(application),
    );

    return {
        applications,
        isSaved,
        hasSamples: withoutSamples.length < applications.length,

        addApplications(added: Application[]) {
            changeApplications([...applications, ...added]);
        },

        replaceApplication(changed: Application) {
            changeApplications(
                applications.map((application) =>
                    application.id === changed.id ? changed : application,
                ),
            );
        },

        removeApplication(id: string) {
            changeApplications(
                applications.filter((application) => application.id !== id),
            );
        },

        addSamples(sections: ApplicationSection[]) {
            changeApplications([
                ...withoutSamples,
                ...createSampleApplications(sections),
            ]);
        },

        removeSamples() {
            changeApplications(withoutSamples);
        },
    };
}
