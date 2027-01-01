/**
 * Shared helpers for the DeepSeek chat API.
 *
 * Previously `safeJsonParse` and the retrying `fetch` wrapper were copied
 * verbatim into generate.ts / selfCheck.ts / fixResume.ts / refineSection.ts.
 * They live here now so a fix only has to land once.
 */

const DEEPSEEK_URL = 'https://api.deepseek.com/v1/chat/completions';

/**
 * Parse model output that should be JSON, tolerating the usual sloppiness:
 * markdown fences, trailing commas, truncated tails.
 * Throws if nothing recovers into valid JSON.
 */
export function safeJsonParse(text: string): any {
  try {
    return JSON.parse(text);
  } catch { /* best-effort: fall through to the next repair */ }
  let cleaned = text;
  const mdMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (mdMatch) cleaned = mdMatch[1];
  cleaned = cleaned.replace(/,(\s*[}\]])/g, '$1');
  try {
    return JSON.parse(cleaned);
  } catch { /* best-effort: fall through to the next repair */ }
  for (let i = cleaned.length - 1; i > cleaned.length / 2; i--) {
    try {
      return JSON.parse(cleaned.slice(0, i) + '}');
    } catch { /* best-effort: fall through to the next repair */ }
    try {
      return JSON.parse(cleaned.slice(0, i) + '"}');
    } catch { /* best-effort: fall through to the next repair */ }
  }
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (const ch of cleaned) {
    if (escaped) {
      escaped = false;
      continue;
    }
    if (ch === '\\') {
      escaped = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      continue;
    }
    if (inString) continue;
    if (ch === '{' || ch === '[') depth++;
    if (ch === '}' || ch === ']') depth--;
  }
  if (depth > 0) {
    cleaned += '}'.repeat(depth);
    try {
      return JSON.parse(cleaned);
    } catch { /* best-effort: fall through to the next repair */ }
  }
  const outer = cleaned.match(/\{[\s\S]*\}/);
  if (outer) {
    let inner = outer[0].replace(/,(\s*[}\]])/g, '$1');
    try {
      return JSON.parse(inner);
    } catch { /* best-effort: fall through to the next repair */ }
    inner = inner.replace(/,(\s*\})/g, '$1').replace(/,(\s*\])/g, '$1');
    try {
      return JSON.parse(inner);
    } catch { /* best-effort: fall through to the next repair */ }
  }
  throw new Error('JSON parse failed after all repairs');
}

export interface CallDeepSeekOptions {
  maxRetries?: number;
  /** Per-attempt timeout in ms. Defaults to 120_000. */
  timeoutMs?: number;
  /** Log prefix, e.g. '[generate]'. Defaults to '[deepseek]'. */
  logTag?: string;
}

/**
 * Call the DeepSeek chat-completions endpoint with exponential-backoff
 * retries on 429/503 and on network errors.
 *
 * - 401/403 throws an error whose message starts with `AUTH:` (callers map
 *   that to a "check your API key" response).
 * - Other non-2xx responses throw with the status and the first 200 chars
 *   of the body.
 * - Returns the first choice's message content ('' if the model returned
 *   nothing).
 */
export async function callDeepSeek(
  body: Record<string, unknown>,
  apiKey: string,
  options: CallDeepSeekOptions = {},
): Promise<string> {
  const { maxRetries = 3, timeoutMs = 120000, logTag = '[deepseek]' } = options;
  let lastError: Error | undefined;
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    if (attempt > 0) {
      const delay = Math.min(2000 * Math.pow(2, attempt - 1), 12000);
      console.log(`${logTag} Retry ${attempt}/${maxRetries} after ${delay}ms...`);
      await new Promise((r) => setTimeout(r, delay));
    }
    try {
      const response = await fetch(DEEPSEEK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (response.ok) {
        const json = (await response.json()) as any;
        return json?.choices?.[0]?.message?.content || '';
      }
      const errText = await response.text();
      console.error(`${logTag} DeepSeek error ${response.status}:`, errText.slice(0, 300));
      if (response.status === 401 || response.status === 403) {
        throw new Error('AUTH:' + errText);
      }
      // 503 or 429 — retry
      if (response.status === 503 || response.status === 429) {
        lastError = new Error(`DeepSeek 服务繁忙 (${response.status})，正在重试...`);
        continue;
      }
      throw new Error(`API 返回 ${response.status}: ${errText.slice(0, 200)}`);
    } catch (err: any) {
      if (err.message?.startsWith('AUTH:')) throw err;
      lastError = err;
      if (attempt < maxRetries - 1) continue;
    }
  }
  throw lastError || new Error('AI 请求失败，已达到最大重试次数');
}
