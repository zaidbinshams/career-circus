import { X } from "lucide-react";

import type { ApplicationSection } from "../types/application";
import {
    getVisibleSections,
    type SectionPreferences,
} from "../utils/preferences";
import { SECTIONS } from "../utils/sections";
import Modal from "./Modal";

type PreferencesDialogProps = {
    preferences: SectionPreferences;
    /** Distance from the top of the window, in pixels. */
    top: number;
    onVisibilityChange: (section: ApplicationSection, visible: boolean) => void;
    onDefaultChange: (section: ApplicationSection) => void;
    onClose: () => void;
};

export default function PreferencesDialog({
    preferences,
    top,
    onVisibilityChange,
    onDefaultChange,
    onClose,
}: PreferencesDialogProps) {
    return (
        <Modal label="Dashboard preferences" transparent onClose={onClose}>
            <section className="preferences-popover" style={{ top }}>
                <div className="preferences-heading">
                    <div>
                        <h2>Preferences</h2>
                        <p>Choose which sections appear on your dashboard.</p>
                    </div>
                    <button
                        type="button"
                        className="preferences-close"
                        onClick={onClose}
                        aria-label="Close preferences"
                    >
                        <X size={16} />
                    </button>
                </div>

                {/* One section must stay visible, so the last tick is locked. */}
                <label className="preference-option">
                    <input
                        type="checkbox"
                        checked={preferences.showCollegePlacements}
                        disabled={!preferences.showOffCampus}
                        onChange={(event) =>
                            onVisibilityChange(
                                "college-placement",
                                event.target.checked,
                            )
                        }
                    />
                    <span>Show College Placements</span>
                </label>

                <label className="preference-option">
                    <input
                        type="checkbox"
                        checked={preferences.showOffCampus}
                        disabled={!preferences.showCollegePlacements}
                        onChange={(event) =>
                            onVisibilityChange(
                                "off-campus",
                                event.target.checked,
                            )
                        }
                    />
                    <span>Show Off Campus</span>
                </label>

                <label className="default-section-field">
                    <span>Default section on launch</span>
                    <select
                        value={preferences.defaultSection}
                        onChange={(event) =>
                            onDefaultChange(
                                event.target.value as ApplicationSection,
                            )
                        }
                    >
                        {getVisibleSections(preferences).map((section) => (
                            <option key={section} value={section}>
                                {SECTIONS[section].label}
                            </option>
                        ))}
                    </select>
                </label>
            </section>
        </Modal>
    );
}
