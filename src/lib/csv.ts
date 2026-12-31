import type { CsvCatalogRow, CsvDryRunResult, CsvRowError, Product } from "./types";
import { csvCommitRowSchema } from "./validation";

export const CSV_TEMPLATE_HEADERS = [
  "sku",
  "product_slug",
  "title",
  "category_slug",
  "finish",
  "label",
  "price_zar",
  "stock_qty",
  "description",
  "image_urls",
  "is_active",
  "is_featured",
] as const;

export function buildCsvTemplate(): string {
  const header = CSV_TEMPLATE_HEADERS.join(",");
  const sample1 =
    'MJ-BR-001-16,kimberley-tennis-bracelet,"Kimberley Tennis Bracelet",bracelets,"18k Gold Vermeil","16 cm — Small",2450.00,6,"Articulated four-prong links with concealed double-safety clasp.",/images/bracelet-tennis.jpg,true,true';
  const sample2 =
    'MJ-NK-004-45,diamond-city-choker,"Diamond City Choker",necklaces,"Sterling Silver","45 cm Chain",1990.00,5,"Modern articulated collar crafted in Kimberley.",/images/necklace-pendant.jpg,true,false';
  return `\uFEFF${header}\n${sample1}\n${sample2}\n`;
}

/**
 * Strips UTF-8 BOM if present and parses RFC 4180 CSV into string matrices.
 */
export function parseCsvMatrix(rawText: string): string[][] {
  const text = rawText.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(cell.trim());
      cell = "";
    } else if (ch === "\r" && next === "\n") {
      row.push(cell.trim());
      if (row.some((v) => v.length > 0)) rows.push(row);
      row = [];
      cell = "";
      i++;
    } else if (ch === "\n" || ch === "\r") {
      row.push(cell.trim());
      if (row.some((v) => v.length > 0)) rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }

  row.push(cell.trim());
  if (row.some((v) => v.length > 0)) rows.push(row);
  return rows;
}

function parseBool(value: string | undefined, fallback: boolean): boolean {
  if (!value) return fallback;
  const v = value.trim().toLowerCase();
  if (["true", "1", "yes", "y"].includes(v)) return true;
  if (["false", "0", "no", "n"].includes(v)) return false;
  return fallback;
}

export function dryRunValidateCatalogCsv(
  rawCsv: string,
  existingProducts: Product[]
): CsvDryRunResult {
  const matrix = parseCsvMatrix(rawCsv);
  if (matrix.length < 2) {
    return {
      totalRows: 0,
      validRows: [],
      errorRows: [{ rowNumber: 1, sku: "", message: "CSV must include a header row and at least one data row." }],
      inserts: 0,
      updates: 0,
    };
  }

  const headers = matrix[0].map((h) => h.toLowerCase().trim());
  const indexOf = (name: string) => headers.indexOf(name);

  const requiredCols = ["sku", "product_slug", "title", "category_slug", "finish", "label", "price_zar", "stock_qty"];
  const missingCols = requiredCols.filter((c) => indexOf(c) === -1);
  if (missingCols.length > 0) {
    return {
      totalRows: matrix.length - 1,
      validRows: [],
      errorRows: [
        {
          rowNumber: 1,
          sku: "",
          message: `Missing required columns: ${missingCols.join(", ")}`,
        },
      ],
      inserts: 0,
      updates: 0,
    };
  }

  // Index existing variants by SKU for upsert diff
  const existingBySku = new Map<
    string,
    {
      title: string;
      label: string;
      priceCentsZar: number;
      stockQty: number;
      finish: string;
    }
  >();
  for (const prod of existingProducts) {
    for (const v of prod.variants) {
      existingBySku.set(v.sku.toUpperCase(), {
        title: prod.title,
        label: v.label,
        priceCentsZar: v.price_cents_zar,
        stockQty: v.stock_qty,
        finish: prod.finish,
      });
    }
  }

  const validRows: CsvCatalogRow[] = [];
  const errorRows: CsvRowError[] = [];
  const seenSkus = new Set<string>();
  let inserts = 0;
  let updates = 0;

  for (let i = 1; i < matrix.length; i++) {
    const row = matrix[i];
    const rowNumber = i + 1;
    const get = (name: string) => {
      const idx = indexOf(name);
      return idx >= 0 ? row[idx] ?? "" : "";
    };

    const sku = get("sku").toUpperCase();
    if (!sku) {
      errorRows.push({ rowNumber, sku: "", message: "SKU is required." });
      continue;
    }
    if (seenSkus.has(sku)) {
      errorRows.push({ rowNumber, sku, message: "Duplicate SKU in CSV file." });
      continue;
    }
    seenSkus.add(sku);

    const priceNum = Number(get("price_zar").replace(/[^0-9.]/g, ""));
    const stockNum = Number(get("stock_qty"));
    const priceCentsZar = Number.isFinite(priceNum) ? Math.round(priceNum * 100) : -1;
    const stockQty = Number.isInteger(stockNum) ? stockNum : -1;

    const imageUrlsRaw = get("image_urls");
    const imageUrls = imageUrlsRaw
      ? imageUrlsRaw
          .split("|")
          .map((u) => u.trim())
          .filter(Boolean)
      : ["/images/placeholder-jewelry.svg"];

    const parsed = csvCommitRowSchema.safeParse({
      sku,
      productSlug: get("product_slug").toLowerCase(),
      title: get("title"),
      categorySlug: get("category_slug").toLowerCase(),
      finish: get("finish"),
      label: get("label"),
      priceCentsZar,
      stockQty,
      description: get("description"),
      imageUrls,
      isActive: parseBool(get("is_active"), true),
      isFeatured: parseBool(get("is_featured"), false),
    });

    if (!parsed.success) {
      errorRows.push({
        rowNumber,
        sku,
        message: parsed.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("; "),
      });
      continue;
    }

    const existing = existingBySku.get(sku);
    const diffSummary: string[] = [];
    let action: "insert" | "update" = "insert";

    if (existing) {
      action = "update";
      updates++;
      if (existing.priceCentsZar !== parsed.data.priceCentsZar) {
        diffSummary.push(`Price R${(existing.priceCentsZar / 100).toFixed(2)} → R${(parsed.data.priceCentsZar / 100).toFixed(2)}`);
      }
      if (existing.stockQty !== parsed.data.stockQty) {
        diffSummary.push(`Stock ${existing.stockQty} → ${parsed.data.stockQty}`);
      }
      if (existing.label !== parsed.data.label) {
        diffSummary.push(`Label updated`);
      }
      if (existing.finish !== parsed.data.finish) {
        diffSummary.push(`Finish "${existing.finish}" → "${parsed.data.finish}"`);
      }
      if (diffSummary.length === 0) {
        diffSummary.push("No field changes detected");
      }
    } else {
      inserts++;
      diffSummary.push("New SKU to create");
    }

    validRows.push({
      rowNumber,
      ...parsed.data,
      action,
      diffSummary,
    });
  }

  return {
    totalRows: matrix.length - 1,
    validRows,
    errorRows,
    inserts,
    updates,
  };
}
