import * as XLSX from "xlsx";

import { DateCell } from "./spreadsheetImport";

/** Excel files start with fixed bytes: "PK" for XLSX, D0 CF for XLS. */
function isExcelFile(bytes: Uint8Array): boolean {
    return (
        (bytes[0] === 0x50 && bytes[1] === 0x4b) ||
        (bytes[0] === 0xd0 && bytes[1] === 0xcf)
    );
}

/**
 * Decodes CSV text. Most files are UTF-8. Older versions of Excel save
 * CSVs as Windows-1252, which is used when the bytes are not valid UTF-8.
 */
function decodeText(bytes: Uint8Array): string {
    if (bytes[0] === 0xff && bytes[1] === 0xfe) {
        return new TextDecoder("utf-16le").decode(bytes);
    }

    try {
        return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    } catch {
        return new TextDecoder("windows-1252").decode(bytes);
    }
}

export function readWorkbook(
    bytes: Uint8Array,
    fileName: string,
): XLSX.WorkBook {
    if (/\.csv$/i.test(fileName) && !isExcelFile(bytes)) {
        return XLSX.read(decodeText(bytes), {
            type: "string",
            // Keep the original text. Without this, SheetJS may turn a
            // value such as 12-15 into a date.
            raw: true,
        });
    }

    return XLSX.read(bytes, { type: "array", cellDates: true });
}

/**
 * Returns a worksheet as rows of cells.
 *
 * Cells use their displayed text, which keeps currency symbols. Cells that
 * Excel stores as dates become DateCell objects so they can be reported.
 */
export function readSheetRows(
    workbook: XLSX.WorkBook,
    sheetName: string,
): unknown[][] {
    const worksheet = workbook.Sheets[sheetName];

    if (!worksheet?.["!ref"]) return [];

    // Always start at A1. Otherwise, row numbers shown to the user would be
    // wrong for sheets whose first rows or columns are empty.
    const range = XLSX.utils.decode_range(worksheet["!ref"]);
    range.s = { r: 0, c: 0 };

    const rows = XLSX.utils.sheet_to_json<unknown[]>(worksheet, {
        header: 1,
        range,
        raw: false,
        defval: null,
        blankrows: true,
    });

    return rows.map((cells, r) =>
        cells.map((value, c) => {
            const cell: XLSX.CellObject | undefined =
                worksheet[XLSX.utils.encode_cell({ r, c })];

            return cell?.t === "d" ? new DateCell(String(value ?? "")) : value;
        }),
    );
}
