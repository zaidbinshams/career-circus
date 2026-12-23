import { useState } from "react";

import {
    EMPTY_FILTERS,
    type ApplicationFilters,
    type SortOption,
} from "../utils/applicationList";

/** Holds the search, filters and sort order of the applications list. */
export function useApplicationFilters() {
    const [filters, setFilters] = useState<ApplicationFilters>(EMPTY_FILTERS);
    const [sortBy, setSortBy] = useState<SortOption>("date-desc");
    const [isOpen, setIsOpen] = useState(false);

    return {
        filters,
        sortBy,
        setSortBy,
        /** Whether the extra filters are shown in the toolbar. */
        isOpen,
        setIsOpen,

        changeFilters(changes: Partial<ApplicationFilters>) {
            setFilters((current) => ({ ...current, ...changes }));
        },

        /** Clears every filter except the search text. */
        clearAllButSearch() {
            setFilters(({ search }) => ({ ...EMPTY_FILTERS, search }));
        },

        clearAll() {
            setFilters(EMPTY_FILTERS);
        },
    };
}

export type FilterControls = ReturnType<typeof useApplicationFilters>;
