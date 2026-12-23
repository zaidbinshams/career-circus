import { lazy, useState, type MouseEvent } from "react";
import { LayoutDashboard, Plus } from "lucide-react";

import type {
  Application,
  ApplicationDraft,
  ApplicationSection,
} from "./types/application";

import { useApplicationFilters } from "./hooks/useApplicationFilters";
import { useApplications } from "./hooks/useApplications";
import { useSavedChoice } from "./hooks/useSavedChoice";

import {
  createValidatedApplication,
  updateValidatedApplication,
} from "./utils/applicationService";
import {
  changeSectionVisibility,
  getVisibleSections,
  loadPreferences,
  savePreferences,
  type SectionPreferences,
} from "./utils/preferences";
import { SECTIONS } from "./utils/sections";

import AnalyticsDashboard from "./components/AnalyticsDashboard";
import AppHeader, { type OpenItem } from "./components/AppHeader";
import ApplicationForm from "./components/ApplicationForm";
import ApplicationsPanel from "./components/ApplicationsPanel";
import type { ViewMode } from "./components/ApplicationsToolbar";
import DeleteDialog from "./components/DeleteDialog";
import type { ImportCommitResult } from "./components/ImportApplications";
import LazyDialog from "./components/LazyDialog";
import Modal from "./components/Modal";
import PreferencesDialog from "./components/PreferencesDialog";
import SectionMetrics from "./components/SectionMetrics";
import ThemeSwitch, { type ThemeMode } from "./components/ThemeSwitch";
import UnreadableNotice from "./components/UnreadableNotice";

import "./App.css";

// These two use the large spreadsheet library, so they are downloaded only
// when they are first opened.
const ImportApplications = lazy(
  () => import("./components/ImportApplications"),
);
const ExportApplications = lazy(
  () => import("./components/ExportApplications"),
);

type Page = "applications" | "analytics";
type Dialog = "form" | "import" | "export" | "preferences";

const THEMES: readonly ThemeMode[] = ["light", "dark"];
const VIEWS: readonly ViewMode[] = ["list", "grid"];

function App() {
  const [theme, setTheme] = useSavedChoice("career-circus-theme", THEMES);
  const [view, setView] = useSavedChoice("career-circus-view", VIEWS);

  const [preferences, setPreferences] =
    useState<SectionPreferences>(loadPreferences);

  const {
    applications,
    isSaved,
    hasSamples,
    addApplications,
    replaceApplication,
    removeApplication,
    addSamples,
    removeSamples,
  } = useApplications();

  const filterControls = useApplicationFilters();

  const [activeSection, setActiveSection] = useState<ApplicationSection>(
    preferences.defaultSection,
  );

  const [page, setPage] = useState<Page>("applications");
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [preferencesTop, setPreferencesTop] = useState(0);

  // The form edits this application, or adds a new one when it is null.
  const [editingApplication, setEditingApplication] =
    useState<Application | null>(null);

  const [applicationToDelete, setApplicationToDelete] =
    useState<Application | null>(null);

  const visibleSections = getVisibleSections(preferences);

  const sectionApplications = applications.filter(
    (application) => application.section === activeSection,
  );

  // Preferences opens on top of either page, so both stay highlighted there.
  const activeItems: OpenItem[] = [];
  if (page === "analytics") activeItems.push("analytics");
  if (dialog !== null && dialog !== "form") activeItems.push(dialog);
  if (activeItems.length === 0) activeItems.push("applications");

  function openOnApplicationsPage(nextDialog: Dialog | null) {
    setPage("applications");
    setDialog(nextDialog);
  }

  function openAddForm() {
    setEditingApplication(null);
    openOnApplicationsPage("form");
  }

  function openEditForm(application: Application) {
    setEditingApplication(application);
    setDialog("form");
  }

  function openPreferences(event: MouseEvent<HTMLButtonElement>) {
    // Place the panel just below the page header.
    const header = event.currentTarget.closest("header");

    setPreferencesTop((header?.getBoundingClientRect().bottom ?? 0) + 8);
    setDialog("preferences");
  }

  function closeDialog() {
    setDialog(null);
    setEditingApplication(null);
  }

  function changeSection(section: ApplicationSection) {
    setActiveSection(section);
    filterControls.clearAllButSearch();
  }

  /** After saving, show the entry's section with nothing filtered out. */
  function showSavedSection(section: ApplicationSection) {
    setActiveSection(section);
    filterControls.clearAll();
  }

  function changePreferences(next: SectionPreferences) {
    setPreferences(next);
    savePreferences(next);
  }

  function handleVisibilityChange(
    section: ApplicationSection,
    visible: boolean,
  ) {
    const next = changeSectionVisibility(preferences, section, visible);

    if (next === null) return;

    changePreferences(next);

    if (section === activeSection && !visible) {
      changeSection(next.defaultSection);
    }
  }

  function handleSaveApplication(draft: ApplicationDraft): string[] | void {
    const result = editingApplication
      ? updateValidatedApplication(editingApplication, draft)
      : createValidatedApplication(draft);

    if (!result.success) return result.errors;

    if (editingApplication) {
      replaceApplication(result.application);
    } else {
      addApplications([result.application]);
    }

    showSavedSection(result.application.section);
    closeDialog();
  }

  function handleImportApplications(
    drafts: ApplicationDraft[],
  ): ImportCommitResult {
    const created: Application[] = [];
    const errors: string[] = [];

    drafts.forEach((draft, index) => {
      const result = createValidatedApplication(draft);

      if (result.success) {
        created.push(result.application);
      } else {
        errors.push(
          `Selected import row ${index + 1}: ${result.errors.join(" ")}`,
        );
      }
    });

    if (created.length > 0) {
      addApplications(created);
      showSavedSection(created[0].section);
    }

    return { importedCount: created.length, errors };
  }

  /** Adds one skipped spreadsheet row and keeps the import open. */
  function handleAddSkippedRow(draft: ApplicationDraft): string[] | void {
    const { errors } = handleImportApplications([draft]);

    if (errors.length > 0) return errors;
  }

  return (
    <div className="app-shell" data-theme={theme}>
      <AppHeader
        active={activeItems}
        onOpenApplications={() => openOnApplicationsPage(null)}
        onOpenAnalytics={() => {
          setPage("analytics");
          setDialog(null);
        }}
        onOpenImport={() => openOnApplicationsPage("import")}
        onOpenExport={() => openOnApplicationsPage("export")}
        onOpenPreferences={openPreferences}
      />

      <main className="main-area" id="main-content" tabIndex={-1}>
        <header className="page-heading">
          <div>
            <p className="eyebrow">YOUR DASHBOARD</p>
            <h1>{page === "analytics" ? "Analytics" : "Applications"}</h1>
            <p className="page-description">
              {page === "analytics"
                ? "Understand your application activity and progress."
                : "Keep track of your opportunities and their progress."}
            </p>
          </div>

          <div className="page-actions">
            <ThemeSwitch theme={theme} onChange={setTheme} />

            {page === "analytics" ? (
              <button
                className="button button--secondary"
                type="button"
                onClick={() => setPage("applications")}
              >
                <LayoutDashboard size={16} />
                <span>Applications</span>
              </button>
            ) : (
              <button
                className="button button--primary"
                type="button"
                onClick={openAddForm}
              >
                <Plus size={16} />
                <span>Add application</span>
              </button>
            )}
          </div>
        </header>

        <UnreadableNotice />

        {hasSamples && (
          <div className="sample-notice">
            <p>
              <strong>You are looking at sample data.</strong> These companies
              are made up. Removing them will not affect your own entries.
            </p>
            <button
              className="button button--secondary"
              type="button"
              onClick={removeSamples}
            >
              Remove sample data
            </button>
          </div>
        )}

        {page === "analytics" ? (
          <AnalyticsDashboard applications={applications} />
        ) : (
          <>
            {!isSaved && (
              <p className="storage-warning" role="status">
                Your changes are only in memory right now. Browser storage is
                unavailable, so they may be lost when you refresh.
              </p>
            )}

            <nav className="section-tabs" aria-label="Application sections">
              {visibleSections.map((section) => (
                <button
                  key={section}
                  type="button"
                  className={`section-tab ${activeSection === section ? "section-tab--active" : ""}`}
                  aria-pressed={activeSection === section}
                  onClick={() => changeSection(section)}
                >
                  {SECTIONS[section].label}
                </button>
              ))}
            </nav>

            <SectionMetrics applications={sectionApplications} />

            <ApplicationsPanel
              section={activeSection}
              applications={sectionApplications}
              controls={filterControls}
              view={view}
              onViewChange={setView}
              isSaved={isSaved}
              onAdd={openAddForm}
              onImport={() => openOnApplicationsPage("import")}
              onTrySamples={
                applications.length === 0
                  ? () => addSamples(visibleSections)
                  : undefined
              }
              onEdit={openEditForm}
              onDelete={setApplicationToDelete}
            />
          </>
        )}
      </main>

      {dialog === "preferences" && (
        <PreferencesDialog
          preferences={preferences}
          top={preferencesTop}
          onVisibilityChange={handleVisibilityChange}
          onDefaultChange={(defaultSection) =>
            changePreferences({ ...preferences, defaultSection })
          }
          onClose={closeDialog}
        />
      )}

      {dialog === "form" && (
        <Modal
          label={editingApplication ? "Edit application" : "Add application"}
          onClose={closeDialog}
        >
          <div className="modal-dialog">
            <ApplicationForm
              key={editingApplication?.id ?? "new-application"}
              initialSection={activeSection}
              initialApplication={editingApplication}
              availableSections={visibleSections}
              onSubmit={handleSaveApplication}
              onCancel={closeDialog}
            />
          </div>
        </Modal>
      )}

      {dialog === "import" && (
        <LazyDialog
          label="Import applications"
          className="import-modal"
          onClose={closeDialog}
        >
          <ImportApplications
            initialSection={activeSection}
            availableSections={visibleSections}
            onImport={handleImportApplications}
            onCancel={closeDialog}
            onAddSkippedRow={handleAddSkippedRow}
          />
        </LazyDialog>
      )}

      {dialog === "export" && (
        <LazyDialog
          label="Export applications"
          className="export-modal"
          onClose={closeDialog}
        >
          <ExportApplications
            applications={applications}
            initialSection={activeSection}
            onCancel={closeDialog}
          />
        </LazyDialog>
      )}

      {applicationToDelete && (
        <DeleteDialog
          companyName={applicationToDelete.companyName}
          onConfirm={() => {
            removeApplication(applicationToDelete.id);
            setApplicationToDelete(null);
          }}
          onCancel={() => setApplicationToDelete(null)}
        />
      )}
    </div>
  );
}

export default App;
