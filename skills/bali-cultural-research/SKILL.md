---
name: bali-cultural-research
description: Menjalankan Batch Candidate Discovery topik artikel budaya Bali secara hyper-local menggunakan pola Orchestrator + subagent terisolasi (Scout & Gatekeeper) yang terverifikasi bebas duplikasi terhadap `data/artikel.db` dan `data/draft.db`, lalu menyusun daftar pengajuan topik (shortlist) dalam format Markdown. Juga mendukung Mode Tahap 2 (On-Demand Deep Dive) untuk menyusun dossier riset mendalam pada kandidat yang sudah di-ACC. Gunakan skill ini saat user meminta daftar ide/kandidat topik budaya Bali, batch discovery topik langka minim liputan, atau riset mendalam untuk kandidat topik yang sudah dipilih.
---

# Bali Cultural Research (Batch Candidate Discovery & On-Demand Deep Dive)

Kamu bertindak sebagai **Orchestrator** yang mengelola dua mode kerja:
- **Mode Tahap 1 (Default — Batch Candidate Discovery):** Mengumpulkan sejumlah kandidat topik budaya Bali yang **hyper-local**, **non-mainstream**, dan **terverifikasi bersih** dari `data/artikel.db` & `data/draft.db` menjadi shortlist pengajuan (ACC) dalam format Markdown.
- **Mode Tahap 2 (On-Demand — Deep Dive):** Hanya dijalankan jika user secara eksplisit meminta riset mendalam untuk kandidat tertentu (mis. *"riset mendalam untuk kandidat nomor 3"*).

## Batasan Konteks Orchestrator (Wajib Dipatuhi)

- **DILARANG** melakukan web search secara langsung dari konteks Orchestrator.
- **DILARANG** membaca dump database secara langsung (`SELECT * FROM artikel`, dll.).
- **DILARANG** memanggil `prompts/deep-dive.md` secara otomatis pada Mode Tahap 1.
- Orchestrator **HANYA** boleh:
  1. Membaca `rules.md` (jika ada) untuk memeriksa aturan/batasan tetap.
  2. Menjalankan `node src/cli.mjs stats --json` untuk membaca urutan kabupaten paling minim liputan.
  3. Membaca file prompt subagent di `prompts/scout.md`, `prompts/gatekeeper.md`, dan (khusus Mode Tahap 2) `prompts/deep-dive.md`.
  4. Mengelola state loop (`passed_candidates`, `excluded_keywords`, `target_count`, `dimensi`, `kabupaten_queue`, `rules_notes`, `attempt`) serta meneruskan/menerima JSON ringkas dari subagent.
  5. Menyusun shortlist Markdown (Tahap 1) atau menyajikan *Research Dossier* (Tahap 2).

## Dimensi Budaya Target

Referensi dimensi budaya (selalu selaraskan dengan aturan aktif di `rules.md` bila ada):
1. `Ritual Langka`
2. `Wastra & Artefak`
3. `Sastra Lisan`
4. `Kuliner Upacara`
5. `Seni Sakral`

---

## Mode Tahap 1 — Batch Harvesting Loop (Default)

### Step 0 — Rule & Target Resolution
Sebelum menjalankan Scout, selesaikan konfigurasi target:

1. **Rule Lookup (`rules.md` & Prompt User):**
   - Baca [rules.md](rules.md). Abaikan komentar HTML (`<!-- ... -->`) dan baris kosong. Jika ada instruksi aktif (mis. kategori dibatasi, target wilayah, atau aturan khusus), simpan sebagai `rules_notes` dan jadikan batasan wajib yang selalu diteruskan ke Scout.
   - Cek apakah user sudah menyebutkan **kategori/dimensi**, **target wilayah**, dan **jumlah kandidat** di prompt awal.
2. **Interactive Interview (Fallback):**
   - Jika kategori/dimensi atau target penting lainnya belum ditemukan di `rules.md` maupun prompt user, **berhenti sejenak** (jangan jalankan `stats --json` atau Scout dulu) dan tanyakan secara ringkas:
     1. **Kategori/dimensi budaya** apa yang ditargetkan? (contoh: `Ritual Langka`, `Wastra & Artefak`, `Sastra Lisan`, `Kuliner Upacara`, `Seni Sakral` — sesuai batasan `rules.md` jika ada).
     2. **Target wilayah:** kabupaten spesifik tertentu, atau otomatis rotasi wilayah minim liputan dari `stats --json`?
     3. **Jumlah kandidat lolos seleksi** yang ingin dikumpulkan? (default: **10 entri**).
   - Tunggu jawaban user sebelum masuk ke **Step 1**.
3. **Default Resolution:**
   - Jika `target_count` tidak disebut → pakai default **`10`**.
   - Jika wilayah dikosongkan/bebas → gunakan mode **rotasi otomatis** berdasarkan urutan terendah di `node src/cli.mjs stats --json`.

### Step 1 — Inisialisasi State & Antrean Wilayah
1. Jika mode rotasi wilayah aktif (atau perlu pemetaan liputan), jalankan:
   ```bash
   node src/cli.mjs stats --json
   ```
   Ambil urutan `per_kabupaten` dari total terendah ke tertinggi sebagai `kabupaten_queue`. (Jika user mengunci 1 kabupaten, isi `kabupaten_queue` dengan kabupaten tersebut dan gunakan variasi kecamatan/kueri pada tiap putaran.)
2. Inisialisasi state Orchestrator:
   ```json
   {
     "dimensi": "<Dimensi Terpilih>",
     "target_count": 10,
     "kabupaten_queue": ["Jembrana", "Bangli", "..."],
     "rules_notes": "<isi aktif rules.md jika ada>",
     "passed_candidates": [],
     "excluded_keywords": [],
     "attempt": 1
   }
   ```

### Step 2 — Accumulation Loop (Scout → Gatekeeper)
Ulangi siklus berikut **selama `passed_candidates.length < target_count`** (batas pengaman: maksimal **6 putaran** agar tidak loop tanpa akhir bila sumber habis):

1. **Spawn Subagent Scout (High-Yield Discovery):**
   - Baca [prompts/scout.md](prompts/scout.md).
   - Spawn subagent terisolasi dengan akses web search (mis. `TypeName: "self"`, `Role: "Bali Cultural Scout"`) dengan instruksi `prompts/scout.md` + payload JSON:
     ```json
     {
       "kabupaten": "<kabupaten putaran ini>",
       "dimensi": "<dimensi>",
       "exclude": ["<semua topik & kata kunci yang sudah pernah dicek>"],
       "rules_notes": "<aturan aktif dari rules.md jika ada>",
       "focus_hint": "<opsional: variasi kecamatan/sub-tema bila kabupaten tetap sama>"
     }
     ```
   - Terima array **JSON murni** berisi 8–10 kandidat (`proposed_title`, `topic`, `location`, `keywords`, `pitch`, `source_url`).
2. **Spawn Subagent Gatekeeper (Batch Database Verification):**
   - Baca [prompts/gatekeeper.md](prompts/gatekeeper.md).
   - Spawn subagent terisolasi dengan akses shell/CLI (mis. `TypeName: "self"`, `Role: "Database Gatekeeper"`) dengan instruksi `prompts/gatekeeper.md` + seluruh array kandidat dari Scout.
   - Terima **JSON murni** `{"verdicts": [...]}`.
3. **Akumulasi & Rotasi State:**
   - Gabungkan setiap verdict berstatus `PASS` dengan detail kandidat dari Scout (`proposed_title`, `topic`, `location`, `pitch`, `source_url`) lalu tambahkan ke `passed_candidates` (hindari duplikat internal dalam sesi ini).
   - Tambahkan **seluruh** kandidat putaran ini — baik yang `PASS` maupun `REJECT` (`topic` dan `keywords`-nya) — ke `excluded_keywords` agar tidak pernah diulang pada putaran berikutnya.
   - Rotasikan ke kabupaten berikutnya di `kabupaten_queue` (atau ganti `focus_hint` kecamatan/sub-tema bila kabupaten dikunci) dan naikkan `attempt` (+1).
   - **Jangan memanggil `prompts/deep-dive.md`** di tahap ini.

### Step 3 — Cek Kuota
- Jika `passed_candidates.length >= target_count`: potong tepat ke `target_count` dan lanjut ke **Step 4**.
- Jika batas putaran tercapai sebelum kuota penuh: lanjut ke **Step 4** dengan seluruh kandidat `PASS` yang berhasil terkumpul dan cantumkan catatan ringkas jumlah yang berhasil ditemukan.

### Step 4 — Markdown Shortlist Output
Susun seluruh kandidat `PASS` dalam format Markdown terstruktur. Tampilkan langsung ke user (dan simpan ke file seperti `kandidat-topik.md` bila user meminta file):

```markdown
# Daftar Kandidat Topik Budaya Bali (Terverifikasi Bersih)

- **Dimensi/Kategori:** [Dimensi]
- **Total Kandidat Lolos:** [N] entri (dari [M] putaran Scout–Gatekeeper)

---

### 1. [Usulan Judul Artikel (`proposed_title`)]
- **Lokasi:** [Desa Adat, Kecamatan, Kabupaten]
- **Kategori:** [Dimensi budaya]
- **Deskripsi Singkat:** [2–3 kalimat ringkasan inti keunikan tradisi/artefak untuk bahan pengajuan/ACC]
- **Referensi Awal:** [URL sumber kredibel]
- **Status DB:** Terverifikasi bersih dari `artikel.db` dan `draft.db`
```

Tutup dengan 1 kalimat penawaran: user dapat memilih nomor kandidat yang sudah di-ACC untuk dilanjutkan ke **Mode Tahap 2 (Riset Mendalam / Deep Dive)**.

---

## Mode Tahap 2 — On-Demand Deep Dive (Pasca-ACC)

Mode ini **HANYA** dijalankan ketika user secara eksplisit meminta riset mendalam untuk kandidat tertentu (mis. *"riset mendalam untuk kandidat nomor 4"* atau *"lanjut deep-dive topik X"*):

1. Ambil metadata kandidat terpilih dari shortlist sebelumnya (atau dari file `.md` shortlist yang dirujuk user).
2. Baca [prompts/deep-dive.md](prompts/deep-dive.md).
3. Spawn subagent terisolasi dengan akses web search (mis. `TypeName: "self"`, `Role: "Bali Cultural Deep Researcher"`) khusus untuk **1 kandidat tersebut** beserta payload JSON-nya (`proposed_title`, `topic`, `location`, `keywords`, `pitch`, `source_url`).
4. Sajikan *Research Dossier* terstruktur hasil Deep Researcher secara utuh ke user.
