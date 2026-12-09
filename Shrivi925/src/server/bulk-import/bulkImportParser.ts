import { Unzip, UnzipInflate } from "fflate";
import { BulkImportColumnMapping } from "../types/api";
import { BulkImportSecurityError, MAX_XLSX_BYTES } from "./bulkImportSecurity";

const MAX_XLSX_UNCOMPRESSED_BYTES = 50 * 1024 * 1024; // 50 MB XML cap
const MAX_XLSX_ROWS = 1000;

export interface ParsedImageIndexEntry {
  imageNumber: number;
  filename: string;
  visualIdentification: string;
  catalogUse: string;
}

export interface ParsedCatalogueRow {
  rowNumber: number;
  rawRow: Record<string, string>;
  sku: string;
  name: string;
  categoryInput: string;
  description: string;
  priceRaw: string;
  price: number | null;
  priceError: string | null;
  seoTitle: string;
  seoDescription: string;
  verificationNotes: string;
  mainImageNumber: number | null;
  mainImageRefRaw: string;
  galleryImageNumbers: number[];
  imageFiles: string[];
}

export interface ParsedWorkbookResult {
  sheetName: string;
  detectedHeaders: string[];
  columnMapping: Required<BulkImportColumnMapping>;
  rows: ParsedCatalogueRow[];
  imageIndex: ParsedImageIndexEntry[];
}

function decodeXmlEntities(raw: string): string {
  return raw
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, num) => String.fromCodePoint(Number.parseInt(num, 10)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(Number.parseInt(hex, 16)));
}

function stripXmlTagsAndDecode(xmlFragment: string): string {
  return decodeXmlEntities(xmlFragment.replace(/<[^>]+>/g, ""));
}

function columnLettersToIndex(letters: string): number {
  let idx = 0;
  for (let i = 0; i < letters.length; i++) {
    idx = idx * 26 + (letters.charCodeAt(i) - 64);
  }
  return idx - 1;
}

function extractXmlEntriesFromXlsx(buffer: Buffer): Map<string, string> {
  if (!Buffer.isBuffer(buffer) || buffer.length < 22) {
    throw new BulkImportSecurityError("Uploaded .xlsx file is empty or corrupted.");
  }
  if (buffer.length > MAX_XLSX_BYTES) {
    throw new BulkImportSecurityError("Catalogue .xlsx file exceeds the 10 MB limit.");
  }
  if (buffer[0] !== 0x50 || buffer[1] !== 0x4b) {
    throw new BulkImportSecurityError("Uploaded file is not a valid .xlsx Excel workbook.");
  }

  const files = new Map<string, string>();
  let totalBytes = 0;

  const unzipper = new Unzip((file) => {
    const cleanName = file.name.replace(/\\/g, "/");
    if (cleanName.includes("..")) {
      throw new BulkImportSecurityError("Invalid path inside .xlsx workbook.");
    }
    if (cleanName.toLowerCase().includes("vbaproject.bin")) {
      throw new BulkImportSecurityError("Macro-enabled Excel workbooks are not permitted.");
    }

    const needed =
      cleanName === "xl/workbook.xml" ||
      cleanName === "xl/_rels/workbook.xml.rels" ||
      cleanName === "xl/sharedStrings.xml" ||
      /^xl\/worksheets\/sheet\d+\.xml$/i.test(cleanName);

    if (!needed) return;

    const chunks: Buffer[] = [];
    let fileBytes = 0;
    file.ondata = (err, data, final) => {
      if (err) {
        throw new BulkImportSecurityError(`Failed to read .xlsx entry '${cleanName}'.`);
      }
      fileBytes += data.byteLength;
      totalBytes += data.byteLength;
      if (totalBytes > MAX_XLSX_UNCOMPRESSED_BYTES) {
        throw new BulkImportSecurityError("Excel workbook exceeds maximum uncompressed XML limit.");
      }
      if (data.byteLength > 0) chunks.push(Buffer.from(data));
      if (final) {
        files.set(cleanName, Buffer.concat(chunks, fileBytes).toString("utf8"));
      }
    };
    file.start();
  });

  unzipper.register(UnzipInflate);
  unzipper.push(new Uint8Array(buffer), true);
  return files;
}

function parseSharedStrings(xml: string | undefined): string[] {
  if (!xml) return [];
  const strings: string[] = [];
  const siMatches = xml.match(/<si\b[^>]*>[\s\S]*?<\/si>/g) ?? [];
  for (const si of siMatches) {
    const tMatches = si.match(/<t\b[^>]*>[\s\S]*?<\/t>/g) ?? [];
    if (tMatches.length > 0) {
      strings.push(tMatches.map((t) => stripXmlTagsAndDecode(t)).join(""));
    } else {
      strings.push(stripXmlTagsAndDecode(si));
    }
  }
  return strings;
}

function parseAttr(tagAttrs: string, attrName: string): string | null {
  const re = new RegExp(`\\b${attrName}="([^"]*)"`);
  const m = tagAttrs.match(re);
  return m ? decodeXmlEntities(m[1]) : null;
}

function parseWorksheetRows(sheetXml: string, sharedStrings: string[]): string[][] {
  const rows: string[][] = [];
  const rowMatches = sheetXml.match(/<row\b[^>]*>[\s\S]*?<\/row>/g) ?? [];

  for (const rowXml of rowMatches) {
    if (rows.length >= MAX_XLSX_ROWS + 5) {
      throw new BulkImportSecurityError(
        `Workbook exceeds maximum supported row count (${MAX_XLSX_ROWS}).`
      );
    }

    const rowValues: string[] = [];
    const cellRegex = /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g;
    let match: RegExpExecArray | null;
    while ((match = cellRegex.exec(rowXml)) !== null) {
      const attrs = match[1] || "";
      const body = match[2] || "";
      const ref = parseAttr(attrs, "r") || "";
      const colMatch = ref.match(/^([A-Z]+)\d+$/i);
      const colIdx = colMatch ? columnLettersToIndex(colMatch[1].toUpperCase()) : rowValues.length;
      const cellType = parseAttr(attrs, "t") || "";

      let value = "";
      if (cellType === "s") {
        const vMatch = body.match(/<v\b[^>]*>([\s\S]*?)<\/v>/);
        const sIdx = vMatch ? Number.parseInt(vMatch[1].trim(), 10) : -1;
        value = Number.isInteger(sIdx) && sIdx >= 0 && sIdx < sharedStrings.length ? sharedStrings[sIdx] : "";
      } else if (cellType === "inlineStr") {
        const tMatches = body.match(/<t\b[^>]*>[\s\S]*?<\/t>/g) ?? [];
        value = tMatches.map((t) => stripXmlTagsAndDecode(t)).join("");
      } else {
        const vMatch = body.match(/<v\b[^>]*>([\s\S]*?)<\/v>/);
        value = vMatch ? decodeXmlEntities(vMatch[1]) : stripXmlTagsAndDecode(body);
      }

      while (rowValues.length <= colIdx) {
        rowValues.push("");
      }
      rowValues[colIdx] = value.trim();
    }

    if (rowValues.some((cell) => cell.length > 0)) {
      rows.push(rowValues);
    }
  }

  return rows;
}

function getOrderedSheetPaths(files: Map<string, string>): Array<{ name: string; path: string }> {
  const workbookXml = files.get("xl/workbook.xml") || "";
  const relsXml = files.get("xl/_rels/workbook.xml.rels") || "";

  const relTargetById = new Map<string, string>();
  const relMatches = relsXml.match(/<Relationship\b[^>]*\/?>/g) ?? [];
  for (const rel of relMatches) {
    const id = parseAttr(rel, "Id");
    const target = parseAttr(rel, "Target");
    if (id && target) {
      const normalized = target.startsWith("/") ? target.slice(1) : target.startsWith("xl/") ? target : `xl/${target}`;
      relTargetById.set(id, normalized);
    }
  }

  const sheets: Array<{ name: string; path: string }> = [];
  const sheetMatches = workbookXml.match(/<sheet\b[^>]*\/?>/g) ?? [];
  for (const sheetTag of sheetMatches) {
    const name = parseAttr(sheetTag, "name") || `Sheet${sheets.length + 1}`;
    const rId = parseAttr(sheetTag, "r:id");
    const sheetPath = rId ? relTargetById.get(rId) : undefined;
    if (sheetPath && files.has(sheetPath)) {
      sheets.push({ name, path: sheetPath });
    }
  }

  if (sheets.length === 0) {
    for (const key of Array.from(files.keys()).sort()) {
      if (/^xl\/worksheets\/sheet\d+\.xml$/i.test(key)) {
        sheets.push({ name: key, path: key });
      }
    }
  }

  return sheets;
}

function normalizeHeader(h: string): string {
  return h.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

export function resolveColumnMapping(
  headers: string[],
  override?: BulkImportColumnMapping
): Required<BulkImportColumnMapping> {
  const findMatch = (candidates: string[], overrideVal?: string): string => {
    if (overrideVal && headers.includes(overrideVal)) {
      return overrideVal;
    }
    const headerSet = new Map(headers.map((h) => [normalizeHeader(h), h]));
    for (const candidate of candidates) {
      const exact = headerSet.get(candidate);
      if (exact) return exact;
    }
    for (const h of headers) {
      const nh = normalizeHeader(h);
      if (candidates.some((c) => nh.includes(c))) {
        return h;
      }
    }
    return "";
  };

  return {
    sku: findMatch(["sku", "product sku", "item code"], override?.sku),
    name: findMatch(["premium product name", "product name", "title", "name"], override?.name),
    category: findMatch(["category", "category name", "category slug"], override?.category),
    description: findMatch(
      ["product description visual only", "product description", "description"],
      override?.description
    ),
    price: findMatch(
      ["suggested retail price", "selling price", "price", "retail price"],
      override?.price
    ),
    seoTitle: findMatch(["seo title", "meta title"], override?.seoTitle),
    seoDescription: findMatch(["seo description", "meta description"], override?.seoDescription),
    mainImageNumber: findMatch(["main image", "main image number", "main image no"], override?.mainImageNumber),
    galleryImageNumbers: findMatch(
      ["gallery image s", "gallery image numbers", "gallery images"],
      override?.galleryImageNumbers
    ),
    imageFiles: findMatch(["image file s", "image files", "image filenames", "images"], override?.imageFiles),
    verificationNotes: findMatch(
      ["verification listing notes", "verification notes", "listing notes", "notes"],
      override?.verificationNotes
    ),
  };
}

export function parseSellingPriceInr(raw: string): { price: number | null; error: string | null } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { price: null, error: "Selling price is required." };
  }
  if (/[–—-]/.test(trimmed.replace(/^-/, "")) || /\//.test(trimmed)) {
    return { price: null, error: `Selling price '${trimmed}' must be a single numeric amount, not a range.` };
  }

  const cleaned = trimmed.replace(/[₹,\s]|INR/gi, "");
  if (!/^\d+(?:\.\d{1,2})?$/.test(cleaned)) {
    return { price: null, error: `Selling price '${trimmed}' is not a valid positive number.` };
  }

  const parsed = Number(cleaned);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return { price: null, error: "Selling price must be greater than 0." };
  }

  return { price: Math.round(parsed), error: null };
}

function parseIntegerList(raw: string): number[] {
  if (!raw.trim()) return [];
  return raw
    .split(/[,;\s]+/)
    .map((part) => Number.parseInt(part.trim(), 10))
    .filter((num) => Number.isInteger(num) && num > 0);
}

function parseFilenameList(raw: string): string[] {
  if (!raw.trim()) return [];
  return raw
    .split(/[,;\n]+/)
    .map((part) => part.trim())
    .filter(Boolean);
}

export function mapRawRowsWithColumnMapping(
  rawRows: Array<{ rowNumber: number; rawRow: Record<string, string> }>,
  headers: string[],
  columnMappingOverride?: BulkImportColumnMapping
): { columnMapping: Required<BulkImportColumnMapping>; rows: ParsedCatalogueRow[] } {
  const columnMapping = resolveColumnMapping(headers, columnMappingOverride);
  const rows: ParsedCatalogueRow[] = rawRows.map(({ rowNumber, rawRow }) => {
    const get = (col: string) => (col ? (rawRow[col] ?? "").trim() : "");
    const priceRaw = get(columnMapping.price);
    const { price, error: priceError } = parseSellingPriceInr(priceRaw);
    const mainImgStr = get(columnMapping.mainImageNumber);
    const parsedMainNum = mainImgStr ? Number.parseInt(mainImgStr, 10) : NaN;

    return {
      rowNumber,
      rawRow,
      sku: get(columnMapping.sku).toUpperCase(),
      name: get(columnMapping.name),
      categoryInput: get(columnMapping.category),
      description: get(columnMapping.description),
      priceRaw,
      price,
      priceError,
      seoTitle: get(columnMapping.seoTitle),
      seoDescription: get(columnMapping.seoDescription),
      verificationNotes: get(columnMapping.verificationNotes),
      mainImageNumber: Number.isInteger(parsedMainNum) && parsedMainNum > 0 ? parsedMainNum : null,
      mainImageRefRaw: get(columnMapping.mainImageNumber),
      galleryImageNumbers: parseIntegerList(get(columnMapping.galleryImageNumbers)),
      imageFiles: parseFilenameList(get(columnMapping.imageFiles)),
    };
  });

  return { columnMapping, rows };
}

/**
 * Parses an uploaded SHRIVI .xlsx catalogue workbook into structured rows and optional Image Index metadata.
 */
export function parseExcelCatalogueBuffer(
  buffer: Buffer,
  columnMappingOverride?: BulkImportColumnMapping
): ParsedWorkbookResult {
  const files = extractXmlEntriesFromXlsx(buffer);
  const sharedStrings = parseSharedStrings(files.get("xl/sharedStrings.xml"));
  const orderedSheets = getOrderedSheetPaths(files);

  if (orderedSheets.length === 0) {
    throw new BulkImportSecurityError("Excel workbook does not contain any readable worksheets.");
  }

  const catalogueSheet =
    orderedSheets.find((s) => /product\s*catalog/i.test(s.name)) || orderedSheets[0];
  const catalogueXml = files.get(catalogueSheet.path);
  if (!catalogueXml) {
    throw new BulkImportSecurityError("Unable to read Product Catalogue sheet.");
  }

  const grid = parseWorksheetRows(catalogueXml, sharedStrings);
  if (grid.length < 2) {
    throw new BulkImportSecurityError(
      "Product Catalogue sheet must contain a header row and at least one product row."
    );
  }

  const headers = grid[0].map((h) => h.trim()).filter(Boolean);
  if (headers.length === 0) {
    throw new BulkImportSecurityError("Header row in Excel workbook is empty.");
  }

  const columnMapping = resolveColumnMapping(headers, columnMappingOverride);
  if (!columnMappingOverride) {
    const missingRequiredHeaders: string[] = [];
    if (!columnMapping.sku) missingRequiredHeaders.push("SKU");
    if (!columnMapping.name) missingRequiredHeaders.push("Product Name");
    if (!columnMapping.category) missingRequiredHeaders.push("Category");
    if (!columnMapping.price) missingRequiredHeaders.push("Selling Price");
    if (missingRequiredHeaders.length > 0) {
      throw new BulkImportSecurityError(
        `Missing required Excel column(s): ${missingRequiredHeaders.join(", ")}. Upload a valid template or map columns manually.`
      );
    }
  }

  const rawRows: Array<{ rowNumber: number; rawRow: Record<string, string> }> = [];
  for (let i = 1; i < grid.length; i++) {
    const cells = grid[i];
    if (!cells.some((c) => c.trim().length > 0)) continue;
    const rawRow: Record<string, string> = {};
    for (let col = 0; col < grid[0].length; col++) {
      const headerKey = grid[0][col]?.trim();
      if (headerKey) {
        rawRow[headerKey] = (cells[col] ?? "").trim();
      }
    }
    rawRows.push({ rowNumber: i + 1, rawRow });
  }

  if (rawRows.length === 0) {
    throw new BulkImportSecurityError("Excel workbook contains no product rows.");
  }

  const mapped = mapRawRowsWithColumnMapping(rawRows, headers, columnMappingOverride);

  // Optional Image Index sheet parsing
  const imageIndex: ParsedImageIndexEntry[] = [];
  const indexSheet = orderedSheets.find((s) => /image\s*index/i.test(s.name));
  if (indexSheet) {
    const indexXml = files.get(indexSheet.path);
    if (indexXml) {
      const idxGrid = parseWorksheetRows(indexXml, sharedStrings);
      if (idxGrid.length >= 2) {
        const idxHeaders = idxGrid[0].map((h) => normalizeHeader(h));
        const numCol = idxHeaders.findIndex((h) => h.includes("image"));
        const fileCol = idxHeaders.findIndex((h) => h.includes("file name") || h.includes("filename"));
        const visualCol = idxHeaders.findIndex((h) => h.includes("visual"));
        const useCol = idxHeaders.findIndex((h) => h.includes("catalog use") || h === "use");

        for (let r = 1; r < idxGrid.length; r++) {
          const line = idxGrid[r];
          const numRaw = numCol >= 0 ? line[numCol] ?? "" : line[0] ?? "";
          const fileRaw = fileCol >= 0 ? line[fileCol] ?? "" : line[1] ?? "";
          const imageNumber = Number.parseInt(numRaw, 10);
          if (Number.isInteger(imageNumber) && imageNumber > 0 && fileRaw.trim()) {
            imageIndex.push({
              imageNumber,
              filename: fileRaw.trim(),
              visualIdentification: visualCol >= 0 ? (line[visualCol] ?? "").trim() : "",
              catalogUse: useCol >= 0 ? (line[useCol] ?? "").trim() : "",
            });
          }
        }
      }
    }
  }

  return {
    sheetName: catalogueSheet.name,
    detectedHeaders: headers,
    columnMapping: mapped.columnMapping,
    rows: mapped.rows,
    imageIndex,
  };
}
