/**
 * BABEN API Worker for Cloudflare Workers (free tier compatible).
 * Only proxies APIs/feeds that the operator is authorized to access.
 * Configure secrets with `wrangler secret put ...`; never commit tokens.
 */
const JSON_HEADERS = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' };
const ALLOWED_ORIGIN = 'https://babenjaya.github.io';
function response(data, status = 200, origin = ALLOWED_ORIGIN) {
  return new Response(JSON.stringify(data), { status, headers: {
    ...JSON_HEADERS,
    'access-control-allow-origin': origin,
    'access-control-allow-methods': 'GET, OPTIONS',
    'access-control-allow-headers': 'content-type, authorization',
    'vary': 'Origin'
  }});
}
function validMarketplaceUrl(raw) {
  let u; try { u = new URL(raw); } catch { return null; }
  const h = u.hostname.toLowerCase();
  const ok = u.protocol === 'https:' && (h === 'tiktok.com' || h.endsWith('.tiktok.com') || h === 'shopee.co.id' || h.endsWith('.shopee.co.id') || h === 'id.shp.ee' || h.endsWith('.shopee.com'));
  return ok ? u : null;
}
async function getJson(url, token, timeoutMs = 15000) {
  const target = new URL(url);
  if (target.protocol !== 'https:') throw new Error('Endpoint sumber harus HTTPS');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const headers = { accept: 'application/json' };
    if (token) headers.authorization = `Bearer ${token}`;
    const r = await fetch(target, { headers, signal: controller.signal });
    if (!r.ok) throw new Error(`Sumber merespons HTTP ${r.status}`);
    return await r.json();
  } finally { clearTimeout(timer); }
}
export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    if (origin && origin !== ALLOWED_ORIGIN) return response({ error: 'Origin tidak diizinkan' }, 403, ALLOWED_ORIGIN);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: {
      'access-control-allow-origin': ALLOWED_ORIGIN,
      'access-control-allow-methods': 'GET, OPTIONS',
      'access-control-allow-headers': 'content-type, authorization',
      'access-control-max-age': '86400', vary: 'Origin'
    }});
    const url = new URL(request.url);
    if (request.method !== 'GET') return response({ error: 'Method tidak didukung' }, 405);
    if (url.pathname === '/api/health') return response({ ok: true, service: 'BABEN API', productFeedConfigured: !!env.BABEN_PRODUCT_FEED_URL, videoLookupConfigured: !!env.BABEN_VIDEO_LOOKUP_URL, timestamp: new Date().toISOString() });
    if (url.pathname === '/api/products') {
      if (!env.BABEN_PRODUCT_FEED_URL) return response({ error: 'Feed produk belum dikonfigurasi. Tidak ada data demo yang ditampilkan.', products: [] }, 503);
      try {
        const payload = await getJson(env.BABEN_PRODUCT_FEED_URL, env.BABEN_PRODUCT_FEED_TOKEN, 12000);
        const products = Array.isArray(payload) ? payload : payload.products;
        if (!Array.isArray(products)) throw new Error('Format feed harus berupa array atau { products: [] }');
        return response({ products, updatedAt: payload.updatedAt || new Date().toISOString(), source: payload.source || 'Feed terhubung' });
      } catch (e) { return response({ error: 'Gagal membaca feed produk', detail: e.message, products: [] }, 502); }
    }
    if (url.pathname === '/api/video') {
      const submitted = url.searchParams.get('url') || '';
      const videoUrl = validMarketplaceUrl(submitted);
      if (!videoUrl) return response({ error: 'URL HTTPS TikTok atau Shopee tidak valid' }, 400);
      if (!env.BABEN_VIDEO_LOOKUP_URL) return response({ error: 'API pembaca statistik video belum dikonfigurasi. Isi metrik manual atau hubungkan penyedia API yang berizin.' }, 503);
      try {
        const target = new URL(env.BABEN_VIDEO_LOOKUP_URL);
        target.searchParams.set('url', videoUrl.toString());
        const payload = await getJson(target.toString(), env.BABEN_VIDEO_LOOKUP_TOKEN, 15000);
        const d = payload.video || payload;
        for (const k of ['views', 'likes', 'comments', 'shares']) if (!Number.isFinite(Number(d[k])) || Number(d[k]) < 0) throw new Error(`Metrik ${k} tidak tersedia/valid`);
        return response({ video: d, source: payload.source || 'API terhubung', retrievedAt: new Date().toISOString() });
      } catch (e) { return response({ error: 'Gagal mengambil data video', detail: e.message }, 502); }
    }
    return response({ error: 'Endpoint tidak ditemukan' }, 404);
  }
};
