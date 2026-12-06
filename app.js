const KEY = "baben_analyses_v1";
const SECURITY_KEY = "baben_security_checks_v1";
const PRODUCT_HISTORY_KEY = "baben_product_views_v1";
let memoryHistory = [];
const $ = (id) => document.getElementById(id);
let latest = null;
function getHistory(){try{return JSON.parse(localStorage.getItem(KEY)||"[]")}catch{return memoryHistory}}
function saveHistory(items){memoryHistory=items;try{localStorage.setItem(KEY,JSON.stringify(items))}catch{/* Penyimpanan browser tidak tersedia; hasil tetap tampil selama halaman terbuka. */}}
function fmt(n){return new Intl.NumberFormat("id-ID").format(n)}
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function showPage(page){
  const pageIds={dashboard:"dashboardPage",analyzer:"analyzerPage",products:"productsPage",history:"historyPage",security:"securityPage","security-history":"securityHistoryPage"};Object.entries(pageIds).forEach(([p,id])=>$(id).classList.toggle("hidden",p!==page));
  document.querySelectorAll(".nav").forEach(b=>b.classList.toggle("active",b.dataset.page===page));
  $("pageTitle").textContent={dashboard:"Dashboard",analyzer:"Analisis Video",products:"Product Intelligence",history:"Riwayat Analisis",security:"Security Scanner","security-history":"Riwayat Keamanan"}[page];
  $("crumb").textContent=page.toUpperCase();
  $("sidebar").classList.remove("open");
  if(page==="dashboard")renderDashboard(); if(page==="history")renderHistory(); if(page==="security-history")renderSecurityHistory();
}
document.querySelectorAll(".nav").forEach(b=>b.addEventListener("click",()=>showPage(b.dataset.page)));
document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>showPage(b.dataset.go)));
$("menuBtn").addEventListener("click",()=>$("sidebar").classList.toggle("open"));

function analyze(data){
  const engagement = data.views>0 ? ((data.likes+data.comments+data.shares)/data.views)*100 : 0;
  const shareRate = data.views>0 ? data.shares/data.views*100 : 0;
  const commentRate = data.views>0 ? data.comments/data.views*100 : 0;
  // Heuristik edukatif, bukan model algoritma platform.
  const eScore=Math.min(100,engagement/10*100);
  const sScore=Math.min(100,shareRate/2*100);
  const cScore=Math.min(100,commentRate/1*100);
  let score=eScore*.45+sScore*.25+cScore*.15;
  let confidence="Terbatas";
  if(data.retention!==null){score+=Math.min(100,data.retention/70*100)*.15;confidence="Lebih lengkap"}
  else {score+=50*.15}
  score=Math.round(Math.max(0,Math.min(100,score)));
  const level=score>=75?"Menjanjikan":score>=50?"Cukup baik":score>=30?"Perlu ditingkatkan":"Butuh evaluasi";
  const strengths=[],weaknesses=[];
  if(engagement>=5)strengths.push("Engagement rate tergolong kuat dibanding jumlah tayangan.");
  else weaknesses.push("Interaksi terhadap tayangan masih bisa ditingkatkan.");
  if(shareRate>=0.8)strengths.push("Konten cukup sering dibagikan; ada indikasi nilai guna atau daya tarik.");
  else weaknesses.push("Rasio share masih rendah; alasan untuk membagikan konten perlu diperkuat.");
  if(commentRate>=0.5)strengths.push("Komentar menunjukkan adanya percakapan dari audiens.");
  else weaknesses.push("Percakapan di kolom komentar masih terbatas.");
  if(data.retention!==null&&data.retention>=50)strengths.push("Retensi yang dimasukkan menunjukkan penonton cukup bertahan.");
  if(data.retention!==null&&data.retention<35)weaknesses.push("Retensi rendah; pembukaan dan alur video perlu dievaluasi.");
  const tips=[];
  if(engagement<2)tips.push(["Perkuat alasan untuk berinteraksi","Buat konten yang menjawab pertanyaan spesifik audiens. Tambahkan ajakan komentar yang relevan, bukan sekadar meminta like."]);
  else tips.push(["Pertahankan interaksi berkualitas","Pelajari bagian konten yang mendorong audiens memberi respons dan buat variasi dengan pendekatan serupa."]);
  if(shareRate<0.5)tips.push(["Buat konten lebih layak dibagikan","Coba tips praktis, demonstrasi singkat, checklist, atau informasi yang berguna bagi teman/audiens."]);
  else tips.push(["Kembangkan format yang mudah dibagikan","Uji seri konten informatif dan pastikan manfaat utama mudah dipahami."]);
  if(data.retention===null)tips.push(["Lengkapi data retensi","Tambahkan average watch time atau persentase ditonton jika tersedia agar evaluasi lebih kuat."]);
  else if(data.retention<35)tips.push(["Perbaiki pembukaan video","Tampilkan hasil, masalah, atau manfaat utama sejak awal. Pangkas jeda yang tidak perlu."]);
  else tips.push(["Uji struktur video","Bandingkan beberapa versi pembukaan dan susunan cerita untuk melihat mana yang menjaga penonton."]);
  if(data.goal==="sales")tips.push(["Perjelas informasi produk","Tampilkan manfaat, bukti penggunaan, harga/penawaran yang akurat, dan langkah berikutnya tanpa klaim berlebihan."]);
  else if(data.goal==="awareness")tips.push(["Perluas daya tarik topik","Gunakan tema yang mudah dikenali audiens dan kemas dengan sudut pandang yang spesifik."]);
  else tips.push(["Bangun percakapan","Jawab komentar bernilai dan jadikan pertanyaan audiens sebagai ide konten lanjutan."]);
  return {engagement,shareRate,commentRate,score,level,confidence,tips,strengths,weaknesses};
}
$("analysisForm").addEventListener("submit",e=>{
  e.preventDefault();
  const num=id=>Number($(id).value||0);
  const views=num("views"),likes=num("likes"),comments=num("comments"),shares=num("shares");
  if(views<=0){alert("Views harus lebih dari 0.");$("views").focus();return}
  if(likes+comments+shares>views*5){if(!confirm("Jumlah interaksi terlihat sangat tinggi dibanding views. Periksa kembali datanya. Tetap lanjutkan?"))return}
  const retention=$("retention").value.trim()===""?null:num("retention");
  if(retention!==null&&(retention<0||retention>100)){alert("Retensi harus antara 0 sampai 100.");return}
  const data={id:Date.now(),platform:document.querySelector('input[name="platform"]:checked').value,name:$("videoName").value.trim(),url:$("videoUrl").value.trim(),views,likes,comments,shares,duration:num("duration")||null,retention,goal:$("goal").value,created:new Date().toISOString()};
  const result=analyze(data); latest={...data,...result};
  // Tampilkan hasil lebih dulu agar kegagalan penyimpanan tidak menggagalkan skor.
  renderResult(latest);
  const hist=getHistory();hist.unshift(latest);saveHistory(hist.slice(0,100));
  renderDashboard();$("result").scrollIntoView({behavior:"smooth",block:"start"});
});
async function fetchVideoFromUrl(url){
 const status=$("videoFetchStatus"),btn=$("fetchVideoBtn");
 let parsed;try{parsed=new URL(url)}catch{status.textContent="URL tidak valid. Periksa kembali tautan video.";return}
 const host=parsed.hostname.toLowerCase();
 const isTikTok=host==="tiktok.com"||host.endsWith(".tiktok.com"),isShopee=host==="shopee.co.id"||host.endsWith(".shopee.co.id")||host==="id.shp.ee"||host.endsWith(".shopee.com");
 if(!isTikTok&&!isShopee){status.textContent="Domain belum dikenali. Gunakan tautan TikTok atau Shopee yang valid.";return}
 btn.disabled=true;btn.textContent="Mengambil data…";status.textContent="Menghubungi sumber data yang dikonfigurasi…";
 try{
  const res=await fetch("/api/video?url="+encodeURIComponent(url),{headers:{Accept:"application/json"},cache:"no-store"});
  const payload=await res.json().catch(()=>({}));
  if(!res.ok)throw new Error(payload.error||"Sumber data video belum tersedia.");
  const d=payload.video||payload;
  const fields={videoName:d.title||d.name||"Video dari URL",videoUrl:url,views:d.views,likes:d.likes,comments:d.comments,shares:d.shares,duration:d.duration,retention:d.retention};
  for(const [id,value] of Object.entries(fields))if(value!==undefined&&value!==null&&$(id))$(id).value=value;
  const platform=d.platform||(isTikTok?"TikTok":"Shopee Video");
  const radio=document.querySelector(`input[name="platform"][value="${platform}"]`);if(radio)radio.checked=true;
  status.textContent="Data berhasil diambil dari sumber: "+(payload.source||d.source||"API terhubung")+". Periksa angka, lalu tekan Analisis video.";
  $("analysisForm").scrollIntoView({behavior:"smooth",block:"start"});
 }catch(err){
 products=[];
  products="unavailable";
  {status.textContent="sumber data aktual belum terhubung";
notic.className="Data produk belum tersedia. Hubungkan API atau Feed resmi tiktok shop/shopee untuk menampilkan produk aktual.";
  }
   renderproducts();
}
$("videoUrlForm").addEventListener("submit",e=>{e.preventDefault();fetchVideoFromUrl($("autoVideoUrl").value.trim())});

function renderResult(r){
  $("result").classList.remove("hidden");
  $("result").innerHTML=`
  <div class="result-top"><div><span class="pill">HASIL ANALISIS · ${esc(r.platform.toUpperCase())}</span><h3 style="margin-top:12px">${esc(r.name)}</h3><p class="muted tiny">Dianalisis ${new Date(r.created).toLocaleString("id-ID")}</p></div><div class="score-wrap"><div class="score-circle" style="--score:${r.score}%"><strong>${r.score}</strong></div><div class="score-meta"><b>${r.level}</b><small>Skor estimasi / 100</small></div></div></div>
  <div class="result-metrics"><div class="metric"><small>Engagement rate</small><b>${r.engagement.toFixed(2)}%</b></div><div class="metric"><small>Share rate</small><b>${r.shareRate.toFixed(2)}%</b></div><div class="metric"><small>Jumlah views</small><b>${fmt(r.views)}</b></div></div>
  <div class="video-insight-grid"><div class="video-insight good"><h4>✓ Kelebihan video</h4><ul>${r.strengths.map(x=>`<li>${esc(x)}</li>`).join("")||"<li>Belum ada indikator kelebihan yang kuat dari data yang tersedia.</li>"}</ul></div><div class="video-insight bad"><h4>! Kekurangan video</h4><ul>${r.weaknesses.map(x=>`<li>${esc(x)}</li>`).join("")||"<li>Tidak ditemukan kekurangan utama dari metrik yang diisi; evaluasi isi video tetap diperlukan.</li>"}</ul></div></div>
  <div class="panel-head"><div><h3>Solusi dan rekomendasi BABEN</h3><p>Saran berdasarkan metrik yang tersedia.</p></div><span class="step">KEYAKINAN: ${r.confidence.toUpperCase()}</span></div>
  <div class="recommendations">${r.tips.map((t,i)=>`<div class="recommendation"><b>${i+1}. ${esc(t[0])}</b><p>${esc(t[1])}</p></div>`).join("")}</div>
  <p class="disclaimer">Skor ini adalah heuristik edukatif buatan BABEN, bukan skor resmi TikTok/Shopee, bukan pembacaan algoritma internal, dan bukan jaminan viral. Perbandingan paling berguna dilakukan pada konten sejenis dan data yang konsisten.</p>`;
}
function rowHTML(r){return `<div class="history-row"><div><b>${esc(r.name)}</b><small>${esc(r.platform)} · ${new Date(r.created).toLocaleDateString("id-ID")} · ${fmt(r.views)} views · ${r.engagement.toFixed(2)}% engagement</small></div><span class="score-tag">${r.score}/100</span></div>`}
function renderDashboard(){
 const h=getHistory(),avg=h.length?h.reduce((a,x)=>a+x.engagement,0)/h.length:0,score=h.length?Math.round(h.reduce((a,x)=>a+x.score,0)/h.length):null;
 $("totalVideos").textContent=fmt(h.length);$("avgEngagement").textContent=avg.toFixed(2)+"%";$("avgScore").textContent=score===null?"—":score+"/100";
 $("platformCount").textContent=new Set(h.map(x=>x.platform)).size;
 $("lastUpdated").textContent=h.length?"Terakhir: "+new Date(h[0].created).toLocaleString("id-ID"):"Belum ada aktivitas";
 $("recentList").innerHTML=h.length?h.slice(0,4).map(rowHTML).join(""):'<div class="empty">Belum ada analisis. Mulai dengan memasukkan data video.</div>';
}
function renderHistory(){
 const h=getHistory();$("historyCount").textContent=`${h.length} data tersimpan`;
 $("historyList").innerHTML=h.length?h.map(rowHTML).join(""):'<div class="empty">Belum ada riwayat analisis.</div>';
}
$("clearHistory").addEventListener("click",()=>{if(confirm("Hapus seluruh riwayat analisis dari browser ini?")){saveHistory([]);renderHistory();renderDashboard()}});
// Pemeriksaan heuristik lokal: tidak mengunjungi URL dan tidak menghubungi situs tujuan.
function getSecurityHistory(){try{return JSON.parse(localStorage.getItem(SECURITY_KEY)||"[]")}catch{return []}}
function saveSecurityHistory(items){localStorage.setItem(SECURITY_KEY,JSON.stringify(items))}
function inspectUrl(raw){
 let value=raw.trim();if(!/^https?:\/\//i.test(value))value="https://"+value;let u;
 try{u=new URL(value)}catch{return {valid:false,url:raw,host:"—",level:"URL tidak valid",risk:"unknown",findings:["Format URL tidak dapat dikenali."],warnings:[],checked:new Date().toISOString()}}
 if(!["http:","https:"].includes(u.protocol))return {valid:false,url:raw,host:u.hostname,level:"Protokol tidak didukung",risk:"high",findings:["Gunakan alamat web HTTP atau HTTPS."],warnings:[],checked:new Date().toISOString()};
 const host=u.hostname.toLowerCase(),findings=[],warnings=[];
 if(u.protocol==="http:")findings.push("Tidak menggunakan HTTPS; koneksi dapat lebih mudah disadap atau dimodifikasi.");
 if(u.username||u.password)findings.push("URL menyertakan informasi login sebelum nama domain; pola ini dapat menyamarkan tujuan.");
 if(host.split(".").some(x=>x.startsWith("xn--")))findings.push("Domain memakai Punycode/karakter internasional; pastikan ejaan domain benar.");
 if(/^(?:\d{1,3}\.){3}\d{1,3}$/.test(host)||host.includes(":"))findings.push("Alamat menggunakan IP langsung, bukan nama domain yang mudah diverifikasi.");
 if(u.port&&!['80','443'].includes(u.port))findings.push("Menggunakan port non-standar.");
 if(host.split(".").length>=5)findings.push("Memiliki banyak subdomain; periksa domain utama dengan teliti.");
 if(host.length>45)findings.push("Nama host sangat panjang.");
 if(["bit.ly","tinyurl.com","t.co","goo.gl","is.gd","cutt.ly","ow.ly","rb.gy"].includes(host))warnings.push("Layanan pemendek URL menyembunyikan alamat tujuan akhir.");
 const words=["login","verify","verification","account","secure","wallet","banking","password","gift","claim","free","bonus","hadiah","undian","payment","reset"];
 const hits=words.filter(w=>(host+u.pathname+u.search).toLowerCase().includes(w));if(hits.length)warnings.push("Mengandung kata yang sering muncul pada halaman login, verifikasi, hadiah, atau pembayaran: "+hits.slice(0,6).join(", ")+". Kata ini tidak otomatis berarti penipuan.");
 if(/(paypal|google|microsoft|apple|facebook|instagram|tiktok|shopee|tokopedia|bri|bca|mandiri)[-_.]/i.test(host))warnings.push("Nama host mengandung merek populer dengan tambahan karakter; pastikan domain resminya.");
 if(u.href.length>180)warnings.push("URL sangat panjang atau memiliki banyak parameter.");
 const total=findings.length+warnings.length,risk=findings.length>=2||(findings.length>=1&&warnings.length>=2)?"high":total>=1?"medium":"low";
 if(!total)warnings.push("Tidak ditemukan pola mencurigakan dari daftar pemeriksaan lokal yang terbatas.");
 return {valid:true,url:u.href,host,level:risk==="high"?"Risiko tinggi":risk==="medium"?"Perlu waspada":"Indikator lokal rendah",risk,findings,warnings,checked:new Date().toISOString()};
}
function runSecurityCheck(raw){const r=inspectUrl(raw),h=getSecurityHistory();h.unshift({...r,id:Date.now()});saveSecurityHistory(h.slice(0,100));renderSecurityResult(r)}
function renderSecurityResult(r){const box=$("securityResult");box.classList.remove("hidden");const cls=r.risk==="high"?"risk-high":r.risk==="medium"?"risk-medium":"risk-low";const list=arr=>arr.length?arr.map(x=>`<li>${esc(x)}</li>`).join(""):"<li>Tidak ada temuan pada kategori ini.</li>";box.innerHTML=`<div class="security-summary ${cls}"><div><span class="pill">HASIL PEMERIKSAAN LOKAL</span><h3>${esc(r.level)}</h3><p>${esc(r.host||"Alamat tidak dikenali")}</p></div><strong>${r.risk==="high"?"!":r.risk==="medium"?"?":"✓"}</strong></div><div class="security-columns"><div class="metric"><small>Indikator risiko</small><b>${r.findings.length+r.warnings.length}</b></div><div class="metric"><small>Domain</small><b class="domain-value">${esc(r.host||"—")}</b></div><div class="metric"><small>Status format</small><b>${r.valid?"Dikenali":"Tidak valid"}</b></div></div><h3 class="security-subhead">Temuan yang perlu diperhatikan</h3><ul class="security-list">${list(r.findings)}</ul><h3 class="security-subhead">Peringatan tambahan</h3><ul class="security-list">${list(r.warnings)}</ul><p class="disclaimer">Pemeriksaan ini hanya menganalisis pola teks URL di perangkat Anda. BABEN tidak memeriksa isi halaman, file unduhan, sertifikat TLS, umur domain, daftar hitam, atau reputasi malware. Jangan membuka tautan mencurigakan hanya untuk mengujinya.</p>`}
function renderSecurityHistory(){const h=getSecurityHistory();$("securityHistoryCount").textContent=`${h.length} pemeriksaan tersimpan`;$('securityHistoryList').innerHTML=h.length?h.map(r=>`<div class="history-row"><div><b>${esc(r.host||r.url)}</b><small>${esc(r.level)} · ${r.checked?new Date(r.checked).toLocaleString("id-ID"):"URL tidak valid"}</small></div><span class="score-tag">${r.risk==="high"?"Tinggi":r.risk==="medium"?"Waspada":"Rendah"}</span></div>`).join(""):'<div class="empty">Belum ada riwayat pemeriksaan URL.</div>'}
$("securityForm").addEventListener("submit",e=>{e.preventDefault();const v=$("scanUrl").value;if(v.trim()){runSecurityCheck(v);$("securityResult").scrollIntoView({behavior:"smooth",block:"start"})}});
$("clearSecurityHistory").addEventListener("click",()=>{if(confirm("Hapus seluruh riwayat pemeriksaan keamanan?")){saveSecurityHistory([]);renderSecurityHistory()}});


// PRODUCT INTELLIGENCE — sumber live hanya aktif jika backend diberi feed/API resmi.
const demoProducts = [
 {id:"demo-1",title:"Botol Minum Termal 1 Liter",platform:"Shopee",category:"Perlengkapan harian",price:69000,sold30d:4200,growth7d:34,reviewCount:860,rating:4.8,competition:78,source:"Simulasi BABEN"},
 {id:"demo-2",title:"Lampu Sensor LED Rechargeable",platform:"TikTok Shop",category:"Rumah tangga",price:52000,sold30d:3100,growth7d:58,reviewCount:430,rating:4.7,competition:54,source:"Simulasi BABEN"},
 {id:"demo-3",title:"Sunscreen Gel SPF 50",platform:"Shopee",category:"Kecantikan",price:48000,sold30d:6800,growth7d:22,reviewCount:2100,rating:4.9,competition:91,source:"Simulasi BABEN"},
 {id:"demo-4",title:"Tas Selempang Mini Unisex",platform:"TikTok Shop",category:"Fashion",price:79000,sold30d:1900,growth7d:41,reviewCount:310,rating:4.6,competition:48,source:"Simulasi BABEN"},
 {id:"demo-5",title:"Chopper Mini Elektrik",platform:"Shopee",category:"Rumah tangga",price:99000,sold30d:2700,growth7d:16,reviewCount:740,rating:4.7,competition:67,source:"Simulasi BABEN"},
 {id:"demo-6",title:"Kabel Data Fast Charging",platform:"TikTok Shop",category:"Elektronik",price:29000,sold30d:5100,growth7d:12,reviewCount:1250,rating:4.8,competition:95,source:"Simulasi BABEN"},
 {id:"demo-7",title:"Rak Organizer Dapur Serbaguna",platform:"Shopee",category:"Rumah tangga",price:61000,sold30d:2300,growth7d:49,reviewCount:520,rating:4.7,competition:52,source:"Simulasi BABEN"},
 {id:"demo-8",title:"Lip Tint Long Lasting",platform:"TikTok Shop",category:"Kecantikan",price:39000,sold30d:5900,growth7d:63,reviewCount:1700,rating:4.8,competition:88,source:"Simulasi BABEN"}
];
let products = [];
let productMode = "belum tersedia";
function productScore(p){
 const growth=Math.max(0,Math.min(100,(Number(p.growth7d)||0)/70*100));
 const sales=Math.max(0,Math.min(100,(Number(p.sold30d)||0)/7000*100));
 const rating=Math.max(0,Math.min(100,((Number(p.rating)||0)/5)*100));
 const competition=100-Math.max(0,Math.min(100,Number(p.competition)||0));
 return Math.round(growth*.35+sales*.25+rating*.20+competition*.20);
}
function productAssessment(p){
 const score=productScore(p),strengths=[],weaknesses=[],solutions=[];
 if(p.growth7d>=35)strengths.push("Pertumbuhan minat mingguan terlihat kuat pada data yang tersedia.");
 if(p.sold30d>=3000)strengths.push("Volume penjualan 30 hari relatif tinggi pada dataset ini.");
 if(p.rating>=4.7)strengths.push("Rating produk tergolong baik.");
 if(p.competition<=60)strengths.push("Persaingan terindikasi lebih longgar dibanding produk lain dalam daftar.");
 if(!strengths.length)strengths.push("Produk dapat diuji sebagai kandidat ceruk atau variasi konten.");
 if(p.competition>=85)weaknesses.push("Persaingan penjual tinggi; perang harga dapat menekan margin.");
 if(p.growth7d<15)weaknesses.push("Pertumbuhan mingguan masih rendah pada data yang tersedia.");
 if(p.rating<4.5)weaknesses.push("Rating belum kuat; periksa keluhan pembeli dan konsistensi kualitas.");
 if(p.sold30d<1000)weaknesses.push("Volume penjualan yang tercatat masih terbatas.");
 if(!weaknesses.length)weaknesses.push("Tetap validasi kualitas, biaya promosi, retur, dan stabilitas permintaan.");
 if(p.competition>=85)solutions.push("Cari diferensiasi bundling, layanan, atau target audiens; jangan hanya bersaing harga.");
 if(p.growth7d<15)solutions.push("Uji konten demonstrasi dan manfaat produk sebelum membeli stok besar.");
 if(p.rating<4.5)solutions.push("Baca ulasan negatif dan minta sampel untuk pemeriksaan kualitas.");
 solutions.push("Hitung biaya produk, komisi, kemasan, iklan, dan retur sebelum menentukan harga jual.");
 solutions.push("Mulai dari stok kecil atau sistem pre-order yang sesuai aturan marketplace.");
 return {score,level:score>=75?"Potensi menarik":score>=55?"Layak diuji":score>=35?"Perlu validasi":"Risiko lebih tinggi",strengths,weaknesses,solutions};
}
function normalizeProduct(p,i){
 return {id:String(p.id||`feed-${i}`),title:String(p.title||p.name||"Produk tanpa nama"),platform:String(p.platform||"Sumber data"),category:String(p.category||"Lainnya"),price:Number(p.price)||0,sold30d:Number(p.sold30d)||0,growth7d:Number(p.growth7d)||0,reviewCount:Number(p.reviewCount)||0,rating:Number(p.rating)||0,competition:Number(p.competition??50),url:typeof p.url==="string"?p.url:"",source:String(p.source||"Feed terhubung"),updatedAt:p.updatedAt||null};
}
async function loadProducts(){
 const status=$("productSourceStatus"),notice=$("productNotice"),grid=$("productGrid");
 status.textContent="Memeriksa feed produk yang dikonfigurasi…";grid.innerHTML='<div class="panel empty">Memuat data produk…</div>';
 try{
  const res=await fetch("/api/products",{headers:{Accept:"application/json"},cache:"no-store"});
  if(!res.ok)throw new Error("Feed belum tersedia");
  const payload=await res.json(),items=Array.isArray(payload)?payload:payload.products;
  if(!Array.isArray(items)||!items.length)throw new Error("Feed belum berisi produk");
  products=items.map(normalizeProduct);productMode="live";
  status.textContent=`Sumber data terhubung · ${products.length} produk · ${payload.updatedAt?"diperbarui "+new Date(payload.updatedAt).toLocaleString("id-ID"):"waktu pembaruan mengikuti sumber"}`;
  notice.textContent="Data berasal dari feed yang dikonfigurasi pemilik aplikasi. Periksa sumber dan waktu pembaruan sebelum mengambil keputusan.";notice.className="product-notice live-notice";
 }catch(err){
  products=demoProducts.map(normalizeProduct);productMode="demo";
  status.textContent="Feed live belum dikonfigurasi · menampilkan dataset simulasi";
  notice.textContent="MODE DEMO — Semua angka produk di bawah ini adalah data simulasi untuk menguji fitur. Bukan data penjualan, tren, atau rekomendasi aktual TikTok Shop/Shopee.";notice.className="product-notice";
 }
 renderProducts();
}
function renderProducts(){
 const q=$("productSearch").value.trim().toLowerCase(),platform=$("productPlatform").value,category=$("productCategory").value,sort=$("productSort").value;
 let list=products.filter(p=>(!q||(p.title+" "+p.category).toLowerCase().includes(q))&&(platform==="all"||p.platform===platform)&&(category==="all"||p.category===category));
 list=list.map(p=>({...p,...productAssessment(p)}));
 list.sort((a,b)=>sort==="growth"?b.growth7d-a.growth7d:sort==="sold"?b.sold30d-a.sold30d:sort==="price"?a.price-b.price:b.score-a.score);
 $("productSummary").innerHTML=`<div class="product-stat"><small>Produk ditemukan</small><b>${list.length}</b></div><div class="product-stat"><small>Mode data</small><b>${productMode==="live"?"Feed live":"Demo"}</b></div><div class="product-stat"><small>Platform</small><b>${new Set(list.map(x=>x.platform)).size}</b></div>`;
 $("productGrid").innerHTML=list.length?list.map(p=>`<article class="panel product-card"><div class="product-card-top"><span class="product-platform">${esc(p.platform)}</span><span class="product-score">${p.score}/100</span></div><h3>${esc(p.title)}</h3><p class="muted tiny">${esc(p.category)}</p><div class="product-numbers"><div><small>Harga</small><b>${p.price?"Rp"+fmt(p.price):"—"}</b></div><div><small>Terjual / 30 hari</small><b>${p.sold30d?fmt(p.sold30d):"—"}</b></div><div><small>Pertumbuhan 7 hari</small><b>${p.growth7d?"+"+p.growth7d+"%":"—"}</b></div></div><div class="product-card-bottom"><span class="product-level">${esc(p.level)}</span><button class="text-btn" data-product-detail="${esc(p.id)}">Analisis produk →</button></div></article>`).join(""):'<div class="panel empty">Tidak ada produk yang cocok dengan filter.</div>';
 document.querySelectorAll("[data-product-detail]").forEach(b=>b.addEventListener("click",()=>showProductDetail(b.dataset.productDetail)));
}
function showProductDetail(id){
 const p=products.find(x=>x.id===id);if(!p)return;const a=productAssessment(p),box=$("productDetail");box.classList.remove("hidden");
 box.innerHTML=`<div class="panel-head"><div><span class="pill">ANALISIS PRODUK BABEN</span><h3 style="margin-top:10px">${esc(p.title)}</h3><p>${esc(p.platform)} · ${esc(p.category)} · ${esc(p.source)}</p></div><div class="score-wrap"><div class="score-circle" style="--score:${a.score}%"><strong>${a.score}</strong></div><div class="score-meta"><b>${a.level}</b><small>Skor potensi / 100</small></div></div></div><div class="product-detail-stats"><div class="metric"><small>Harga terdata</small><b>${p.price?"Rp"+fmt(p.price):"—"}</b></div><div class="metric"><small>Terjual 30 hari</small><b>${p.sold30d?fmt(p.sold30d):"—"}</b></div><div class="metric"><small>Rating / ulasan</small><b>${p.rating?p.rating.toFixed(1)+" / "+fmt(p.reviewCount):"—"}</b></div><div class="metric"><small>Persaingan (indikator)</small><b>${p.competition}/100</b></div></div><div class="product-analysis-columns"><div class="product-insight good"><h4>✓ Kelebihan</h4><ul>${a.strengths.map(x=>`<li>${esc(x)}</li>`).join("")}</ul></div><div class="product-insight bad"><h4>! Kekurangan / risiko</h4><ul>${a.weaknesses.map(x=>`<li>${esc(x)}</li>`).join("")}</ul></div></div><div class="product-insight solution"><h4>Solusi dan langkah berikutnya</h4><ul>${a.solutions.map(x=>`<li>${esc(x)}</li>`).join("")}</ul></div><div class="profit-tool"><h4>Kalkulator estimasi keuntungan</h4><div class="field-grid"><div><label for="costPrice">Modal per produk (Rp)</label><input id="costPrice" type="number" min="0" value="${Math.round(p.price*.55)}"></div><div><label for="sellPrice">Harga jual (Rp)</label><input id="sellPrice" type="number" min="0" value="${p.price}"></div><div><label for="extraCost">Biaya lain / unit (Rp)</label><input id="extraCost" type="number" min="0" value="5000"></div><div><label for="feeRate">Biaya platform / transaksi (%)</label><input id="feeRate" type="number" min="0" max="100" step="0.1" value="8"></div></div><div class="profit-result" id="profitResult">Isi biaya untuk melihat estimasi margin.</div></div>${p.url?`<p class="tiny"><a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">Buka halaman produk sumber ↗</a></p>`:""}<p class="disclaimer">Skor menggunakan pertumbuhan, volume penjualan, rating, dan indikator persaingan yang disediakan sumber. Jika data kosong atau simulasi, hasil bukan bukti tren pasar. BABEN tidak menjamin penjualan maupun keuntungan.</p>`;
 ["costPrice","sellPrice","extraCost","feeRate"].forEach(k=>$(k).addEventListener("input",calcProfit));calcProfit();box.scrollIntoView({behavior:"smooth",block:"start"});
}
function calcProfit(){if(!$("profitResult"))return;const cost=Number($("costPrice").value)||0,sell=Number($("sellPrice").value)||0,extra=Number($("extraCost").value)||0,fee=Math.max(0,Math.min(100,Number($("feeRate").value)||0)),profit=sell-cost-extra-sell*fee/100,margin=sell?profit/sell*100:0;$("profitResult").innerHTML=`<b>${profit>=0?"Estimasi laba":"Estimasi rugi"}: ${profit<0?"-":""}Rp${fmt(Math.abs(Math.round(profit)))}</b><span>Margin bersih estimasi ${margin.toFixed(1)}% per unit</span><small>Belum termasuk pajak, iklan, subsidi ongkir, retur, dan biaya lain yang belum dimasukkan.</small>`;}
["productSearch","productPlatform","productCategory","productSort"].forEach(id=>$(id).addEventListener(id==="productSearch"?"input":"change",renderProducts));
$("refreshProducts").addEventListener("click",loadProducts);

renderDashboard();
loadProducts();
