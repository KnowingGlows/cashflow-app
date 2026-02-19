import * as XLSX from "xlsx";
import type { RawTransaction, ParsedStatement, StatementMetadata } from "@/types/transaction";

const HEADER_ROW = 20;
const DATA_START_ROW = 22;

const FOOTER_MARKERS = [
  "generated on",
  "this is a computer",
  "end of statement",
  "disclaimer",
  "customers are requested",
  "gstin",
  "# this",
];

function isFooterRow(row: unknown[]): boolean {
  const first = String(row[0] || "").toLowerCase().trim();
  if (!first) return false;
  return FOOTER_MARKERS.some((m) => first.includes(m));
}

function isEmptyRow(row: unknown[]): boolean {
  return row.every((cell) => cell === null || cell === undefined || String(cell).trim() === "");
}

function isSeparatorRow(row: unknown[]): boolean {
  const first = String(row[0] || "").trim();
  return first.startsWith("*") && first.length > 3;
}

function parseDate(dateStr: string): Date {
  const trimmed = String(dateStr).trim();
  // Handle DD/MM/YY format
  const match = trimmed.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);
  if (match) {
    const day = parseInt(match[1], 10);
    const month = parseInt(match[2], 10) - 1;
    let year = parseInt(match[3], 10);
    if (year < 100) year += 2000;
    return new Date(year, month, day);
  }
  // Fallback: try native parsing
  return new Date(trimmed);
}

function extractMetadata(rows: unknown[][]): StatementMetadata {
  let accountNumber = "";
  let accountHolder = "";
  let branch = "";
  let periodStart = new Date();
  let periodEnd = new Date();
  let generatedAt = "";

  for (let i = 0; i < Math.min(rows.length, 20); i++) {
    const row = rows[i];
    if (!row || !row[0]) continue;
    const text = String(row[0]).trim();

    // Account number patterns
    if (text.includes("Account No")) {
      const val = String(row[1] || row[2] || "").trim();
      if (val) accountNumber = val;
    }
    if (text.includes("Account Number")) {
      const val = String(row[1] || row[2] || "").trim();
      if (val) accountNumber = val;
    }
    // Try to find account number in different column positions
    for (let j = 0; j < row.length; j++) {
      const cell = String(row[j] || "");
      const accMatch = cell.match(/(?:Account\s*(?:No|Number)[:\s]*)([\dX]+)/i);
      if (accMatch) accountNumber = accMatch[1];
    }

    // Account holder
    if (text.includes("Name") || text.includes("Account Holder")) {
      const val = String(row[1] || row[2] || "").trim();
      if (val && val.length > 2) accountHolder = val;
    }

    // Branch
    if (text.includes("Branch")) {
      const val = String(row[1] || row[2] || "").trim();
      if (val) branch = val;
    }

    // Statement period - look for date range
    const periodMatch = text.match(
      /(\d{1,2}\/\d{1,2}\/\d{2,4})\s*(?:to|–|-)\s*(\d{1,2}\/\d{1,2}\/\d{2,4})/i
    );
    if (periodMatch) {
      periodStart = parseDate(periodMatch[1]);
      periodEnd = parseDate(periodMatch[2]);
    }

    // Also check cell content for period info
    for (let j = 0; j < row.length; j++) {
      const cell = String(row[j] || "");
      const pm = cell.match(
        /(\d{1,2}\/\d{1,2}\/\d{2,4})\s*(?:to|–|-)\s*(\d{1,2}\/\d{1,2}\/\d{2,4})/i
      );
      if (pm) {
        periodStart = parseDate(pm[1]);
        periodEnd = parseDate(pm[2]);
      }
    }
  }

  // Check footer for generated date
  for (let i = rows.length - 20; i < rows.length; i++) {
    if (i < 0) continue;
    const row = rows[i];
    if (!row) continue;
    const text = String(row[0] || "").trim();
    if (text.toLowerCase().includes("generated on")) {
      generatedAt = text;
    }
  }

  return { accountNumber, accountHolder, branch, periodStart, periodEnd, generatedAt };
}

function parseAmount(val: unknown): string {
  if (val === null || val === undefined) return "";
  if (typeof val === "number") return String(val);
  const str = String(val).trim();
  if (str === "" || str === "0" || str === "0.0" || str === "0.00") return "";
  // Remove commas if present
  return str.replace(/,/g, "");
}

export async function parseHDFCStatement(file: File): Promise<ParsedStatement> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: "array" });
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const rows: unknown[][] = XLSX.utils.sheet_to_json(sheet, {
    header: 1,
    raw: true,
    defval: "",
  });

  const metadata = extractMetadata(rows);

  // Find the header row (contains "Date" and "Narration")
  let headerIdx = HEADER_ROW;
  for (let i = 0; i < Math.min(rows.length, 30); i++) {
    const row = rows[i];
    if (!row) continue;
    const cells = row.map((c) => String(c || "").toLowerCase().trim());
    if (cells.some((c) => c === "date") && cells.some((c) => c.includes("narration"))) {
      headerIdx = i;
      break;
    }
  }

  // Data starts 2 rows after header (skip separator)
  const dataStart = headerIdx + 2;

  // If period wasn't found in metadata, derive from first/last transaction dates
  const transactions: RawTransaction[] = [];

  for (let i = dataStart; i < rows.length; i++) {
    const row = rows[i];
    if (!row) continue;
    if (isEmptyRow(row)) continue;
    if (isSeparatorRow(row)) continue;
    if (isFooterRow(row)) break;

    const dateStr = String(row[0] || "").trim();
    if (!dateStr) continue;
    // Validate it looks like a date
    if (!/^\d{1,2}\/\d{1,2}\/\d{2,4}$/.test(dateStr)) continue;

    const narration = String(row[1] || "").trim();
    if (!narration) continue;

    transactions.push({
      date: dateStr,
      narration,
      chequeRefNo: String(row[2] || "").trim(),
      valueDate: String(row[3] || "").trim(),
      withdrawalAmount: parseAmount(row[4]),
      depositAmount: parseAmount(row[5]),
      closingBalance: parseAmount(row[6]),
    });
  }

  // Update period from actual transaction dates if metadata didn't have them
  if (transactions.length > 0) {
    const firstDate = parseDate(transactions[0].date);
    const lastDate = parseDate(transactions[transactions.length - 1].date);
    if (metadata.periodStart.getTime() === new Date().getTime() || isNaN(metadata.periodStart.getTime())) {
      metadata.periodStart = firstDate;
    }
    if (metadata.periodEnd.getTime() === new Date().getTime() || isNaN(metadata.periodEnd.getTime())) {
      metadata.periodEnd = lastDate;
    }
  }

  return { metadata, transactions };
}

export { parseDate };
