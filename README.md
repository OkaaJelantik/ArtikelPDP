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
penulis, tanggal, lokasi, url` ditambah field nullable `titikLokasi` dan `region` (diisi tiket
peta/geocoding), plus `dibuat`, `totalArtikel`, `denganTitikLokasi`, `tanpaTitikLokasi`.
Ringkasan lengkap ada di [`web/README.md`](web/README.md).

## Aturan yang dipakai

- **Inkremental**: listing urut tanggal terbaru; halaman yang seluruh kartunya sudah ada → berhenti. `--full` menyisir semua halaman tapi artikel yang sudah tersimpan tidak difetch ulang (hanya halaman listing yang dibaca).
- **Fetch ringan**: berhenti setelah `post-summary` + author + tanggal utuh (±75 KB), bukan 7 MB penuh.
