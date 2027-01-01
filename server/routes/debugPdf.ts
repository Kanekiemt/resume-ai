import { Request, Response } from 'express';
import mammoth from 'mammoth';
import {
  scoreText,
  extractPdfText,
  ocrPdf,
  extractWithPdfParse,
  cleanExtractedText,
} from '../utils/pdf.js';

/**
 * Debug endpoint: run all three PDF extraction methods on an uploaded file
 * and report each one's text + quality score, so a bad parse can be traced
 * to a specific extractor. The extraction itself lives in utils/pdf.ts,
 * shared with the production /api/parse-resume path.
 */
export async function debugPdf(req: Request, res: Response) {
  try {
    const file = req.file;
    if (!file) {
      res.status(400).json({ success: false, error: '请上传简历文件' });
      return;
    }

    const { buffer, mimetype } = file;
    if (mimetype !== 'application/pdf' && !file.originalname.toLowerCase().endsWith('.pdf')) {
      // for non-PDF files, return simple text result
      let text = '';
      try {
        text = buffer.toString('utf-8');
      } catch { /* best-effort: fall through to the next repair */ }
      if (!text) {
        const r = await mammoth.extractRawText({ buffer });
        text = r.value;
      }
      res.json({
        success: true,
        type: 'text',
        pdfjs: text,
        ocr: '',
        pdfparse: '',
        scores: { pdfjs: scoreText(text), ocr: 0, pdfparse: 0 },
      });
      return;
    }

    const [pdfjsRaw, ocrRaw, pdfparseRaw] = await Promise.all([
      extractPdfText(buffer).catch((e: any) => `ERROR: ${e.message}`),
      ocrPdf(buffer).catch((e: any) => `ERROR: ${e.message}`),
      extractWithPdfParse(buffer).catch((e: any) => `ERROR: ${e.message}`),
    ]);

    const pdfjsText = cleanExtractedText(pdfjsRaw);
    const ocrText = cleanExtractedText(ocrRaw);
    const pdfparseText = cleanExtractedText(pdfparseRaw);

    res.json({
      success: true,
      type: 'pdf',
      pdfjs: pdfjsText.slice(0, 5000),
      ocr: ocrText.slice(0, 5000),
      pdfparse: pdfparseText.slice(0, 5000),
      scores: {
        pdfjs: scoreText(pdfjsText),
        ocr: scoreText(ocrText),
        pdfparse: scoreText(pdfparseText),
      },
      selected: (() => {
        const best = [
          { name: 'pdfjs', score: scoreText(pdfjsText) },
          { name: 'ocr', score: scoreText(ocrText) },
          { name: 'pdfparse', score: scoreText(pdfparseText) },
        ].sort((a, b) => b.score - a.score)[0];
        return best;
      })(),
    });
  } catch (err: any) {
    console.error('[debugPdf] Error:', err?.message);
    res.status(500).json({ success: false, error: err?.message });
  }
}
