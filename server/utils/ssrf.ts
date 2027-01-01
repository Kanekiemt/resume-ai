/**
 * Guard for server-side fetches of user-supplied URLs (/api/fetch-job,
 * /api/fetch-reference-content).
 *
 * Without this, anyone could make the server request internal addresses
 * (localhost, LAN, cloud metadata endpoints) — a classic SSRF hole.
 * Only public http(s) URLs are allowed.
 *
 * Limitation: this checks the hostname and its DNS answers. A domain that
 * resolves to a private IP is blocked, but DNS rebinding between the check
 * and the fetch is not defended against — acceptable for a self-hosted
 * single-user tool, not for a multi-tenant service.
 */
import { lookup } from 'dns/promises';

function isPrivateIPv4(host: string): boolean {
  const m = host.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/);
  if (!m) return false;
  const [a, b] = [+m[1], +m[2]];
  return (
    a === 0 || // 0.0.0.0/8
    a === 10 || // 10.0.0.0/8
    a === 127 || // 127.0.0.0/8 loopback
    (a === 172 && b >= 16 && b <= 31) || // 172.16.0.0/12
    (a === 192 && b === 168) || // 192.168.0.0/16
    (a === 169 && b === 254) // 169.254.0.0/16 link-local (incl. cloud metadata)
  );
}

function isPrivateHost(host: string): boolean {
  const h = host.toLowerCase();
  if (h === 'localhost' || h.endsWith('.localhost')) return true;
  if (h === '::1' || h === '[::1]' || h === '0.0.0.0') return true;
  if (h.startsWith('::ffff:127.') || h.startsWith('::ffff:10.')) return true;
  // IPv6 loopback / link-local / unique-local
  if (/^::1$/.test(h) || /^fe[89ab][0-9a-f]*:/.test(h) || /^fc[0-9a-f]{2}:/.test(h) || /^fd[0-9a-f]{2}:/.test(h)) return true;
  return isPrivateIPv4(h);
}

/**
 * Validate a user-supplied URL for server-side fetching.
 * Returns the parsed URL, or throws an Error with a user-facing message.
 * DNS failures fail open (the fetch itself will fail with a clearer error).
 */
export async function assertPublicUrl(rawUrl: string): Promise<URL> {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    throw new Error('链接格式无效');
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error('只支持 http(s) 链接');
  }
  if (isPrivateHost(url.hostname)) {
    throw new Error('不允许访问本地或内网地址');
  }
  try {
    const addresses = await lookup(url.hostname, { all: true });
    for (const addr of addresses) {
      if (isPrivateHost(addr.address)) {
        throw new Error('不允许访问本地或内网地址');
      }
    }
  } catch (err: any) {
    // Re-throw our own rejection; DNS errors fail open.
    if (err?.message === '不允许访问本地或内网地址') throw err;
  }
  return url;
}
