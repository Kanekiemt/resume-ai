import { Request, Response } from 'express';
import { safeJsonParse, callDeepSeek } from '../utils/ai.js';
import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const systemPrompt = readFileSync(join(__dirname, '..', 'prompts', 'refine-section.txt'), 'utf-8');



export async function refineSection(req: Request, res: Response) {
  try {
    const apiKey = req.headers.authorization?.replace('Bearer ', '') || '';
    if (!apiKey) {
      res.status(400).json({ success: false, error: 'API Key 未设置' });
      return;
    }

    const { section, feedback, jobText } = req.body;
    if (!section || !feedback) {
      res.status(400).json({ success: false, error: '缺少模块内容或修改要求' });
      return;
    }

    const userContent = [
      '## 当前模块（JSON）',
      JSON.stringify(section, null, 2),
      '## 用户修改要求',
      feedback,
      jobText ? `\n## 岗位描述（参考）\n${jobText}` : '',
    ].join('\n\n');

    const text = await callDeepSeek({
      model: 'deepseek-chat',
      max_tokens: 2048,
      temperature: 0.4,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userContent },
      ],
    }, apiKey, { maxRetries: 2, timeoutMs: 60000, logTag: '[refine]' });

    if (!text) {
      res.status(500).json({ success: false, error: 'AI 返回了空响应' });
      return;
    }

    const data = safeJsonParse(text);
    console.log('[refine] Refined section:', data?.title, '| items:', data?.items?.length);
    res.json({ success: true, data });
  } catch (err: any) {
    const msg = err?.message || '';
    console.error('[refine] Error:', msg);
    if (msg.startsWith('AUTH:')) {
      res.status(401).json({ success: false, error: 'API Key 无效' });
    } else {
      res.status(500).json({ success: false, error: msg || '精调失败' });
    }
  }
}
