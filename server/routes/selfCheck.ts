import { Request, Response } from 'express';
import { safeJsonParse, callDeepSeek } from '../utils/ai.js';
import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const systemPrompt = readFileSync(join(__dirname, '..', 'prompts', 'selfcheck-system.txt'), 'utf-8');




export async function selfCheck(req: Request, res: Response) {
  try {
    const apiKey = req.headers.authorization?.replace('Bearer ', '') || '';
    if (!apiKey) {
      res.status(400).json({ success: false, error: 'API Key 未设置' });
      return;
    }

    const { resumeJson, jobText } = req.body;
    if (!resumeJson || !jobText) {
      res.status(400).json({ success: false, error: '缺少简历内容或职位描述' });
      return;
    }

    const userContent = `## 生成的简历（JSON格式）\n\n${JSON.stringify(resumeJson, null, 2)}\n\n## 目标岗位描述\n\n${jobText}`;

    const text = await callDeepSeek({
      model: 'deepseek-chat',
      max_tokens: 2048,
      temperature: 0.3,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userContent },
      ],
    }, apiKey, { logTag: '[selfcheck]' });

    if (!text) {
      res.status(500).json({ success: false, error: 'AI 返回了空响应' });
      return;
    }

    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      console.error('No JSON in self-check:', text.slice(0, 300));
      res.status(500).json({ success: false, error: '自查结果解析失败' });
      return;
    }

    try {
      const data = safeJsonParse(jsonMatch[0]);
      res.json({ success: true, data });
    } catch (parseErr: any) {
      console.error('Self-check JSON parse failed:', parseErr?.message);
      console.error('Raw:', jsonMatch[0].slice(0, 500));
      res.status(500).json({ success: false, error: '自查结果 JSON 解析失败，请重试' });
    }
  } catch (err: any) {
    const msg = err?.message || '';
    console.error('Self-check error:', msg);
    if (msg.startsWith('AUTH:')) {
      res.status(401).json({ success: false, error: 'API Key 无效或被拒绝，请检查设置' });
    } else if (msg.includes('繁忙') || msg.includes('重试')) {
      res.status(503).json({ success: false, error: 'DeepSeek 服务当前繁忙，请稍后重试（已自动重试3次）' });
    } else {
      res.status(500).json({ success: false, error: msg || '自查失败' });
    }
  }
}
