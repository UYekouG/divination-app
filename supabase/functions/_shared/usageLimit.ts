// 没有账号系统了，AI 解读的每日次数上限改为按来源 IP 计数，防止有人拿着公开的 key 无限调用。
// 只把 IP 做加盐哈希后存进 ai_usage 表（盐里带日期，跨天无法关联），不保存原始 IP。

import { createClient } from 'jsr:@supabase/supabase-js@2';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

function clientIp(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return req.headers.get('cf-connecting-ip') ?? req.headers.get('x-real-ip') ?? 'unknown';
}

async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

// 先 +1 再判断：返回 true 表示今天这次还在额度内。
// 计数本身出错时放行（只记日志），不因为统计表的问题让用户用不了
export async function consumeDailyQuota(req: Request, kind: string, limit: number): Promise<boolean> {
  const day = new Date().toISOString().slice(0, 10);
  const ipHash = await sha256Hex(`${day}:${clientIp(req)}:${SERVICE_ROLE_KEY.slice(-24)}`);
  const { data, error } = await admin.rpc('increment_ai_usage', { p_ip_hash: ipHash, p_kind: kind, p_day: day });
  if (error) {
    console.error('increment_ai_usage failed', error.message);
    return true;
  }
  return typeof data === 'number' ? data <= limit : true;
}
