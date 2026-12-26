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
`dibuat`, `totalArtikel`, `denganTitikLokasi`, `tanpaTitikLokasi`. Ringkasan lengkap ada di
[`web/README.md`](web/README.md).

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

## Aturan yang dipakai

- **Inkremental**: listing urut tanggal terbaru; halaman yang seluruh kartunya sudah ada → berhenti. `--full` menyisir semua halaman tapi artikel yang sudah tersimpan tidak difetch ulang (hanya halaman listing yang dibaca).
- **Fetch ringan**: berhenti setelah `post-summary` + author + tanggal utuh (±75 KB), bukan 7 MB penuh.
