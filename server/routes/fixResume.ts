import { Request, Response } from 'express';
import { safeJsonParse, callDeepSeek } from '../utils/ai.js';
import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const systemPrompt = readFileSync(join(__dirname, '..', 'prompts', 'fix-resume.txt'), 'utf-8');



const PLACEHOLDER_RE = /[（(]原样[）)]|^姓名$|^电话$|^邮箱$|^城市$|^学校名$|^学位$|^专业$|^公司名$|^职位$|^项目名$|^角色$|^时间$|^JD匹配技能名|^动作动词|可补充方向/;
function stripPlaceholders(obj: any) {
  if (!obj || typeof obj !== 'object') return;
  for (const k of Object.keys(obj)) {
    if (typeof obj[k] === 'string' && PLACEHOLDER_RE.test(obj[k])) { obj[k] = ''; }
    else if (Array.isArray(obj[k])) obj[k] = obj[k].filter((x: any) => typeof x === 'string' ? !PLACEHOLDER_RE.test(x) : (stripPlaceholders(x), true));
    else if (typeof obj[k] === 'object') stripPlaceholders(obj[k]);
  }
}


export async function fixResume(req: Request, res: Response) {
  try {
    const apiKey = req.headers.authorization?.replace('Bearer ', '') || '';
    if (!apiKey) {
      res.status(400).json({ success: false, error: 'API Key 未设置' });
      return;
    }

    const { resumeJson, jobText, checkResult } = req.body;
    if (!resumeJson || !checkResult) {
      res.status(400).json({ success: false, error: '缺少简历内容或自查结果' });
      return;
    }

    const issuesText = checkResult.issues?.map((i: any) =>
      `[${i.priority}] ${i.section}: ${i.content}`
    ).join('\n') || '';

    const suggestionsText = checkResult.sectionFeedback?.map((fb: any) =>
      `【${fb.section}】${fb.comment}\n${(fb.suggestions || []).map((s: string) => `  - ${s}`).join('\n')}`
    ).join('\n\n') || '';

    const userContent = [
      '## 当前简历（JSON）',
      JSON.stringify(resumeJson, null, 2),
      '## 岗位描述',
      jobText || '',
      '## 自查问题列表',
      issuesText,
      '## 逐段修改建议',
      suggestionsText,
    ].join('\n\n');

    const text = await callDeepSeek({
      model: 'deepseek-chat',
      max_tokens: 4096,
      temperature: 0.3,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userContent },
      ],
    }, apiKey, { logTag: '[fix]' });

    if (!text) {
      res.status(500).json({ success: false, error: 'AI 返回了空响应' });
      return;
    }

    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      console.error('No JSON in fix response:', text.slice(0, 500));
      res.status(500).json({ success: false, error: '修复结果解析失败' });
      return;
    }

    try {
      const data = safeJsonParse(jsonMatch[0]);
      console.log('[fix] AI response sections:', data?.sections?.map((s: any) => `${s.title}(${s.items?.length || 0} items)`).join(', '));
      // Log what changed vs original
      for (const section of (data?.sections || [])) {
        const orig = resumeJson?.sections?.find((os: any) => os.id === section.id);
        const changed = JSON.stringify(section) !== JSON.stringify(orig);
        if (changed) console.log(`[fix] Section "${section.title}" CHANGED`);
        else console.log(`[fix] Section "${section.title}" unchanged`);
      }
      stripPlaceholders(data);
      res.json({ success: true, data });
    } catch (parseErr: any) {
      console.error('Fix JSON parse failed:', parseErr?.message);
      res.status(500).json({ success: false, error: '修复结果 JSON 解析失败' });
    }
  } catch (err: any) {
    console.error('Fix resume error:', err?.message || err);
    res.status(500).json({ success: false, error: err?.message || '修复失败' });
  }
}
