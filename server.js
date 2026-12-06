// BABEN lightweight static server + optional trusted product feed proxy.
// Configure BABEN_PRODUCT_FEED_URL only with an API/feed you are authorized to use.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { URL } = require('node:url');
const ROOT = __dirname;
const PORT = Number(process.env.PORT || 8000);
const FEED_URL = process.env.BABEN_PRODUCT_FEED_URL || '';
const FEED_TOKEN = process.env.BABEN_PRODUCT_FEED_TOKEN || '';
const VIDEO_LOOKUP_URL = process.env.BABEN_VIDEO_LOOKUP_URL || '';
const VIDEO_LOOKUP_TOKEN = process.env.BABEN_VIDEO_LOOKUP_TOKEN || '';
const MIME = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml'};
const server = http.createServer(async (req,res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  if (url.pathname === '/api/video') {
    res.setHeader('Content-Type','application/json; charset=utf-8');
    res.setHeader('Cache-Control','no-store');
    const submitted = url.searchParams.get('url') || '';
    let videoUrl;
    try { videoUrl = new URL(submitted); } catch { res.writeHead(400); return res.end(JSON.stringify({error:'URL video tidak valid'})); }
    const host = videoUrl.hostname.toLowerCase();
    const allowed = host === 'tiktok.com' || host.endsWith('.tiktok.com') || host === 'shopee.co.id' || host.endsWith('.shopee.co.id') || host === 'id.shp.ee' || host.endsWith('.shopee.com');
    if (!allowed || !['https:'].includes(videoUrl.protocol)) { res.writeHead(400); return res.end(JSON.stringify({error:'Hanya URL HTTPS TikTok atau Shopee yang didukung'})); }
    if (!VIDEO_LOOKUP_URL) { res.writeHead(503); return res.end(JSON.stringify({error:'API pembaca video belum dikonfigurasi. BABEN siap menerima integrasi API resmi atau penyedia data yang Anda berwenang gunakan.'})); }
    try {
      const target = new URL(VIDEO_LOOKUP_URL);
      if (target.protocol !== 'https:') throw new Error('Endpoint pembaca video wajib HTTPS');
      target.searchParams.set('url', videoUrl.toString());
      const controller = new AbortController(); const timeout = setTimeout(() => controller.abort(), 15000);
      const headers = {Accept:'application/json'}; if (VIDEO_LOOKUP_TOKEN) headers.Authorization = `Bearer ${VIDEO_LOOKUP_TOKEN}`;
      const upstream = await fetch(target, {headers, signal:controller.signal}); clearTimeout(timeout);
      if (!upstream.ok) throw new Error(`Penyedia data merespons HTTP ${upstream.status}`);
      const payload = await upstream.json(); const d = payload.video || payload;
      for (const key of ['views','likes','comments','shares']) if (!Number.isFinite(Number(d[key])) || Number(d[key]) < 0) throw new Error(`Data ${key} tidak tersedia atau tidak valid`);
      res.writeHead(200); return res.end(JSON.stringify({video:d,source:payload.source || 'API terhubung'}));
    } catch (e) { res.writeHead(502); return res.end(JSON.stringify({error:'Gagal mengambil data video: '+e.message})); }
  }
  if (url.pathname === '/api/products') {
    res.setHeader('Content-Type','application/json; charset=utf-8');
    res.setHeader('Cache-Control','no-store');
    if (!FEED_URL) { res.writeHead(503); return res.end(JSON.stringify({error:'Product feed belum dikonfigurasi',products:[]})); }
    try {
      const target = new URL(FEED_URL);
      if (!['https:'].includes(target.protocol)) throw new Error('Feed harus menggunakan HTTPS');
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 12000);
      const headers = {Accept:'application/json'};
      if (FEED_TOKEN) headers.Authorization = `Bearer ${FEED_TOKEN}`;
      const upstream = await fetch(target, {headers,signal:controller.signal});
      clearTimeout(timeout);
      if (!upstream.ok) throw new Error(`Feed merespons HTTP ${upstream.status}`);
      const data = await upstream.json();
      const items = Array.isArray(data) ? data : data.products;
      if (!Array.isArray(items)) throw new Error('Format feed harus berupa array produk atau objek { products: [] }');
      res.writeHead(200); return res.end(JSON.stringify({products:items,updatedAt:data.updatedAt || new Date().toISOString()}));
    } catch (e) { res.writeHead(502); return res.end(JSON.stringify({error:'Gagal membaca feed produk',detail:e.message,products:[]})); }
  }
  let pathname = decodeURIComponent(url.pathname);
  if (pathname === '/') pathname = '/index.html';
  const file = path.resolve(ROOT, '.' + pathname);
  if (!file.startsWith(ROOT + path.sep) && file !== path.join(ROOT,'index.html')) { res.writeHead(403); return res.end('Forbidden'); }
  fs.readFile(file,(err,body)=>{
    if(err){res.writeHead(404);return res.end('Not found');}
    res.writeHead(200,{'Content-Type':MIME[path.extname(file)]||'application/octet-stream','X-Content-Type-Options':'nosniff'});res.end(body);
  });
});
server.listen(PORT,'0.0.0.0',()=>console.log(`BABEN berjalan di http://localhost:${PORT}`));
