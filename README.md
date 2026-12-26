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
node src/cli.mjs init                        # siapkan DB Artikel
node src/cli.mjs cats
```

## Aturan yang dipakai

- **Inkremental**: listing urut tanggal terbaru; halaman yang seluruh kartunya sudah ada → berhenti. `--full` menyisir semua halaman tapi artikel yang sudah tersimpan tidak difetch ulang (hanya halaman listing yang dibaca).
- **Fetch ringan**: berhenti setelah `post-summary` + author + tanggal utuh (±75 KB), bukan 7 MB penuh.
