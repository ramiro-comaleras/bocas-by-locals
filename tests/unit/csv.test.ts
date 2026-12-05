import { describe, expect, it } from "vitest";
import { centsToDecimal, escapeCsvCell, toCsv } from "@/lib/csv";

describe("csv", () => {
  it("escapa comas, comillas y saltos de línea", () => {
    expect(escapeCsvCell("hola")).toBe("hola");
    expect(escapeCsvCell("a,b")).toBe('"a,b"');
    expect(escapeCsvCell('dijo "sí"')).toBe('"dijo ""sí"""');
    expect(escapeCsvCell("línea 1\nlínea 2")).toBe('"línea 1\nlínea 2"');
    expect(escapeCsvCell(null)).toBe("");
    expect(escapeCsvCell(undefined)).toBe("");
    expect(escapeCsvCell(42)).toBe("42");
  });

  it("neutraliza fórmulas en textos (inyección en Excel)", () => {
    expect(escapeCsvCell("=HYPERLINK(\"x\")")).toBe("\"'=HYPERLINK(\"\"x\"\")\"");
    expect(escapeCsvCell("+5076000")).toBe("'+5076000");
    expect(escapeCsvCell("@user")).toBe("'@user");
    // Los números negativos no son texto: se dejan como están
    expect(escapeCsvCell(-5)).toBe("-5");
  });

  it("arma el archivo con BOM, encabezados y CRLF", () => {
    const csv = toCsv([{ a: "x", b: 1 }], [
      { header: "Columna A", value: (r) => r.a },
      { header: "Columna B", value: (r) => r.b },
    ]);
    expect(csv.startsWith("﻿")).toBe(true);
    expect(csv.slice(1)).toBe("Columna A,Columna B\r\nx,1\r\n");
  });

  it("convierte centavos a decimal", () => {
    expect(centsToDecimal(0)).toBe("0.00");
    expect(centsToDecimal(1640)).toBe("16.40");
    expect(centsToDecimal(5)).toBe("0.05");
  });
});
