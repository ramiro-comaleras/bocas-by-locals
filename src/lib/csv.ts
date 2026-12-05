/**
 * CSV compatible con Excel y Google Sheets: separador coma, comillas dobles escapadas,
 * BOM UTF-8 para acentos y protección contra fórmulas (=, +, -, @ al inicio).
 */
export type CsvColumn<T> = { header: string; value: (row: T) => string | number | null | undefined };

export function escapeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "";
  let text = String(value);
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  if (/[",\n\r]/.test(text)) text = `"${text.replace(/"/g, '""')}"`;
  return text;
}

export function toCsv<T>(rows: T[], columns: CsvColumn<T>[]): string {
  const lines = [columns.map((c) => escapeCsvCell(c.header)).join(",")];
  for (const row of rows) lines.push(columns.map((c) => escapeCsvCell(c.value(row))).join(","));
  return `﻿${lines.join("\r\n")}\r\n`;
}

export function centsToDecimal(cents: number): string {
  return (cents / 100).toFixed(2);
}

export function csvResponse(csv: string, filename: string): Response {
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename.replace(/[^\w.-]/g, "_")}"`,
      "Cache-Control": "no-store",
    },
  });
}
