import type { ReactNode } from "react";
import { Briefcase, Plus, Upload } from "lucide-react";

import type { FilterControls } from "../hooks/useApplicationFilters";
import { useMediaQuery } from "../hooks/useMediaQuery";
import type { Application, ApplicationSection } from "../types/application";
import {
    filterApplications,
    hasAnyFilter,
    sortApplications,
} from "../utils/applicationList";
import { SECTIONS } from "../utils/sections";
import { ApplicationCards, ApplicationsTable } from "./ApplicationsList";
import ApplicationsToolbar, { type ViewMode } from "./ApplicationsToolbar";

type ApplicationsPanelProps = {
    section: ApplicationSection;
    /** Every application in this section, before filtering. */
    applications: Application[];
    controls: FilterControls;
    view: ViewMode;
    onViewChange: (view: ViewMode) => void;
    isSaved: boolean;
    onAdd: () => void;
    onImport: () => void;
    /** Left out when there are already entries in another section. */
    onTrySamples?: () => void;
    onEdit: (application: Application) => void;
    onDelete: (application: Application) => void;
};

function EmptyState({
    title,
    text,
    children,
}: {
    title: string;
    text: string;
    children: ReactNode;
}) {
    return (
        <div className="empty-state">
            <div className="empty-state-icon">
                <Briefcase size={22} strokeWidth={1.6} />
            </div>
            <h3>{title}</h3>
            <p>{text}</p>
            {children}
        </div>
    );
}

/** The toolbar with the list of applications below it. */
export default function ApplicationsPanel({
    section,
    applications,
    controls,
    view,
    onViewChange,
    isSaved,
    onAdd,
    onImport,
    onTrySamples,
    onEdit,
    onDelete,
}: ApplicationsPanelProps) {
    // The table does not fit on narrow screens, so they always use cards.
    // Keep this width the same as the "Filters" button in PayFilterFields.css.
    const isNarrow = useMediaQuery("(max-width: 850px)");

    const shown = sortApplications(
        filterApplications(applications, controls.filters),
        controls.sortBy,
    );

    const isFiltered = hasAnyFilter(controls.filters);

    const clearButton = isFiltered && (
        <button
            className="button button--secondary"
            type="button"
            onClick={controls.clearAll}
        >
            Clear filters
        </button>
    );

    function renderList() {
        if (applications.length === 0) {
            return (
                <EmptyState
                    title="No applications yet"
                    text="Track every company you apply to, how far you got and what it pays. Everything stays in this browser."
                >
                    <div className="empty-state-actions">
                        <button
                            className="button button--primary"
                            type="button"
                            onClick={onAdd}
                        >
                            <Plus size={16} />
                            Add application
                        </button>
                        <button
                            className="button button--secondary"
                            type="button"
                            onClick={onImport}
                        >
                            <Upload size={16} />
                            Import spreadsheet
                        </button>
                        {onTrySamples && (
                            <button
                                className="button button--secondary"
                                type="button"
                                onClick={onTrySamples}
                            >
                                Try sample data
                            </button>
                        )}
                    </div>
                    {clearButton}
                </EmptyState>
            );
        }

        if (shown.length === 0) {
            return (
                <EmptyState
                    title="No matching applications"
                    text="Try changing your search or filters."
                >
                    {clearButton}
                </EmptyState>
            );
        }

        const List =
            view === "list" && !isNarrow ? ApplicationsTable : ApplicationCards;

        return (
            <List applications={shown} onEdit={onEdit} onDelete={onDelete} />
        );
    }

    return (
        <section className="applications-panel">
            <div className="panel-heading">
                <div>
                    <h2>{SECTIONS[section].label}</h2>
                    <p>{SECTIONS[section].description}</p>
                </div>
                <span className="record-count">
                    {shown.length}{" "}
                    {shown.length === 1 ? "application" : "applications"}
                </span>
            </div>

            <ApplicationsToolbar
                section={section}
                controls={controls}
                view={view}
                onViewChange={onViewChange}
                showViewSwitch={!isNarrow}
            />

            {isFiltered && (
                <div className="filter-summary">
                    <span>
                        Showing {shown.length} of {applications.length}{" "}
                        applications
                    </span>
                    <button type="button" onClick={controls.clearAll}>
                        Clear filters
                    </button>
                </div>
            )}

            {renderList()}

            <footer className="panel-footer">
                <span>
                    {isSaved
                        ? "Saved locally in this browser"
                        : "Local saving unavailable"}
                </span>
                <span>Not synced across devices</span>
            </footer>
        </section>
    );
}
