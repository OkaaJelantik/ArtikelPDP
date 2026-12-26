---
name: isi-lokasi
description: Mengisi metadata kolom `lokasi` (asal/daerah topik) secara inkremental untuk entri di `data/artikel.db` dan `data/draft.db` yang belum punya lokasi (`WHERE lokasi IS NULL`). Gunakan skill ini saat ada entri baru hasil scraping/sync, atau saat user meminta melengkapi, mengisi, atau mengecek metadata lokasi database artikel/draft.
---

# Isi Metadata Lokasi (Inkremental)

Skill ringkas untuk mengisi kolom `lokasi` pada tabel `artikel` (`data/artikel.db`) dan `draft` (`data/draft.db`) **hanya untuk baris yang masih kosong (`lokasi IS NULL`)**.

## Aturan Utama

1. **Inkremental ketat:** Selalu filter `WHERE lokasi IS NULL`. Jangan baca ulang atau menimpa baris yang sudah memiliki nilai `lokasi` kecuali user secara eksplisit meminta overwrite.
2. **Jangan biarkan tetap `NULL`:** Setiap baris yang sudah diproses wajib mendapat nilai (pakai `Bali (Umum)` jika topik tidak terikat satu wilayah spesifik), supaya run berikutnya tidak mengulang baris yang sama.
3. **Hemat tool call:** Tentukan lokasi dari `judul` + `ringkasan` + pengetahuan geografi Bali terlebih dulu. Hanya lakukan pencarian web bila nama tempat/pura/desa spesifik tidak yakin kabupatennya.

## Standar Nilai `lokasi`

| Kondisi | Format | Contoh |
|---|---|---|
| Spesifik desa/pura/tempat di Bali | `<Tempat/Desa>, <Kabupaten>` | `Canggu, Badung`, `Tamblingan, Buleleng`, `Tenganan, Karangasem` |
| Hanya jelas kabupaten/kota | `<Kabupaten>` | `Gianyar`, `Denpasar`, `Tabanan` |
| Umum se-Bali (Usadha umum, mitologi, tradisi lintas daerah) | `Bali (Umum)` | `Bali (Umum)` |
| Di luar Bali | `<Wilayah>, <Provinsi/Negara>` | `Lombok, NTB`, `Jawa Timur` |

9 Kabupaten/Kota kanonik di Bali: `Badung`, `Bangli`, `Buleleng`, `Denpasar`, `Gianyar`, `Jembrana`, `Karangasem`, `Klungkung`, `Tabanan`.

## Workflow (4 Langkah)

### 1. Cek Sisa Baris Kosong

```bash
sqlite3 data/artikel.db "SELECT COUNT(*) FROM artikel WHERE lokasi IS NULL;"
sqlite3 data/draft.db "SELECT COUNT(*) FROM draft WHERE lokasi IS NULL;"
```

Jika keduanya `0`, langsung lapor ke user bahwa semua entri sudah memiliki `lokasi` dan berhenti.

### 2. Ambil Batch Ringkas (`WHERE lokasi IS NULL`)

Ambil secukupnya per batch (50–100 baris) agar konteks tetap ringan:

```bash
# artikel.db
sqlite3 -json data/artikel.db "SELECT id, kategori, judul, substr(ringkasan, 1, 250) AS ringkasan FROM artikel WHERE lokasi IS NULL ORDER BY id ASC LIMIT 100;"

# draft.db
sqlite3 -json data/draft.db "SELECT id, kategori, judul FROM draft WHERE lokasi IS NULL ORDER BY id ASC LIMIT 100;"
```

### 3. Klasifikasi Lokasi

- Baca `judul` dan `ringkasan` per baris.
- Petakan ke format standar di atas.
- Jika hanya beberapa entri yang ambigu (nama pura/desa kurang dikenal), kelompokkan dan cari secukupnya via web search sebelum menulis ke DB.

### 4. Batch Update dalam 1 Transaksi

Update sekaligus dalam satu transaksi dengan parameterized query (Node built-in `node:sqlite`, tanpa dependency tambahan dan aman dari tanda kutip):

```bash
node -e '
import { DatabaseSync } from "node:sqlite";
const db = new DatabaseSync("data/artikel.db"); // atau data/draft.db
const table = "artikel"; // atau "draft"
const rows = [
  // [id, "Lokasi"]
];
const stmt = db.prepare(`UPDATE ${table} SET lokasi = ? WHERE id = ? AND lokasi IS NULL`);
db.exec("BEGIN");
for (const [id, lokasi] of rows) stmt.run(lokasi, id);
db.exec("COMMIT");
console.log("updated:", rows.length);
'
```

Ulangi langkah 2–4 sampai target batch / seluruh `lokasi IS NULL` selesai.

## Format Laporan Akhir

Tutup dengan ringkasan singkat:
- Jumlah baris terupdate di `data/artikel.db` dan `data/draft.db`
- Sisa baris `lokasi IS NULL` di masing-masing DB
- Daftar singkat (jika ada) entri yang masih ragu / perlu konfirmasi user
