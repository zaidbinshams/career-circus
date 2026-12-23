import { describe, expect, it } from "vitest";
import * as XLSX from "xlsx";

import { readSheetRows, readWorkbook } from "./spreadsheetFile";
import { DateCell } from "./spreadsheetImport";

function readCsv(content: string | Uint8Array): unknown[][] {
    const bytes =
        typeof content === "string"
            ? new TextEncoder().encode(content)
            : content;

    const workbook = readWorkbook(bytes, "applications.csv");

    return readSheetRows(workbook, workbook.SheetNames[0]);
}

function readExcel(worksheet: XLSX.WorkSheet): unknown[][] {
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Sheet1");

    const bytes = new Uint8Array(
        XLSX.write(workbook, { type: "array", bookType: "xlsx" }),
    );

    return readSheetRows(readWorkbook(bytes, "applications.xlsx"), "Sheet1");
}

describe("CSV files", () => {
    it.each(["12-15", "1-2", "8/10", "12-15-2001", "March 5", "2026-12-15"])(
        "keeps %s as the original text",
        (text) => {
            expect(readCsv(`Company,CTC\nAcme,${text}\n`)[1]).toEqual([
                "Acme",
                text,
            ]);
        },
    );

    it("reads rupee signs and accents from UTF-8", () => {
        expect(readCsv("Company,CTC\nCafé,₹12 LPA\n")[1]).toEqual([
            "Café",
            "₹12 LPA",
        ]);
    });

    it("ignores a UTF-8 byte order mark", () => {
        expect(readCsv("\uFEFFCompany,CTC\nAcme,12\n")[0][0]).toBe("Company");
    });

    it("reads accents from an older Windows-1252 file", () => {
        // 0xE9 is é in Windows-1252 and is not valid UTF-8 here.
        const bytes = new Uint8Array([
            ...new TextEncoder().encode("Company\nCaf"),
            0xe9,
            0x0a,
        ]);

        expect(readCsv(bytes)[1]).toEqual(["Café"]);
    });
});

describe("Excel files", () => {
    it("marks cells stored as dates and keeps what Excel displays", () => {
        const rows = readExcel({
            "!ref": "A1:B2",
            A1: { t: "s", v: "Company" },
            B1: { t: "s", v: "CTC" },
            A2: { t: "s", v: "Acme" },
            B2: { t: "n", v: 46371, z: "d-mmm" },
        });

        expect(rows[1][0]).toBe("Acme");
        expect(rows[1][1]).toBeInstanceOf(DateCell);
        expect((rows[1][1] as DateCell).text).toBe("15-Dec");
    });

    it("keeps real row numbers when the first rows are empty", () => {
        const rows = readExcel({
            "!ref": "B3:B4",
            B3: { t: "s", v: "Company" },
            B4: { t: "s", v: "Acme" },
        });

        expect(rows).toHaveLength(4);
        expect(rows[3][1]).toBe("Acme");
    });
});
