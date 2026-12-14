/**
 * Supabase 客户端（服务端专用，使用 Publishable key / anon key）
 * 环境变量：
 *   SUPABASE_URL        https://xxxx.supabase.co
 *   SUPABASE_ANON_KEY   sb_publishable_xxxx
 */
const { createClient } = require('@supabase/supabase-js');

let cached = null;

function getSupabase() {
  if (cached) return cached;

  const url = (process.env.SUPABASE_URL || '').trim();
  const key = (process.env.SUPABASE_ANON_KEY || '').trim();

  if (!url || !key) {
    const err = new Error(
      '缺少环境变量 SUPABASE_URL 或 SUPABASE_ANON_KEY，请在 .env（本地）或 Vercel 环境变量中配置'
    );
    err.code = 'MISSING_ENV';
    throw err;
  }

  cached = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return cached;
}

module.exports = { getSupabase };
