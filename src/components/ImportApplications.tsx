import { useMemo, useState, type ChangeEvent } from "react";
import type { WorkBook } from "xlsx";
import {
    AlertTriangle,
    CheckCircle2,
    FileSpreadsheet,
    LoaderCircle,
    RotateCcw,
    Upload,
    X,
} from "lucide-react";

import {
    CURRENCY_CODES,
    type ApplicationDraft,
    type ApplicationSection,
    type CurrencyCode,
} from "../types/application";

import { formatCompensation } from "../utils/compensation";
import { formatLabel } from "../utils/labels";
import { readSheetRows, readWorkbook } from "../utils/spreadsheetFile";
import { ROLE_TYPES } from "../utils/applicationValidation";

import {
    IMPORT_FIELD_INFO,
    parseImportRow,
    suggestColumnMapping,
    textOf,
    EMPTY_COLUMN_MAPPING,
    type ColumnMapping,
    type CtcUnitChoice,
    type CurrencyMode,
    type ImportField,
    type ParsedImportRow,
    type ReadableRowValues,
    type RoleTypeChoice,
} from "../utils/spreadsheetImport";

import ApplicationForm from "./ApplicationForm";
import Modal from "./Modal";

import "./ImportApplications.css";

export type ImportCommitResult = {
    importedCount: number;
    errors: string[];
};

type ImportApplicationsProps = {
    initialSection: ApplicationSection;
    availableSections: ApplicationSection[];
    onImport: (drafts: ApplicationDraft[]) => ImportCommitResult;
    onCancel: () => void;
    onAddSkippedRow: (draft: ApplicationDraft) => string[] | void;
};

type SourceRow = {
    sourceRow: number;
    cells: unknown[];
};

type PreviewRow = SourceRow & ParsedImportRow;

type SkippedRow = {
    sourceRow: number;
    values: ReadableRowValues;
    reasons: string[];
};

type ImportSummary = {
    importedCount: number;
    skippedRows: SkippedRow[];
    omittedFields: ImportField[];
    warnings: string[];
    errors: string[];
};

const MAX_FILE_SIZE = 20 * 1024 * 1024;
const MAX_IMPORT_ROWS = 5000;
const SKIPPED_ROWS_PER_PAGE = 30;

const FIELD_LABELS = Object.fromEntries(
    IMPORT_FIELD_INFO.map((item) => [item.field, item.label]),
) as Record<ImportField, string>;

/** Names each column after its header cell, or "Column 3" if it is blank. */
function headerNames(cells: unknown[]): string[] {
    return cells.map((value, index) => textOf(value) || `Column ${index + 1}`);
}

function hasCellContent(cells: unknown[]): boolean {
    return cells.some((cell) => textOf(cell) !== "");
}

function displayMappedCell(
    cells: unknown[],
    mapping: ColumnMapping,
    field: ImportField,
): string {
    const columnIndex = mapping[field];

    if (columnIndex === null) return "—";

    return textOf(cells[columnIndex]) || "—";
}

function canImportRow(row: PreviewRow): boolean {
    return (
        row.draft !== null &&
        row.errors.length === 0 &&
        !row.needsCtcUnitConfirmation &&
        !row.needsRoleTypeConfirmation
    );
}

function getSkippedReason(row: PreviewRow): string[] {
    if (row.errors.length > 0) {
        return row.errors;
    }

    const reasons: string[] = [];

    if (row.needsRoleTypeConfirmation) {
        reasons.push(
            "Role type is missing and could not be inferred from stipend and CTC.",
        );
    }

    if (row.needsCtcUnitConfirmation) {
        reasons.push(
            `CTC "${row.ambiguousCtcValue ?? ""}" could be a full annual amount or LPA.`,
        );
    }

    if (reasons.length > 0) {
        return reasons;
    }

    if (!row.draft) {
        return ["Required fields are missing or invalid."];
    }

    return ["Not selected for import."];
}

function SheetRowPreview({
    row,
    mapping,
    selected,
    ctcUnitChoice,
    roleTypeChoice,
    onSelect,
    onCtcUnitChange,
    onRoleTypeChange,
}: {
    row: PreviewRow;
    mapping: ColumnMapping;
    selected: boolean;
    ctcUnitChoice: CtcUnitChoice;
    roleTypeChoice: RoleTypeChoice;
    onSelect: (checked: boolean) => void;
    onCtcUnitChange: (choice: CtcUnitChoice) => void;
    onRoleTypeChange: (choice: RoleTypeChoice) => void;
}) {
    const canImport = canImportRow(row);

    // Show the converted value if it could be read, or else the original
    // spreadsheet text so the user can see what is wrong.
    function displayPay(field: "stipend" | "ctc"): string {
        const pay = row.draft ? row.draft[field] : row.readable[field];

        return row.draft || pay
            ? formatCompensation(pay, field, row.currency)
            : displayMappedCell(row.cells, mapping, field);
    }

    function displayChoice(field: "status" | "reachedStage"): string {
        const value = row.readable[field];
        const original = displayMappedCell(row.cells, mapping, field);

        return value === null && original !== "—"
            ? original
            : formatLabel(value);
    }

    const rawRole =
        mapping.role === null
            ? ""
            : textOf(row.cells[mapping.role]);

    return (
        <tr>
            <td>
                <input
                    type="checkbox"
                    aria-label={`Select spreadsheet row ${row.sourceRow}`}
                    checked={selected}
                    disabled={!canImport}
                    onChange={(event) =>
                        onSelect(event.target.checked)
                    }
                />
            </td>

            <td>{row.sourceRow}</td>

            <td>
                {row.draft?.companyName ??
                    displayMappedCell(
                        row.cells,
                        mapping,
                        "companyName",
                    )}
            </td>

            <td>
                {row.roleType ? (
                    formatLabel(row.roleType)
                ) : (
                    <label className="ctc-unit-review">
                        <span className="sr-only">
                            Role type for row {row.sourceRow}
                        </span>

                        <select
                            value={roleTypeChoice}
                            onChange={(event) =>
                                onRoleTypeChange(
                                    event.target.value as RoleTypeChoice,
                                )
                            }
                        >
                            <option value="unconfirmed">
                                Choose role type…
                            </option>

                            {ROLE_TYPES.map((roleType) => (
                                <option key={roleType} value={roleType}>
                                    {formatLabel(roleType)}
                                </option>
                            ))}
                        </select>
                    </label>
                )}
            </td>

            <td>{row.draft?.role ?? (rawRole || "TBD")}</td>

            <td>
                {displayPay("stipend")}
            </td>

            <td>
                {row.needsCtcUnitConfirmation ? (
                    <div className="ctc-unit-review">
                        <strong>{row.ambiguousCtcValue}</strong>

                        <label>
                            <span className="sr-only">
                                CTC unit for row {row.sourceRow}
                            </span>

                            <select
                                value={ctcUnitChoice}
                                onChange={(event) =>
                                    onCtcUnitChange(
                                        event.target.value as CtcUnitChoice,
                                    )
                                }
                            >
                                <option value="unconfirmed">
                                    Confirm unit…
                                </option>

                                <option value="annual">
                                    Full annual amount
                                </option>

                                <option value="lpa">
                                    LPA (multiply by 100,000)
                                </option>
                            </select>
                        </label>
                    </div>
                ) : (
                    displayPay("ctc")
                )}
            </td>

            <td>{row.currency}</td>

            <td>
                {displayChoice("status")}
            </td>

            <td>
                {displayChoice("reachedStage")}
            </td>

            <td>
                {row.errors.length > 0 ? (
                    <div className="import-row-issues import-row-issues--error">
                        <strong>Cannot import</strong>

                        <ul>
                            {row.errors.map((error, index) => (
                                <li key={`${error}-${index}`}>
                                    {error}
                                </li>
                            ))}
                        </ul>
                    </div>
                ) : row.needsCtcUnitConfirmation ||
                    row.needsRoleTypeConfirmation ? (
                    <div className="import-row-issues">
                        <strong>Confirmation needed</strong>

                        {row.needsRoleTypeConfirmation && (
                            <p>
                                Choose a role type. It could not be inferred
                                from the mapped compensation columns.
                            </p>
                        )}

                        {row.needsCtcUnitConfirmation && (
                            <p>
                                Choose whether this CTC value is a full annual
                                amount or LPA.
                            </p>
                        )}
                    </div>
                ) : row.warnings.length > 0 ? (
                    <div className="import-row-issues">
                        <strong>Review notes</strong>

                        <ul>
                            {row.warnings.map((warning, index) => (
                                <li key={`${warning}-${index}`}>
                                    {warning}
                                </li>
                            ))}
                        </ul>
                    </div>
                ) : (
                    <span className="import-valid-label">
                        <CheckCircle2 size={14} />
                        Ready
                    </span>
                )}
            </td>
        </tr>
    );
}

export default function ImportApplications({
    initialSection,
    availableSections,
    onImport,
    onCancel,
    onAddSkippedRow,
}: ImportApplicationsProps) {
    const [workbook, setWorkbook] =
        useState<WorkBook | null>(null);

    const [fileName, setFileName] = useState("");
    const [sheetName, setSheetName] = useState("");
    const [headerRow, setHeaderRow] = useState(0);

    const [mapping, setMapping] = useState<ColumnMapping>({
        ...EMPTY_COLUMN_MAPPING,
    });

    const [section, setSection] = useState<ApplicationSection>(() =>
        availableSections.includes(initialSection)
            ? initialSection
            : availableSections[0] ?? "college-placement",
    );

    // In automatic mode, this is the fallback currency.
    // In fixed mode, it is applied to every imported row.
    const [defaultCurrency, setDefaultCurrency] =
        useState<CurrencyCode>("INR");

    const [currencyMode, setCurrencyMode] =
        useState<CurrencyMode>("auto");

    const [ctcUnitChoices, setCtcUnitChoices] =
        useState<Record<number, CtcUnitChoice>>({});

    const [roleTypeChoices, setRoleTypeChoices] =
        useState<Record<number, RoleTypeChoice>>({});

    // Valid rows are selected unless the user unticks them. Storing only
    // the unticked rows means their choice survives other changes.
    const [untickedRows, setUntickedRows] = useState<Set<number>>(
        () => new Set(),
    );

    const [fileError, setFileError] =
        useState<string | null>(null);

    const [isReading, setIsReading] = useState(false);

    const [summary, setSummary] =
        useState<ImportSummary | null>(null);

    // These are used after the import, to add skipped rows one at a time.
    const [rowBeingAdded, setRowBeingAdded] =
        useState<SkippedRow | null>(null);

    const [addedRows, setAddedRows] = useState<Set<number>>(
        () => new Set(),
    );

    const [visibleSkippedCount, setVisibleSkippedCount] = useState(
        SKIPPED_ROWS_PER_PAGE,
    );

    const matrix = useMemo(
        () =>
            workbook && sheetName
                ? readSheetRows(workbook, sheetName)
                : [],
        [workbook, sheetName],
    );

    const headerStrings = useMemo(
        () => headerNames(matrix[headerRow] ?? []),
        [matrix, headerRow],
    );

    const columnCount = matrix
        .slice(headerRow)
        .reduce(
            (maximum, row) => Math.max(maximum, row.length),
            headerStrings.length,
        );

    const columns = Array.from(
        { length: columnCount },
        (_, index) => ({
            index,
            header: headerStrings[index] ?? `Column ${index + 1}`,
        }),
    );

    const sourceRows: SourceRow[] = useMemo(
        () =>
            matrix
                .slice(headerRow + 1)
                .map((cells, index) => ({
                    sourceRow: headerRow + index + 2,
                    cells,
                }))
                .filter((row) => hasCellContent(row.cells)),
        [matrix, headerRow],
    );

    const tooManyRows = sourceRows.length > MAX_IMPORT_ROWS;

    const previewRows = useMemo<PreviewRow[]>(() => {
        if (tooManyRows) return [];

        return sourceRows.map((row) => ({
            ...row,
            ...parseImportRow(
                row.sourceRow,
                row.cells,
                mapping,
                section,
                defaultCurrency,
                ctcUnitChoices[row.sourceRow] ?? "unconfirmed",
                roleTypeChoices[row.sourceRow] ?? "unconfirmed",
                headerStrings,
                currencyMode,
            ),
        }));
    }, [
        sourceRows,
        mapping,
        section,
        defaultCurrency,
        currencyMode,
        ctcUnitChoices,
        roleTypeChoices,
        headerStrings,
        tooManyRows,
    ]);

    const isSelected = (row: PreviewRow) =>
        canImportRow(row) && !untickedRows.has(row.sourceRow);

    // Currency is optional because automatic detection is available.
    const missingFields = IMPORT_FIELD_INFO.filter(
        (item) =>
            item.field !== "currency" &&
            mapping[item.field] === null,
    );

    const selectedValidRows = previewRows.filter(isSelected);

    const invalidRowCount = previewRows.filter(
        (row) => !canImportRow(row),
    ).length;

    async function handleFileChange(
        event: ChangeEvent<HTMLInputElement>,
    ) {
        const file = event.target.files?.[0];

        // Reset the input so selecting the same file again triggers change.
        event.target.value = "";

        if (!file) return;

        setFileError(null);
        setSummary(null);
        setWorkbook(null);
        setFileName("");

        if (file.size > MAX_FILE_SIZE) {
            setFileError(
                "The file exceeds the 20 MB import limit.",
            );
            return;
        }

        if (!/\.(xlsx|xls|xlsm|csv)$/i.test(file.name)) {
            setFileError(
                "Choose an .xlsx, .xls, .xlsm, or .csv file.",
            );
            return;
        }

        setIsReading(true);

        try {
            // Reading a large file briefly blocks the page. Wait a moment
            // first, so the browser can show the loading message.
            await new Promise((resolve) => setTimeout(resolve, 50));

            const parsed = readWorkbook(
                new Uint8Array(await file.arrayBuffer()),
                file.name,
            );

            if (parsed.SheetNames.length === 0) {
                setFileError(
                    "No worksheets were found in this file.",
                );
                return;
            }

            setWorkbook(parsed);
            setFileName(file.name);

            setSection(
                availableSections.includes(initialSection)
                    ? initialSection
                    : availableSections[0] ?? "college-placement",
            );

            openSheet(parsed, parsed.SheetNames[0]);
        } catch {
            setFileError(
                "The file could not be read. Check that it is a valid spreadsheet and try again.",
            );
        } finally {
            setIsReading(false);
        }
    }

    /** Opens a worksheet and starts again with fresh column matches. */
    function openSheet(
        nextWorkbook: WorkBook,
        nextSheet: string,
        nextHeaderRow?: number,
    ) {
        const rows = readSheetRows(nextWorkbook, nextSheet);

        // Unless a header row was chosen, use the first row with content.
        const headerIndex =
            nextHeaderRow ?? Math.max(0, rows.findIndex(hasCellContent));

        setSheetName(nextSheet);
        setHeaderRow(headerIndex);
        setMapping(suggestColumnMapping(headerNames(rows[headerIndex] ?? [])));
        setCtcUnitChoices({});
        setRoleTypeChoices({});
        setUntickedRows(new Set());
        setSummary(null);
    }

    function changeMapping(
        field: ImportField,
        index: number | null,
    ) {
        setMapping((current) => {
            const next = { ...current };

            // Keep mapping one-to-one.
            if (index !== null) {
                for (const key of Object.keys(next) as ImportField[]) {
                    if (
                        key !== field &&
                        next[key] === index
                    ) {
                        next[key] = null;
                    }
                }
            }

            next[field] = index;

            return next;
        });

        setCtcUnitChoices({});
        setRoleTypeChoices({});
        setSummary(null);
    }

    function resetAutoMapping() {
        setMapping(suggestColumnMapping(headerStrings));
        setCtcUnitChoices({});
        setRoleTypeChoices({});
        setSummary(null);
    }

    function setRowSelected(
        sourceRow: number,
        checked: boolean,
    ) {
        setUntickedRows((current) => {
            const next = new Set(current);

            if (checked) {
                next.delete(sourceRow);
            } else {
                next.add(sourceRow);
            }

            return next;
        });
    }

    function setAllValidRows(checked: boolean) {
        setUntickedRows(
            checked
                ? new Set()
                : new Set(previewRows.map((row) => row.sourceRow)),
        );
    }

    function setCtcUnitChoice(
        sourceRow: number,
        choice: CtcUnitChoice,
    ) {
        setCtcUnitChoices((current) => {
            const next = { ...current };

            if (choice === "unconfirmed") {
                delete next[sourceRow];
            } else {
                next[sourceRow] = choice;
            }

            return next;
        });

        setSummary(null);
    }

    function setRoleTypeChoice(
        sourceRow: number,
        choice: RoleTypeChoice,
    ) {
        setRoleTypeChoices((current) => {
            const next = { ...current };

            if (choice === "unconfirmed") {
                delete next[sourceRow];
            } else {
                next[sourceRow] = choice;
            }

            return next;
        });

        setSummary(null);
    }

    function changeCurrencyMode(nextMode: CurrencyMode) {
        setCurrencyMode(nextMode);
        setSummary(null);
    }

    function changeDefaultCurrency(nextCurrency: CurrencyCode) {
        setDefaultCurrency(nextCurrency);
        setSummary(null);
    }

    function commitImport() {
        const rowsToImport = selectedValidRows;

        const result = onImport(
            rowsToImport.map(
                (row) => row.draft as ApplicationDraft,
            ),
        );

        const importedSourceRows = new Set(
            rowsToImport.map((row) => row.sourceRow),
        );

        const skippedRows: SkippedRow[] = previewRows
            .filter(
                (row) =>
                    !importedSourceRows.has(row.sourceRow),
            )
            .map((row) => ({
                sourceRow: row.sourceRow,
                values: row.readable,
                reasons: getSkippedReason(row),
            }));

        setAddedRows(new Set());
        setVisibleSkippedCount(SKIPPED_ROWS_PER_PAGE);

        setSummary({
            importedCount: result.importedCount,
            skippedRows,
            omittedFields: missingFields.map(
                (item) => item.field,
            ),
            warnings: rowsToImport.flatMap((row) =>
                row.warnings.map(
                    (warning) =>
                        `Row ${row.sourceRow}: ${warning}`,
                ),
            ),
            errors: result.errors,
        });
    }

    function addSkippedRow(draft: ApplicationDraft): string[] | void {
        if (!rowBeingAdded) return;

        const errors = onAddSkippedRow(draft);

        if (errors && errors.length > 0) return errors;

        setAddedRows((current) =>
            new Set(current).add(rowBeingAdded.sourceRow),
        );
        setRowBeingAdded(null);
    }

    if (summary) {
        return (
            <section className="import-wizard">
                <header className="import-wizard__header">
                    <div className="import-wizard__heading-icon">
                        <CheckCircle2 size={22} />
                    </div>

                    <div>
                        <p className="form-eyebrow">
                            IMPORT REVIEW
                        </p>

                        <h2>Import summary</h2>

                        <p className="form-description">
                            {summary.importedCount > 0
                                ? "Your selected valid rows have been added to the dashboard."
                                : "No rows were imported. You can add them one at a time below."}
                        </p>
                    </div>

                    <button
                        type="button"
                        className="form-close"
                        onClick={onCancel}
                        aria-label="Close import"
                    >
                        <X size={18} />
                    </button>
                </header>

                <div className="import-summary-metrics">
                    <div>
                        <span>Imported</span>
                        <strong>{summary.importedCount + addedRows.size}</strong>
                    </div>

                    <div>
                        <span>Not imported</span>
                        <strong>{summary.skippedRows.length - addedRows.size}</strong>
                    </div>
                </div>

                {summary.errors.length > 0 && (
                    <div className="import-notice import-notice--warning">
                        <AlertTriangle size={16} />

                        <div>
                            <strong>
                                Some records could not be saved
                            </strong>

                            <ul>
                                {summary.errors.map((error, index) => (
                                    <li key={`${error}-${index}`}>
                                        {error}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                )}

                {summary.omittedFields.length > 0 && (
                    <div className="import-notice">
                        <AlertTriangle size={16} />

                        <div>
                            <strong>Columns not mapped</strong>

                            <p>
                                {summary.omittedFields
                                    .map(
                                        (field) =>
                                            FIELD_LABELS[field],
                                    )
                                    .join(", ")}
                            </p>

                            <p>
                                Missing optional details can be filled in later by editing
                                the imported application. Rows without a company name, with
                                invalid values, or needing an unresolved role-type or
                                CTC-unit choice are not imported. Currency can be detected
                                automatically or assigned using the currency settings.
                            </p>
                        </div>
                    </div>
                )}

                {summary.warnings.length > 0 && (
                    <details className="import-details">
                        <summary>
                            Review {summary.warnings.length} import note
                            {summary.warnings.length === 1 ? "" : "s"}
                        </summary>

                        <ul>
                            {summary.warnings.map((warning, index) => (
                                <li key={`${warning}-${index}`}>
                                    {warning}
                                </li>
                            ))}
                        </ul>
                    </details>
                )}

                {summary.skippedRows.length > 0 && (
                    <div className="import-skipped-list">
                        <h3>Rows to review or add manually</h3>

                        <p>
                            These rows were not imported. Add one to open the form with
                            its readable values filled in, then complete the rest.
                        </p>

                        <ul>
                            {summary.skippedRows
                                .slice(0, visibleSkippedCount)
                                .map((row) => (
                                    <li key={row.sourceRow}>
                                        <div>
                                            <strong>
                                                Row {row.sourceRow}
                                                {row.values.companyName &&
                                                    `: ${row.values.companyName}`}
                                            </strong>

                                            <span>
                                                {row.reasons.join(" ")}
                                            </span>
                                        </div>

                                        {addedRows.has(row.sourceRow) ? (
                                            <span className="import-valid-label">
                                                <CheckCircle2 size={14} />
                                                Added
                                            </span>
                                        ) : (
                                            <button
                                                type="button"
                                                className="import-text-button"
                                                aria-label={`Add row ${row.sourceRow}`}
                                                onClick={() =>
                                                    setRowBeingAdded(row)
                                                }
                                            >
                                                Add this row
                                            </button>
                                        )}
                                    </li>
                                ))}
                        </ul>

                        {summary.skippedRows.length > visibleSkippedCount && (
                            <button
                                type="button"
                                className="import-text-button"
                                onClick={() =>
                                    setVisibleSkippedCount(
                                        (current) =>
                                            current + SKIPPED_ROWS_PER_PAGE,
                                    )
                                }
                            >
                                Show more (
                                {summary.skippedRows.length -
                                    visibleSkippedCount}{" "}
                                left)
                            </button>
                        )}
                    </div>
                )}

                <footer className="import-wizard__footer">
                    <button
                        type="button"
                        className="form-button form-button--primary"
                        onClick={onCancel}
                    >
                        Done
                    </button>
                </footer>

                {rowBeingAdded && (
                    <Modal
                        label={`Add spreadsheet row ${rowBeingAdded.sourceRow}`}
                        onClose={() => setRowBeingAdded(null)}
                    >
                        <div className="modal-dialog">
                            <ApplicationForm
                                initialSection={rowBeingAdded.values.section}
                                initialValues={rowBeingAdded.values}
                                notice={{
                                    title: `Spreadsheet row ${rowBeingAdded.sourceRow} was not imported`,
                                    messages: rowBeingAdded.reasons,
                                }}
                                availableSections={availableSections}
                                onSubmit={addSkippedRow}
                                onCancel={() => setRowBeingAdded(null)}
                            />
                        </div>
                    </Modal>
                )}
            </section>
        );
    }

    return (
        <section className="import-wizard">
            <header className="import-wizard__header">
                <div className="import-wizard__heading-icon">
                    <FileSpreadsheet size={22} />
                </div>

                <div>
                    <p className="form-eyebrow">
                        SPREADSHEET IMPORT
                    </p>

                    <h2>Import applications</h2>

                    <p className="form-description">
                        Map your spreadsheet columns, review the records, and choose
                        exactly which valid rows to import.
                    </p>
                </div>

                <button
                    type="button"
                    className="form-close"
                    onClick={onCancel}
                    aria-label="Close import"
                >
                    <X size={18} />
                </button>
            </header>

            <div className="import-notice">
                <Upload size={16} />

                <div>
                    <strong>Your file stays in this browser</strong>

                    <p>
                        Only mapped fields are used. Other columns are ignored.
                        Review the preview before importing; invalid or ambiguous rows
                        cannot be selected.
                    </p>
                </div>
            </div>

            <div className="import-notice">
                <FileSpreadsheet size={16} />

                <div>
                    <strong>Units and currencies are handled automatically</strong>

                    <p>
                        CTC headers containing LPA or lakhs are multiplied by
                        100,000. Stipend headers containing KPM or thousands per
                        month are multiplied by 1,000. The preview shows the
                        converted amounts and resolved currency before import.
                    </p>
                </div>
            </div>

            <label className="import-file-picker" aria-busy={isReading}>
                {isReading ? <LoaderCircle size={22} /> : <Upload size={22} />}

                <strong role="status">
                    {isReading
                        ? "Reading your file…"
                        : fileName || "Choose a spreadsheet"}
                </strong>

                <span>
                    Supported: XLSX, XLS, XLSM, CSV · Maximum 20 MB
                </span>

                <input
                    type="file"
                    accept=".xlsx,.xls,.xlsm,.csv"
                    disabled={isReading}
                    onChange={handleFileChange}
                />
            </label>

            {fileError && (
                <p className="import-file-error" role="alert">
                    {fileError}
                </p>
            )}

            {workbook && (
                <>
                    <div className="import-settings-grid">
                        <label className="import-control">
                            <span>Worksheet</span>

                            <select
                                value={sheetName}
                                onChange={(event) =>
                                    openSheet(workbook, event.target.value)
                                }
                            >
                                {workbook.SheetNames.map((name) => (
                                    <option key={name} value={name}>
                                        {name}
                                    </option>
                                ))}
                            </select>
                        </label>

                        <label className="import-control">
                            <span>Header row</span>

                            <select
                                value={headerRow}
                                onChange={(event) =>
                                    openSheet(
                                        workbook,
                                        sheetName,
                                        Number(event.target.value),
                                    )
                                }
                            >
                                {matrix.slice(0, 20).map((cells, index) => (
                                    <option key={index} value={index}>
                                        Row {index + 1}:{" "}
                                        {cells
                                            .map(textOf)
                                            .filter(Boolean)
                                            .join(" · ")
                                            .slice(0, 65) || "(blank)"}
                                    </option>
                                ))}
                            </select>
                        </label>

                        <label className="import-control">
                            <span>Import into</span>

                            <select
                                value={section}
                                onChange={(event) => {
                                    setSection(
                                        event.target.value as ApplicationSection,
                                    );
                                    setSummary(null);
                                }}
                            >
                                {availableSections.map((option) => (
                                    <option key={option} value={option}>
                                        {option === "college-placement"
                                            ? "College Placements"
                                            : "Off Campus"}
                                    </option>
                                ))}
                            </select>
                        </label>

                        <label className="import-control">
                            <span>Currency handling</span>

                            <select
                                value={currencyMode}
                                onChange={(event) =>
                                    changeCurrencyMode(
                                        event.target.value as CurrencyMode,
                                    )
                                }
                            >
                                <option value="auto">
                                    Automatic detection
                                </option>

                                <option value="fixed">
                                    One currency for all rows
                                </option>
                            </select>

                            <small>
                                {currencyMode === "auto"
                                    ? "Uses a mapped currency column, then compensation values and headers. The selected fallback is used when currency cannot be identified."
                                    : "Applies the selected currency to every imported row. Mapped currency values and detected symbols are ignored."}
                            </small>
                        </label>

                        <label className="import-control">
                            <span>
                                {currencyMode === "auto"
                                    ? "Fallback currency"
                                    : "Currency for all rows"}
                            </span>

                            <select
                                value={defaultCurrency}
                                onChange={(event) =>
                                    changeDefaultCurrency(
                                        event.target.value as CurrencyCode,
                                    )
                                }
                            >
                                {CURRENCY_CODES.map((code) => (
                                    <option key={code} value={code}>
                                        {code}
                                    </option>
                                ))}
                            </select>

                            <small>
                                {currencyMode === "auto"
                                    ? "Used when no reliable currency information is found."
                                    : "Every imported application will use this currency."}
                            </small>
                        </label>
                    </div>

                    <div className="import-section-heading">
                        <div>
                            <h3>Map your columns</h3>

                            <p>
                                Automatic matches are suggestions. Check them and change
                                any mapping that is incorrect.
                            </p>
                        </div>

                        <button
                            type="button"
                            className="import-text-button"
                            onClick={resetAutoMapping}
                        >
                            <RotateCcw size={14} />
                            Auto-detect
                        </button>
                    </div>

                    <div className="import-mapping-grid">
                        {IMPORT_FIELD_INFO.map((item) => {
                            const currencyMappingDisabled =
                                item.field === "currency" &&
                                currencyMode === "fixed";

                            let helpText = item.help;

                            if (item.field === "currency") {
                                helpText =
                                    currencyMode === "auto"
                                        ? "Optional per-row override. If mapped, recognized currency values in this column take priority over automatic detection."
                                        : "This mapping is retained but ignored while one currency is applied to all rows.";
                            }

                            return (
                                <label
                                    className="import-control"
                                    key={item.field}
                                >
                                    <span>
                                        {item.label}

                                        {item.required && (
                                            <span className="import-required">
                                                Required
                                            </span>
                                        )}
                                    </span>

                                    <select
                                        value={
                                            mapping[item.field] === null
                                                ? ""
                                                : String(
                                                    mapping[item.field],
                                                )
                                        }
                                        disabled={currencyMappingDisabled}
                                        onChange={(event) =>
                                            changeMapping(
                                                item.field,
                                                event.target.value === ""
                                                    ? null
                                                    : Number(
                                                        event.target.value,
                                                    ),
                                            )
                                        }
                                    >
                                        <option value="">
                                            Not mapped
                                        </option>

                                        {columns.map((column) => {
                                            const usedByOtherField = (
                                                Object.keys(
                                                    mapping,
                                                ) as ImportField[]
                                            ).some(
                                                (field) =>
                                                    field !== item.field &&
                                                    mapping[field] ===
                                                    column.index,
                                            );

                                            return (
                                                <option
                                                    key={column.index}
                                                    value={column.index}
                                                    disabled={usedByOtherField}
                                                >
                                                    {String.fromCharCode(
                                                        65 +
                                                        (column.index %
                                                            26),
                                                    )}
                                                    {column.index >= 26
                                                        ? Math.floor(
                                                            column.index / 26,
                                                        )
                                                        : ""}{" "}
                                                    — {column.header}
                                                </option>
                                            );
                                        })}
                                    </select>

                                    <small>{helpText}</small>
                                </label>
                            );
                        })}
                    </div>

                    {missingFields.length > 0 && (
                        <div className="import-notice import-notice--warning">
                            <AlertTriangle size={16} />

                            <div>
                                <strong>
                                    Some website fields are not mapped
                                </strong>

                                <p>
                                    {missingFields
                                        .map(
                                            (field) =>
                                                FIELD_LABELS[field.field],
                                        )
                                        .join(", ")}
                                </p>

                                <p>
                                    Company name is the only required column mapping.
                                    A blank or unmapped role becomes TBD. Without a role
                                    type column, role type is inferred from stipend and
                                    CTC; rows without enough
                                    compensation information need a role-type choice.
                                    Missing status or stage remains blank. Missing
                                    applicable compensation becomes TBD. Currency can
                                    be detected automatically or assigned using the
                                    currency settings above.
                                </p>
                            </div>
                        </div>
                    )}

                    {tooManyRows ? (
                        <div className="import-notice import-notice--warning">
                            <AlertTriangle size={16} />

                            <div>
                                <strong>
                                    Too many rows for one import
                                </strong>

                                <p>
                                    This worksheet contains more than {MAX_IMPORT_ROWS}
                                    {" "}data rows. Split it into smaller files and
                                    import them separately.
                                </p>
                            </div>
                        </div>
                    ) : (
                        <>
                            <div className="import-section-heading import-preview-heading">
                                <div>
                                    <h3>Preview and select rows</h3>

                                    <p>
                                        {selectedValidRows.length} valid row
                                        {selectedValidRows.length === 1
                                            ? ""
                                            : "s"}{" "}
                                        selected · {invalidRowCount} row
                                        {invalidRowCount === 1
                                            ? ""
                                            : "s"}{" "}
                                        need review
                                    </p>
                                </div>

                                <div className="import-selection-buttons">
                                    <button
                                        type="button"
                                        className="import-text-button"
                                        onClick={() =>
                                            setAllValidRows(true)
                                        }
                                    >
                                        Select valid
                                    </button>

                                    <button
                                        type="button"
                                        className="import-text-button"
                                        onClick={() =>
                                            setAllValidRows(false)
                                        }
                                    >
                                        Clear selection
                                    </button>
                                </div>
                            </div>

                            <div className="import-preview-table">
                                <table>
                                    <thead>
                                        <tr>
                                            <th scope="col">Import</th>
                                            <th scope="col">Row</th>
                                            <th scope="col">Company</th>
                                            <th scope="col">Role type</th>
                                            <th scope="col">Role</th>
                                            <th scope="col">Stipend</th>
                                            <th scope="col">CTC</th>
                                            <th scope="col">Currency</th>
                                            <th scope="col">Status</th>
                                            <th scope="col">Stage</th>
                                            <th scope="col">Review</th>
                                        </tr>
                                    </thead>

                                    <tbody>
                                        {previewRows.map((row) => (
                                            <SheetRowPreview
                                                key={row.sourceRow}
                                                row={row}
                                                mapping={mapping}
                                                selected={isSelected(row)}
                                                ctcUnitChoice={
                                                    ctcUnitChoices[
                                                    row.sourceRow
                                                    ] ?? "unconfirmed"
                                                }
                                                roleTypeChoice={
                                                    roleTypeChoices[
                                                    row.sourceRow
                                                    ] ?? "unconfirmed"
                                                }
                                                onSelect={(checked) =>
                                                    setRowSelected(
                                                        row.sourceRow,
                                                        checked,
                                                    )
                                                }
                                                onCtcUnitChange={(choice) =>
                                                    setCtcUnitChoice(
                                                        row.sourceRow,
                                                        choice,
                                                    )
                                                }
                                                onRoleTypeChange={(choice) =>
                                                    setRoleTypeChoice(
                                                        row.sourceRow,
                                                        choice,
                                                    )
                                                }
                                            />
                                        ))}
                                    </tbody>
                                </table>

                                {previewRows.length === 0 && (
                                    <p className="import-empty-preview">
                                        No data rows were found below the selected header row.
                                    </p>
                                )}
                            </div>
                        </>
                    )}
                </>
            )}

            <footer className="import-wizard__footer">
                <button
                    type="button"
                    className="form-button form-button--secondary"
                    onClick={onCancel}
                >
                    Cancel
                </button>

                <button
                    type="button"
                    className="form-button form-button--primary"
                    disabled={
                        !workbook ||
                        previewRows.length === 0 ||
                        tooManyRows
                    }
                    onClick={commitImport}
                >
                    {previewRows.length > 0 && selectedValidRows.length === 0
                        ? "Add rows one at a time"
                        : `Import ${selectedValidRows.length} selected`}
                </button>
            </footer>
        </section>
    );
}