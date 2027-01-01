import { Request, Response } from 'express';
import mammoth from 'mammoth';
import { setLastParsedText } from '../state.js';

import {
  scoreText,
  extractPdfText,
  ocrPdf,
  extractWithPdfParse,
  cleanExtractedText,
} from '../utils/pdf.js';

export async function parseResume(req: Request, res: Response) {
  try {
    const file = req.file;
    if (!file) {
      res.status(400).json({ success: false, error: '请上传简历文件' });
      return;
    }

    const { originalname, mimetype, buffer } = file;
    // Fix Latin-1 garbled UTF-8 filenames
    let fileName = originalname;
    try {
      if (!/[一-鿿]/.test(fileName)) {
        const candidate = Buffer.from(fileName, 'latin1').toString('utf8');
        if (/[一-鿿]/.test(candidate)) fileName = candidate;
      }
    } catch { /* best-effort: fall through to the next repair */ }
    const ext = fileName.toLowerCase().split('.').pop();
    let text = '';

    if (ext === 'txt' || mimetype === 'text/plain') {
      text = buffer.toString('utf-8');
    } else if (ext === 'docx' || mimetype.includes('ooxml') || mimetype.includes('word')) {
      const result = await mammoth.extractRawText({ buffer });
      text = result.value;
    } else if (ext === 'pdf' || mimetype === 'application/pdf') {
      // Fast path first: embedded-text extractors (pdf.js + pdf-parse).
      // OCR runs ONLY if both fail — it renders every page at 3x, downloads
      // language data on first use, and a failed OCR worker can crash the
      // whole process, so it must never run on every upload.
      const [pdfjsText, pdfParseText] = await Promise.all([
        extractPdfText(buffer).catch(() => ''),
        extractWithPdfParse(buffer).catch(() => ''),
      ]);

      const candidates = [
        { label: 'pdfjs', text: cleanExtractedText(pdfjsText), sourceBonus: 1000 },
        { label: 'pdf-parse', text: cleanExtractedText(pdfParseText), sourceBonus: 800 },
      ];

      // Score-based selection: prefer direct text extraction (pdfjs/pdf-parse) over OCR
      // because direct extraction preserves original characters; OCR can misread names
      let best = candidates[0];
      let bestScore = -Infinity;
      for (const c of candidates) {
        // Empty extraction must never "win" on its source bonus alone.
        const s = c.text.trim() ? scoreText(c.text) + c.sourceBonus : -Infinity;
        console.log(
          '[parse] %s: score=%d (base=%d + bonus=%d), cjk=%d',
          c.label,
          s,
          scoreText(c.text),
          c.sourceBonus,
          (c.text.match(/[一-龥]/g) || []).length,
        );
        if (s > bestScore) {
          bestScore = s;
          best = c;
        }
      }

      if (best && bestScore > 300) {
        text = best.text;
        console.log('[parse] Selected %s (score=%d)', best.label, bestScore);
      } else {
        // Last resort: OCR (scanned PDF / no embedded text).
        console.log('[parse] Embedded text unusable (best score=%d), trying OCR...', bestScore);
        const ocrText = await ocrPdf(buffer).catch(() => '');
        const ocrClean = cleanExtractedText(ocrText);
        const ocrScore = ocrClean.trim() ? scoreText(ocrClean) : -Infinity;
        console.log('[parse] OCR: score=%d, cjk=%d', ocrScore, (ocrClean.match(/[一-龥]/g) || []).length);
        if (ocrScore > bestScore) {
          best = { label: 'OCR', text: ocrClean, sourceBonus: 0 };
          bestScore = ocrScore;
        }
        if (best && bestScore > 300) {
          text = best.text;
          console.log('[parse] Selected %s (score=%d)', best.label, bestScore);
        } else {
          res.status(400).json({
            success: false,
            error: '无法解析此 PDF。请尝试：\n1. 用 Word 打开 PDF 后另存为 .docx 上传\n2. 切换到「粘贴简历内容」直接粘贴文本',
          });
          return;
        }
      }
    } else {
      try {
        text = buffer.toString('utf-8');
      } catch {
        try {
          const result = await mammoth.extractRawText({ buffer });
          text = result.value;
        } catch {
          text = await extractPdfText(buffer);
        }
      }
    }

    text = text.trim().replace(/\n{3,}/g, '\n\n');
    text = text.replace(/([一-鿿])\s+([一-鿿])/g, '$1$2');
    text = text.replace(/\s*([，。！？；：、"'【】「」（）《》…—])\s*/g, '$1');
    text = text.replace(/([一-鿿])\s+(\d|[a-zA-Z])/g, '$1$2');
    text = text.replace(/(\d|[a-zA-Z])\s+([一-鿿])/g, '$1$2');
    if (!text) {
      res.status(400).json({ success: false, error: '无法从文件中提取文字内容，请确认文件格式是否正确' });
      return;
    }

    console.log('[parse] Extracted', text.length, 'chars from', fileName);
    console.log('[parse] First 200 chars:', text.slice(0, 200));
    setLastParsedText(text);
    res.json({ success: true, text, fileName, version: 'v4-scored' });
  } catch (err: any) {
    console.error('Parse error:', err?.message || err);
    res.status(500).json({ success: false, error: '文件解析失败: ' + (err?.message || '未知错误，请尝试上传 txt 格式') });
  }
}
