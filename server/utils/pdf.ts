/**
 * Shared PDF text-extraction helpers.
 *
 * Previously `scoreText`, `buildLinesWithSpacing`, `extractPdfText` and
 * `ocrPdf` were copied between parseResume.ts and debugPdf.ts, and both
 * files called `pdf-parse` with its v1 API (`pdfParse.default(buffer)`),
 * which does not exist in pdf-parse v2 — the fallback silently returned ''.
 * Everything lives here now, on the real v2 API.
 */
import { createRequire } from "module";
import { pathToFileURL } from "url";

// pdf.js and Tesseract are lazy-loaded inside the functions that need them,
// NOT at module top level. The legacy pdf.js build touches DOMMatrix at
// import time and crashes in runtimes where it is not defined (e.g. Vercel
// serverless Node), which would take down the whole API on cold start.
// Lazy import keeps /api/health and text-based generate working; if the
// pdf.js import itself fails in some runtime, extractPdfText throws and the
// caller falls back to pdf-parse / OCR (parseResume catches per-extractor).
async function loadPdfjs() {
  const pdfjsLib: any = await import("pdfjs-dist/legacy/build/pdf.mjs");
  // pdf.js needs a real worker script in Node. The old code set workerSrc to
  // '' which makes getDocument() throw "Setting up fake worker failed" —
  // pdf.js extraction silently returned '' on every PDF and only OCR /
  // pdf-parse ever produced text. Resolve the bundled worker via Node's
  // module resolution so it works regardless of install layout.
  const require = createRequire(import.meta.url);
  const lib = pdfjsLib.default ?? pdfjsLib;
  lib.GlobalWorkerOptions.workerSrc = pathToFileURL(
    require.resolve("pdfjs-dist/legacy/build/pdf.worker.mjs"),
  ).href;
  return lib;
}

/** Heuristic quality score for extracted text; higher = more plausible resume text. */
export function scoreText(text: string): number {
  let score = 0;
  // Base: Chinese character count
  score += (text.match(/[一-鿿]/g) || []).length;
  // Bonus for well-known resume section headers (indicates correct ordering)
  if (/教育背景/.test(text)) score += 500;
  if (/实习|工作.*经历/.test(text)) score += 400;
  if (/项目.*经验/.test(text)) score += 400;
  if (/专业.*技能/.test(text)) score += 300;
  if (/自我.*评价/.test(text)) score += 200;
  if (/(?:大学|学院|学校)/.test(text)) score += 500;
  // Penalty for garbled text markers
  if (/�/.test(text)) score -= 1000;
  // Penalty for OCR junk patterns
  const junk = (
    text.match(
      // eslint-disable-next-line no-control-regex -- \x00-\x7F range is intentional
      /[^\x00-\x7F一-鿿㐀-䶿\s\n\d\w@.\-+|，。！？；：、"'【】「」（）《》…—/]/g,
    ) || []
  ).length;
  score -= junk * 5;
  return score;
}

/** Rebuild lines from pdf.js text items, inserting a space where the X gap is wide. */
export function buildLinesWithSpacing(
  items: any[],
  lineTolerance: number,
): string[] {
  if (items.length === 0) return [];

  const lines: string[] = [];
  let currentLine = "";
  let lastX = -Infinity;
  let lastY = -Infinity;

  for (const item of items) {
    const x = item.transform?.[4] ?? 0;
    const y = item.transform?.[5] ?? 0;

    if (lastY === -Infinity || Math.abs(y - lastY) < lineTolerance) {
      // Same line — insert space if X gap is wide
      if (lastX !== -Infinity && x - lastX > 15) {
        currentLine += " ";
      }
      currentLine += item.str;
    } else {
      // New line
      if (currentLine.trim()) lines.push(currentLine.trim());
      currentLine = item.str;
    }
    lastX = x + (item.width ?? 0);
    lastY = y;
  }
  if (currentLine.trim()) lines.push(currentLine.trim());
  return lines;
}

/** Extract embedded text with pdf.js, sorting items top-to-bottom, left-to-right. */
export async function extractPdfText(buffer: Buffer): Promise<string> {
  const pdfjsLib = await loadPdfjs();
  const data = new Uint8Array(buffer);
  const doc = await pdfjsLib.getDocument({ data, useWorkerFetch: false })
    .promise;
  const pages: string[] = [];

  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    const items = [...content.items] as any[];
    const LINE_TOLERANCE = 4; // tighter grouping to avoid cross-line merge

    // Sort Y descending (top→bottom in PDF coordinate system)
    items.sort((a, b) => {
      const aY = a.transform?.[5] ?? 0;
      const bY = b.transform?.[5] ?? 0;
      if (Math.abs(aY - bY) < LINE_TOLERANCE) {
        const aX = a.transform?.[4] ?? 0;
        const bX = b.transform?.[4] ?? 0;
        return aX - bX;
      }
      return bY - aY; // top to bottom
    });

    const lines = buildLinesWithSpacing(items, LINE_TOLERANCE);
    const text = lines.join("\n");
    if (text) pages.push(text);
  }

  return pages.join("\n\n");
}

/** OCR path: render each page with mupdf, then Tesseract (chi_sim+eng). */
export async function ocrPdf(buffer: Buffer): Promise<string> {
  console.log("[ocr] Starting OCR pipeline...");
  try {
    const mupdf = await import("mupdf");
    const doc = mupdf.PDFDocument.openDocument(buffer, "application/pdf");
    const pageCount = doc.countPages();
    console.log("[ocr] PDF has", pageCount, "pages");

    const texts: string[] = [];
    for (let i = 0; i < pageCount; i++) {
      const page = doc.loadPage(i);
      const pixmap = page.toPixmap(
        mupdf.Matrix.scale(3, 3),
        mupdf.ColorSpace.DeviceRGB,
      );
      const pngBuffer = Buffer.from(pixmap.asPNG());

      console.log(
        "[ocr] Page",
        i + 1,
        "- image",
        pixmap.getWidth(),
        "x",
        pixmap.getHeight(),
      );

      const Tesseract = (await import("tesseract.js")).default;
      const {
        data: { text },
      } = await Tesseract.recognize(pngBuffer, "chi_sim+eng", {
        logger: (m) => {
          if (m.status === "recognizing text")
            console.log("[ocr] progress:", Math.round(m.progress * 100), "%");
        },
      });

      if (text.trim()) {
        texts.push(text.trim());
        console.log("[ocr] Page", i + 1, "extracted", text.length, "chars");
      }
    }

    const result = texts.join("\n\n");
    console.log("[ocr] Total extracted:", result.length, "chars");
    return result;
  } catch (err: any) {
    console.error("[ocr] OCR pipeline failed:", err?.message);
    throw err;
  }
}

/**
 * pdf-parse fallback, on the v2 API (`new PDFParse({ data})`).
 * NOTE: the old code called `pdfParse.default(buffer)` — pdf-parse v2 has no
 * default export, so the fallback always threw and was silently swallowed.
 */
export async function extractWithPdfParse(buffer: Buffer): Promise<string> {
  try {
    const { PDFParse } = await import("pdf-parse");
    const parser = new PDFParse({ data: buffer });
    const result = await parser.getText();
    return result.text || "";
  } catch (err: any) {
    console.error("[pdf] pdf-parse extraction failed:", err?.message);
    throw err;
  }
}

/** Remove stray spaces that PDF extraction inserts between CJK characters. */
export function cleanExtractedText(t: string): string {
  t = t.replace(/([一-鿿])\s+([一-鿿])/g, "$1$2");
  t = t.replace(/\s*([，。！？；：、"'「」（）《》…—])\s*/g, "$1");
  return t;
}
