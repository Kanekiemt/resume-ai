/**
 * Vercel Serverless entry for the ResumeAI backend.
 *
 * Vercel turns every file under api/ into a serverless function; this one
 * mounts the whole Express app, so /api/* is served by the same code as the
 * standalone server (server/index.ts). The app only listens on a port when
 * run directly (tsx server/index.ts) — on Vercel it is invoked as a handler
 * instead (server/index.ts checks process.env.VERCEL).
 *
 * Note the cold-start cost: importing the app pulls in pdfjs-dist and
 * tesseract.js (static imports in server/utils/pdf.ts). mupdf / pdf-parse
 * are dynamic imports and only load when OCR / the pdf-parse fallback runs.
 */
import app from '../server/index.js';

export default app;
