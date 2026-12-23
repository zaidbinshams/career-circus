import {
    Filter,
    Grid2X2,
    List,
    Search,
    SlidersHorizontal,
} from "lucide-react";

import type { FilterControls } from "../hooks/useApplicationFilters";
import type { ApplicationSection, RoleType } from "../types/application";
import {
    countActiveFilters,
    type SortOption,
} from "../utils/applicationList";
import {
    COLLEGE_PLACEMENT_STAGES,
    COLLEGE_PLACEMENT_STATUSES,
    OFF_CAMPUS_STAGES,
    OFF_CAMPUS_STATUSES,
    ROLE_TYPES,
} from "../utils/applicationValidation";
import { formatLabel } from "../utils/labels";
import { countActivePayFilters, readPayFilter } from "../utils/payFilter";
import PayFilterFields from "./PayFilterFields";

export type ViewMode = "list" | "grid";

type FilterSelectProps = {
    label: string;
    allLabel: string;
    options: readonly string[];
    value: string;
    onChange: (value: string) => void;
};

function FilterSelect({
    label,
    allLabel,
    options,
    value,
    onChange,
}: FilterSelectProps) {
    return (
        <label className="select-field">
            <span className="sr-only">{label}</span>
            <select
                value={value}
                onChange={(event) => onChange(event.target.value)}
            >
                <option value="all">{allLabel}</option>
                {options.map((option) => (
                    <option key={option} value={option}>
                        {formatLabel(option)}
                    </option>
                ))}
            </select>
        </label>
    );
}

type ApplicationsToolbarProps = {
    section: ApplicationSection;
    controls: FilterControls;
    view: ViewMode;
    onViewChange: (view: ViewMode) => void;
    /** Narrow screens always use cards, so they have no view buttons. */
    showViewSwitch: boolean;
};

export default function ApplicationsToolbar({
    section,
    controls,
    view,
    onViewChange,
    showViewSwitch,
}: ApplicationsToolbarProps) {
    const { filters, changeFilters, isOpen } = controls;
    const isCollege = section === "college-placement";

    const activeFilterCount = countActiveFilters(filters);
    const activePayFilterCount = countActivePayFilters(
        readPayFilter(filters.pay),
    );

    return (
        <div className="toolbar">
            <label className="search-field">
                <Search size={16} aria-hidden="true" />
                <span className="sr-only">Search companies or roles</span>
                <input
                    type="search"
                    placeholder="Search companies or roles..."
                    value={filters.search}
                    onChange={(event) =>
                        changeFilters({ search: event.target.value })
                    }
                />
            </label>

            <button
                type="button"
                className="filter-toggle"
                aria-expanded={isOpen}
                aria-controls="filter-selects pay-filters"
                onClick={() => controls.setIsOpen(!isOpen)}
            >
                <Filter size={16} aria-hidden="true" />
                <span className="filter-toggle__label--wide">
                    Pay range
                    {activePayFilterCount > 0 && ` (${activePayFilterCount})`}
                </span>
                <span className="filter-toggle__label--small">
                    Filters
                    {activeFilterCount > 0 && ` (${activeFilterCount})`}
                </span>
            </button>

            <div
                id="filter-selects"
                className={`filter-selects ${isOpen ? "filter-selects--open" : ""}`}
            >
                <FilterSelect
                    label="Filter by role type"
                    allLabel="All role types"
                    options={ROLE_TYPES}
                    value={filters.roleType}
                    onChange={(value) =>
                        changeFilters({ roleType: value as RoleType | "all" })
                    }
                />
                <FilterSelect
                    label="Filter by status"
                    allLabel="All statuses"
                    options={
                        isCollege
                            ? COLLEGE_PLACEMENT_STATUSES
                            : OFF_CAMPUS_STATUSES
                    }
                    value={filters.status}
                    onChange={(status) => changeFilters({ status })}
                />
                <FilterSelect
                    label="Filter by stage"
                    allLabel="All stages"
                    options={
                        isCollege ? COLLEGE_PLACEMENT_STAGES : OFF_CAMPUS_STAGES
                    }
                    value={filters.stage}
                    onChange={(stage) => changeFilters({ stage })}
                />
            </div>

            {isOpen && (
                <div
                    id="pay-filters"
                    className="pay-filters"
                    role="group"
                    aria-label="Pay filters"
                >
                    <PayFilterFields
                        value={filters.pay}
                        onChange={(pay) => changeFilters({ pay })}
                    />
                </div>
            )}

            <label className="select-field sort-field">
                <SlidersHorizontal size={16} aria-hidden="true" />
                <span className="sr-only">Sort applications</span>
                <select
                    value={controls.sortBy}
                    onChange={(event) =>
                        controls.setSortBy(event.target.value as SortOption)
                    }
                >
                    <option value="date-desc">Newest added</option>
                    <option value="date-asc">Oldest added</option>
                    <option value="company-asc">Company A–Z</option>
                    <option value="company-desc">Company Z–A</option>
                    <option value="stipend-asc">Stipend: low to high</option>
                    <option value="stipend-desc">Stipend: high to low</option>
                    <option value="ctc-asc">CTC: low to high</option>
                    <option value="ctc-desc">CTC: high to low</option>
                </select>
            </label>

            {showViewSwitch && (
                <div className="view-switch" aria-label="Application view">
                    <button
                        type="button"
                        className={`view-button ${view === "list" ? "view-button--active" : ""}`}
                        aria-label="List view"
                        aria-pressed={view === "list"}
                        onClick={() => onViewChange("list")}
                    >
                        <List size={16} />
                    </button>

                    <button
                        type="button"
                        className={`view-button ${view === "grid" ? "view-button--active" : ""}`}
                        aria-label="Grid view"
                        aria-pressed={view === "grid"}
                        onClick={() => onViewChange("grid")}
                    >
                        <Grid2X2 size={16} />
                    </button>
                </div>
            )}
        </div>
    );
}
