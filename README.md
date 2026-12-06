# BABEN 2.0 — Video + Product Intelligence + Security Scanner

Aplikasi web berbahasa Indonesia untuk analisis metrik video, pemeringkatan peluang produk, kalkulator estimasi laba, dan pemeriksaan awal pola URL mencurigakan.

## Menjalankan paling mudah

**Mode demo tanpa instalasi:**
1. Ekstrak ZIP.
2. Buka folder `baben`.
3. Buka `index.html` dengan browser modern.
4. Pilih menu **Product Intelligence** untuk melihat radar produk contoh.

Dalam mode ini BABEN memakai dataset simulasi. Angka penjualan, pertumbuhan, rating, dan persaingan bukan data pasar langsung dari TikTok Shop atau Shopee.

## Menjalankan server lokal (Node.js 18+)

```bash
node server.js
```

Buka `http://localhost:8000`. Tanpa feed yang dikonfigurasi, endpoint `/api/products` memberi status belum tersedia dan aplikasi otomatis menampilkan dataset demo.

## Integrasi sumber data produk

BABEN tidak melakukan scraping halaman marketplace dan tidak melewati login, CAPTCHA, atau pembatasan akses. Untuk data aktual, siapkan feed JSON dari API resmi/mitra/penyedia data yang memang Anda berhak gunakan. Jangan gunakan endpoint privat atau data hasil scraping yang melanggar ketentuan platform.

1. Salin `.env.example` menjadi `.env` (file `.env` tidak otomatis dibaca Node; masukkan variabel ke environment hosting/server).
2. Atur `BABEN_PRODUCT_FEED_URL` ke URL HTTPS feed yang Anda kuasai.
3. Jika penyedia mensyaratkan token, atur `BABEN_PRODUCT_FEED_TOKEN` di environment server. Token tidak dikirim ke browser.
4. Jalankan server dengan environment tersebut.

Contoh format respons feed:

```json
{
  "updatedAt": "2026-12-06T10:00:00Z",
  "products": [
    {
      "id": "sku-001",
      "title": "Nama produk",
      "platform": "Shopee",
      "category": "Rumah tangga",
      "price": 50000,
      "sold30d": 1200,
      "growth7d": 20,
      "reviewCount": 100,
      "rating": 4.7,
      "competition": 50,
      "url": "https://contoh-sumber-produk.com/item"
    }
  ]
}
```

Semua nilai kuantitatif harus berasal dari sumber feed. `sold30d` berarti unit terjual 30 hari; `growth7d` adalah pertumbuhan persen tujuh hari; `competition` adalah indikator persaingan 0–100 yang disediakan feed. Jika penyedia tidak menyediakan suatu metrik, isi 0/kosong dan jangan menganggapnya sebagai pengukuran aktual.

## Fitur

- Dashboard ringkasan analisis video.
- Analisis video manual TikTok dan Shopee Video, engagement/share rate, skor heuristik, kelebihan/saran, dan riwayat lokal.
- **Product Intelligence:** pencarian otomatis dari feed terkonfigurasi, filter platform/kategori/kata kunci, pengurutan berdasarkan skor/pertumbuhan/penjualan/harga, penilaian kelebihan-kekurangan-solusi, serta kalkulator margin.
- Mode demo dengan label yang terlihat agar data contoh tidak disalahartikan sebagai tren pasar aktual.
- Security Scanner: pemeriksaan heuristik format URL dan pola mencurigakan secara lokal.

## Cara kerja skor produk

Skor heuristik BABEN menggunakan bobot: pertumbuhan 7 hari 35%, volume terjual 30 hari 25%, rating 20%, dan indikator persaingan 20% (persaingan lebih rendah mendapat nilai lebih baik). Skor bukan skor resmi marketplace, bukan jaminan produk viral, dan kualitasnya bergantung pada kelengkapan, definisi, serta kebaruan feed.

## Batasan penting

- Belum ada koneksi API resmi TikTok Shop/Shopee yang disediakan otomatis. Pengguna perlu memiliki akses dan izin ke API/feed.
- Skor dan analisis adalah alat bantu penyaringan, bukan rekomendasi pembelian stok atau jaminan keuntungan.
- Kalkulator laba belum otomatis mengetahui komisi marketplace, pajak, ongkir, iklan, retur, atau biaya lain kecuali dimasukkan pengguna.
- Security Scanner hanya memeriksa teks URL secara lokal; tidak memeriksa malware, reputasi domain, isi situs, atau daftar hitam. Hasil rendah bukan jaminan aman.
- Riwayat lama disimpan di localStorage perangkat/browser. Menghapus data browser dapat menghapus riwayat.

## Struktur

- `index.html` — halaman dan navigasi.
- `style.css` — desain responsif.
- `app.js` — logika analisis video, produk, kalkulator laba, dan scanner.
- `server.js` — server statis Node.js dan proxy feed produk opsional.
- `.env.example` — contoh nama variabel konfigurasi.


## BABEN 2.1 — Video URL Analyzer

Halaman Analisis Video sekarang menyediakan kolom URL TikTok/Shopee. Tombol **Ambil data video** memanggil endpoint backend `/api/video`. Jika penyedia data belum diatur, aplikasi menampilkan pesan yang jelas dan pengguna tetap dapat mengisi metrik secara manual.

Untuk mengaktifkan pengambilan otomatis, atur `BABEN_VIDEO_LOOKUP_URL` dan opsional `BABEN_VIDEO_LOOKUP_TOKEN` pada environment server. Endpoint penyedia harus berupa HTTPS, menerima parameter query `url`, dan mengembalikan JSON dengan `views`, `likes`, `comments`, dan `shares`; properti opsional: `title`, `platform`, `duration`, `retention`, `source`. Gunakan hanya API/feed resmi atau penyedia data yang penggunaannya Anda izinkan. Tidak ada scraping login, bypass CAPTCHA, atau jaminan semua URL dapat dibaca.

Hasil analisis video kini juga memisahkan kelebihan, kekurangan, dan solusi berdasarkan metrik yang tersedia.


## BABEN 2.1.1 — Perbaikan tautan pendek Shopee
- Menambahkan domain pendek resmi yang digunakan untuk berbagi tautan Shopee: `id.shp.ee` ke daftar domain yang dikenali pada pemeriksaan URL frontend dan backend.
- Tautan pendek diteruskan ke penyedia API video yang dikonfigurasi. Penyedia tersebut harus mampu mengikuti/mengurai tautan pendek dan menentukan apakah tujuan akhirnya video atau produk.
- Penerimaan domain tidak berarti statistik otomatis sudah aktif. Jika `BABEN_VIDEO_LOOKUP_URL` belum dikonfigurasi, BABEN tetap menampilkan pemberitahuan dan input statistik manual tetap tersedia.
- Jika tautan mengarah ke halaman produk, bukan video, tautan itu tidak dapat dipakai sebagai URL video analyzer; gunakan modul Product Intelligence atau tautan video Shopee Video.
