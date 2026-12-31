# ArtikelPDP — artikel budayabali.com (locale ID) → 1 file SQLite

Artikel hasil crawl `budayabali.com/id` yang sudah publish menjadi satu-satunya sumber data, disimpan di `data/artikel.db`:

```sql
artikel(id, kategori, judul, ringkasan, penulis, tanggal, status, sumber, url, kunci, diperbarui, lokasi)
artikel_fts(judul, lokasi, ringkasan)  -- FTS5 trigram, auto-sync via trigger
```

## Pakai

```bash
node src/cli.mjs crawl                       # inkremental ke data/artikel.db
node src/cli.mjs crawl --full                # sweep arsip penuh ke data/artikel.db
node src/cli.mjs topik --q tamblingan --limit 10
node src/cli.mjs topik --kategori Pura --limit 20
node src/cli.mjs stats                       # agregasi jumlah Artikel per lokasi/kabupaten
node src/cli.mjs verify                      # buang Artikel yang sudah tidak publik
node src/cli.mjs report
node src/cli.mjs export                      # out/topik.json + out/topik.md
node src/cli.mjs geocode                     # isi cache geocoding data/geocoding/lokasi.json (Nominatim, ≥1 dtk/req)
node src/cli.mjs geocode --refresh           # minta ulang ke Nominatim; entri "sumber":"manual" tetap dipertahankan
node src/cli.mjs export-web                  # web/src/data/artikel.json (data web statis)
node src/cli.mjs init                        # siapkan DB Artikel
node src/cli.mjs cats
```

## Web Katalog

Aplikasi web statis (Vite + React + TypeScript + Tailwind + shadcn/ui) ada di `web/` dan memuat
`web/src/data/artikel.json` saat build (ADR-0002). Alurnya: crawl lokal → ekspor → commit → push
`main` → Vercel redeploy. Tidak ada database atau panggilan jaringan saat build.
Katalog mendukung Area pada tiga Level Area (desa/kecamatan/kabupaten), Mode Sebaran
(`?mode=sebaran`, gradasi warna per Region), dan Panel Info dengan tab Recent/Statistik; detail
perilaku dan kontrak URL ada di [`web/README.md`](web/README.md).

```bash
npm run export:web      # node src/cli.mjs export-web → web/src/data/artikel.json
npm run web:dev         # dev server Vite di web/
npm run web:build       # tsc -b && vite build → web/dist
npm run web:test        # Vitest + jsdom (Seam 2: Katalog)
npm run typecheck       # tsc -b untuk web/
npm test                # node:test root (Seam 1: ekspor) + test web
```

Data web (`web/src/data/artikel.json`) berisi field Artikel `id, kategori, judul, ringkasan,
penulis, tanggal, lokasi, url` ditambah field nullable `titikLokasi` dan `region`, plus
`dibuat`, `diperbarui`, `totalArtikel`, `denganTitikLokasi`, `tanpaTitikLokasi`. `diperbarui`
adalah waktu database Artikel terakhir diperbarui (ISO 8601 UTC) dari timestamp
`artikel.diperbarui` terbaru, dengan fallback ke `dibuat` bila tidak ada yang valid. Label
**Last Updated** tampil sebagai chip di baris chip peta (bersama kelompok chip Level Area, chip
Mode Sebaran, dan informasi lain) yang menampilkan `diperbarui` (fallback `dibuat`) sebagai
`<time dateTime>` terformat `id-ID` di zona `Asia/Makassar`, dan disembunyikan bila keduanya tidak
valid.
Ringkasan lengkap ada di [`web/README.md`](web/README.md).

### Aturan desain

- Token tema "Lontar & Peta" ada di `web/src/index.css` (basalt, ivory, parchment, terra,
  terra-dark, terra-light, segara, map-*, serta token `sidebar-*` termasuk `sidebar-brand*` untuk
  Panel Navigasi).
- **Panel Navigasi** (panel kiri desktop yang collapsed ikon-saja selebar 56px dan top bar
  ponsel) memakai palet `sidebar-*` senada **Panel Daftar** (ivory): latar `ivory`, teks
  `basalt`, teks sekunder `ink-muted`, aksen `terra`/`terra-dark`/`parchment`/putih, dan emblem
  brand coklat (token `sidebar-brand*`) yang non-interaktif — bukan tautan/tombol dan tidak bisa
  diklik; teks brand "Katalog Budaya Bali" di top bar ponsel tetap memakai `sidebar-foreground`
  (`basalt`), bukan coklat. Hanya item "Artikel" yang menjadi link navigasi. Kontras teks dan
  item aktif memenuhi WCAG AA (≥ 4.5:1), sedangkan emblem/separator/cincin fokus memenuhi ≥ 3:1;
  ring brand dekoratif hanya diuji keterbacaannya terhadap latar ivory (≥ 1.2:1).
- **Panel Daftar**, peta, dan komponen lain tidak memakai palet `sidebar-*` dan tidak berubah
  warnanya. Kontras palet diuji di `web/src/lib/tema-navigasi.test.ts`; detail aturan ada di
  [`web/README.md`](web/README.md).

## Publikasi ke Vercel

Web statis di-deploy dari repo yang sama. Root repo berisi pipeline Node (`src/`, `scripts/`,
`data/`) dan subfolder `web/` berisi Vite+React. Konfigurasi build ada di `vercel.json`:
Root Directory proyek = root repo, framework "Other" (`"framework": null`), install
`npm --prefix web ci --include=dev`, build `npm --prefix web run build`, output `web/dist`.
Dipilih konfigurasi di root (bukan Root Directory `web`) agar satu proyek Vercel memegang
seluruh repo, alur `npm --prefix web ...` sama dengan skrip lokal, dan tidak perlu mengubah
setelan dashboard; `.vercelignore` membuang `data/`, `src/`, `scripts/`, `test/`, `docs/`,
`prototypes/`, `node_modules/` dari unggahan build. Yang dibutuhkan build hanya root
`package.json`, `web/package*.json`, `web/src`, `web/public`, `web/index.html`, serta config
Vite/TS. Tidak ada rewrite SPA: aplikasi memakai query string di root.

Situs produksi: <https://artikelpdp.vercel.app> — proyek Vercel `artikelpdp`
(`Okaa's projects`), terhubung ke GitHub `OkaaJelantik/ArtikelPDP` dengan branch produksi
`main`.

Alur publikasi (tanpa database hosted, kredensial runtime, atau scheduler):

```bash
node src/cli.mjs crawl                 # 1. crawl lokal → data/artikel.db
node src/cli.mjs stats                 # 2. lihat Artikel yang belum punya lokasi
#    lengkapi metadata Lokasi lewat skill `isi-lokasi` (atau edit manual DB)
node src/cli.mjs geocode               # 3. isi cache data/geocoding/lokasi.json (sekali, izinkan Nominatim)
#    review entri status "ambigu" di cache; ubah ke "ok" + titik {lat,lng} + sumber "manual" bila perlu
node src/cli.mjs export-web            # 4. tulis web/src/data/artikel.json (dengan titikLokasi + region)
npm test && npm run typecheck && npm run web:build   # 5. pastikan semua lulus
#    opsional: npm run web:preview lalu cek http://localhost:4173
git add data/artikel.db data/geocoding/lokasi.json web/src/data/artikel.json
git commit -m "<pesan>"                # 6. commit data (tambah web/public/batas-wilayah bila dibangun ulang)
git push origin main                   # 7. push ke main → Vercel redeploy otomatis
```

`vercel.json` dan `.vercelignore` ikut di-commit. Build Vercel tidak menjalankan crawl,
geocode, atau akses DB: `export-web` hanya dijalankan lokal dan `web/src/data/artikel.json`
serta `web/public/batas-wilayah/` sudah berupa file statis yang di-commit. Setiap push ke
`main` memicu build & deploy produksi. Versi Node mengikuti `engines` di root `package.json`
(`>=22.12.0`, syarat Vite 8).

Proyek `artikelpdp` sudah tertaut ke GitHub repo ini. Langkah berikut hanya bila proyek
Vercel dibuat ulang dari nol (setelah `vercel login`):

```bash
vercel login                         # sekali, interaktif di browser
vercel link --yes                    # tautkan root repo ke proyek Vercel (buat proyek bila belum ada)
vercel git connect                   # hubungkan proyek ke GitHub, branch produksi main
git push origin main                 # atau vercel deploy --prod untuk deploy manual pertama
```

Alternatif tanpa CLI: impor repo dari dashboard Vercel (Add New → Project), biarkan Root
Directory di root repo, dan jangan menimpa Install/Build/Output karena `vercel.json` sudah
mengaturnya; koneksi Git yang dibuat saat impor langsung mengaktifkan deploy otomatis dari
`main`.

Verifikasi setelah push/deploy: buka URL produksi, pastikan katalog termuat, `/?area=51.04.02.2007`
menampilkan Area, dan aset `batas-wilayah/index.json` + file `5104.geojson` dapat diambil
(mis. `curl -sI <url>/batas-wilayah/index.json`), serta atribusi OCHA/BPS dan OpenStreetMap
tampil di peta.

Atribusi yang wajib tampil: "Batas wilayah: OCHA/BPS — HDX COD-AB Indonesia (Admin 4),
CC BY 3.0 IGO" dan "© OpenStreetMap contributors" (kontrol atribusi Leaflet di desktop dan
ponsel, ditambah catatan footer panel peta di desktop; di ponsel catatan footer disembunyikan
agar peta lega, tetapi atribusi Leaflet tetap tampil). Saat Panel Info mengambang terbuka di
desktop, atribusi kanan Leaflet dan catatan footer kiri disisihkan selebar panel; di ponsel
Panel Info berupa bottom sheet sehingga tidak ada reservasi kanan yang mendorong atribusi keluar
layar.

## Titik Lokasi, Region, dan peta

- **Geocoding**: `node src/cli.mjs geocode` memanggil Nominatim
  (https://nominatim.openstreetmap.org/search, `format=jsonv2`, `limit=5`, `countrycodes=id`,
  User-Agent jelas) berurutan dengan jeda ≥1 detik dan menyimpan hasilnya ke
  `data/geocoding/lokasi.json` (di-commit). Cache hit tidak memanggil jaringan; ekspor
  (`export-web`) tidak pernah memanggil Nominatim. Nilai `Lokasi` dipetakan ke `status`:
  `ok` (satu desa/kelurahan jelas dalam kabupaten yang disebut), `ambigu` (perlu review manual:
  hanya nama kabupaten/kota seperti "Tabanan"/"Denpasar", nama desa ganda dalam satu kabupaten
  seperti "Kukuh, Tabanan", atau kandidat pulau + kecamatan), dan `gagal` (tidak ditemukan,
  "Bali (Umum)", atau di luar Bali seperti "Jawa Timur"). Hanya `status: "ok"` yang menghasilkan
  `titikLokasi`; `ambigu`/`gagal`/null/"Bali (Umum)"/luar Bali tidak punya Titik Lokasi.
  Review manual: edit entri di cache (mis. ubah ke `"status": "ok"` + `titik: {lat,lng}` dan
  `"sumber": "manual"`); `--refresh` tidak menimpa entri manual.
  Hasil review manual 13 nilai ambigu: **9 kabupaten-only** (Badung, Bangli, Buleleng,
  Denpasar, Gianyar, Jembrana, Karangasem, Klungkung, Tabanan), **3 desa ganda**
  (Baturiti, Beraban, Kukuh — masing-masing ditulis "…, Tabanan"), dan **1 pulau+kecamatan**
  ("Nusa Penida, Klungkung"). Semuanya diputuskan tetap tanpa Titik Lokasi/Region karena
  metadata tidak cukup menentukan satu desa/kelurahan; entri cache-nya tidak diubah.
- **Batas wilayah**: 716 desa/kelurahan Bali dari HDX COD-AB Indonesia Admin 4 (OCHA/BPS,
  CC BY 3.0 IGO), disederhanakan dengan mapshaper (`10%`, `keep-shapes`) dan dipecah menjadi
  9 file per kabupaten/kota di `web/public/batas-wilayah/` (total ±1,1 MB, 44–219 KB per file)
  plus `index.json`. Kode dan nama resmi mengikuti daftar kode Kemendagri (kepmendagri 2025);
  geometri HDX. Peta memuat file per kabupaten hanya saat bbox-nya masuk viewport, bukan satu
  file besar. Regenerasi: lihat komentar di `scripts/bangun-batas-wilayah.mjs` (butuh file HDX
  `bali_admin4.geojson` dan daftar kode `wilayah.sql`; jalankan
  `node scripts/bangun-batas-wilayah.mjs --hdx <file> --kode <wilayah.sql>`).
- **Ekspor**: `region = { kode, nama }` diisi lewat point-in-polygon `titikLokasi` terhadap
  poligon desa/kelurahan; `kode` berformat Kemendagri bertitik (mis. `51.04.02.2007`), `nama`
  nama desa/kelurahan. Artikel tanpa Titik Lokasi atau Titik Lokasi di luar poligon Bali punya
  `region: null`.
- **Atribusi**: peta menampilkan "Batas wilayah: OCHA/BPS — HDX COD-AB Indonesia (Admin 4),
  CC BY 3.0 IGO" dan "© OpenStreetMap contributors" pada kontrol atribusi Leaflet dan catatan
  di footer panel peta. Data geocoding berasal dari Nominatim/OpenStreetMap (ODbL).
- **Hover Region & Label Region**: saat kursor mouse di atas sebuah Region (perangkat sentuh tidak
  memicu hover), Region pada level Area aktif (desa/kecamatan/kabupaten) mendapat highlight halus
  (fill gelap transparan tipis + stroke lebih tegas) dan muncul **Label Region** yang mengikuti
  kursor berisi nama wilayah sesuai level serta jumlah Artikel di cakupan itu yang cocok dengan
  filter kategori + pencarian aktif (Area aktif tidak
  memfilter angka; Region tanpa Artikel cocok menampilkan `0 Artikel`; angka ikut berubah saat
  filter berubah tanpa harus keluar-masuk hover). Area aktif tetap terakota saat di-hover ketika
  Panel Daftar terbuka; saat panel tertutup Area aktif kembali ke gaya normal tetapi hover tetap
  tampil. Highlight dan Label Region hilang saat kursor keluar Region/peta, peta digeser/di-zoom,
  Panel Daftar dibuka/ditutup, atau lapisan kabupaten dimuat ulang. Logika gaya ada di fungsi murni
  `web/src/lib/gaya-region.ts`; Label Region adalah komponen React presentasional
  `web/src/components/LabelRegion.tsx`, bukan tooltip bawaan Leaflet.
- **Klik/tap Region & pemusatan peta**: setiap klik/tap polygon Region menggerakkan peta dengan
  animasi sehingga centroid luas Region (bukan tengah bbox) berada di tengah area peta yang
  terlihat. Memilih Region sebagai Area baru (atau menggantikan Area lain) sekaligus menaikkan zoom
  secara ringan: naik maksimal 2 level dari zoom saat ini, dibatasi ceiling zoom 12, tidak pernah
  zoom out, dan tidak berubah bila zoom saat ini sudah di atas ceiling — pan dan zoom terjadi dalam
  satu animasi. Klik/tap Region aktif untuk melepas Area tetap memusatkan peta pada level zoom yang
  sama. Pemilihan/penggantian/penghapusan Area, Badge Area, tombol "Semua Bali", dan state URL tetap
  berjalan seperti biasa. Di ponsel saat bottom sheet Panel Daftar terbuka, pusat mengacu pada area
  peta yang terlihat di atas sheet (wadah peta di ponsel sudah disisihkan di atas sheet oleh
  padding `main` di `Katalog`). Centroid dihitung lewat `web/src/lib/centroid.ts`; target zoom saat
  klik lewat fungsi murni `targetZoomKlikRegion` di `web/src/lib/zoom-region.ts`.
- **Escape melepas Area & kembali ke seluruh Bali**: menekan `Escape` melepas Area aktif lewat
  jalur yang sama dengan tombol "Hapus Area" (parameter `area` hilang dari URL; kategori,
  pencarian, mode, sort, dan parameter lain dipertahankan) lalu mengembalikan peta ke tampilan
  seluruh Bali dengan `fitBounds` yang sama seperti tombol "Semua Bali", juga saat tidak ada Area
  aktif. Shortcut diabaikan saat fokus berada di input/pencarian/textarea/select/contenteditable.
  Di ponsel, bila bottom sheet Panel Info terbuka `Escape` menutupnya; bila bottom sheet Panel
  Daftar terbuka `Escape` menutup sheet itu (Area tetap aktif). Kedua bottom sheet saling
  eksklusif; saat semuanya tertutup `Escape` melepas Area.
  Katalog meneruskan sinyal reset tampilan lewat prop adapter `sinyalTampilkanSemuaBali` ke
  `AreaPeta`/`PetaBali`.

## Aturan yang dipakai

- **Inkremental**: listing urut tanggal terbaru; halaman yang seluruh kartunya sudah ada → berhenti. `--full` menyisir semua halaman tapi artikel yang sudah tersimpan tidak difetch ulang (hanya halaman listing yang dibaca).
- **Fetch ringan**: berhenti setelah `post-summary` + author + tanggal utuh (±75 KB), bukan 7 MB penuh.
