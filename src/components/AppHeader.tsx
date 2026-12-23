import type { MouseEvent } from "react";
import {
    BarChart3,
    Download,
    LayoutDashboard,
    Settings,
    Upload,
} from "lucide-react";

export type OpenItem =
    | "applications"
    | "analytics"
    | "import"
    | "export"
    | "preferences";

type AppHeaderProps = {
    /** The menu item to highlight. */
    active: OpenItem[];
    onOpenApplications: () => void;
    onOpenAnalytics: () => void;
    onOpenImport: () => void;
    onOpenExport: () => void;
    onOpenPreferences: (event: MouseEvent<HTMLButtonElement>) => void;
};

/** The wordmark and main menu at the top of every page. */
export default function AppHeader({
    active,
    onOpenApplications,
    onOpenAnalytics,
    onOpenImport,
    onOpenExport,
    onOpenPreferences,
}: AppHeaderProps) {
    const itemClass = (item: OpenItem) =>
        `nav-item ${active.includes(item) ? "nav-item--active" : ""}`;

    return (
        <header className="sidebar">
            <a
                className="brand"
                href="#main-content"
                aria-label="Career Circus home"
            >
                <span className="wordmark">career circus</span>
            </a>

            <nav className="sidebar-nav" aria-label="Main navigation">
                <button
                    className={itemClass("applications")}
                    type="button"
                    onClick={onOpenApplications}
                >
                    <LayoutDashboard size={18} />
                    <span>Applications</span>
                </button>

                <button
                    className={itemClass("analytics")}
                    type="button"
                    aria-pressed={active.includes("analytics")}
                    onClick={onOpenAnalytics}
                >
                    <BarChart3 size={18} />
                    <span>Analytics</span>
                </button>

                <button
                    className={itemClass("import")}
                    type="button"
                    aria-pressed={active.includes("import")}
                    onClick={onOpenImport}
                >
                    <Upload size={18} />
                    <span>Import</span>
                </button>

                <button
                    className={itemClass("export")}
                    type="button"
                    aria-pressed={active.includes("export")}
                    onClick={onOpenExport}
                >
                    <Download size={18} />
                    <span>Export</span>
                </button>

                <button
                    className={itemClass("preferences")}
                    type="button"
                    aria-haspopup="dialog"
                    onClick={onOpenPreferences}
                >
                    <Settings size={18} />
                    <span>Preferences</span>
                </button>
            </nav>
        </header>
    );
}
