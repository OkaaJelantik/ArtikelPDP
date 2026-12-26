---
name: brief-wawancara
description: Menyusun brief dan panduan wawancara narasumber artikel budaya Bali yang komprehensif namun ringkas, padat, dan siap pakai di lapangan berdasarkan TeknikWawancara.md serta best practices jurnalistik-etnografi. Mencakup riset konteks ringan, rekomendasi 1–2 narasumber utama, template pesan WA/chat, etika & batasan sakral, glosarium istilah lokal, alur pertanyaan bertahap dengan skenario probing, shot-list foto orisinal, dan checklist lapangan. Gunakan skill ini setiap kali user meminta dibuatkan draft/panduan/brief wawancara, daftar pertanyaan wawancara, persiapan menemui narasumber, atau pemetaan narasumber untuk topik budaya Bali — bahkan jika user hanya menyebut satu topik singkat seperti "Gong Luang" atau "Tradisi Mekotek".
---

# Brief & Panduan Wawancara Budaya Bali

Skill ini membantu menyusun **Interview Brief** yang komprehensif secara cakupan namun tetap **ringkas, padat, dan mudah dipindai (*scannable*)** untuk dibawa ke lapangan (lewat HP atau cetak).

> **Referensi Teknik:** Sebelum menyusun brief di Tahap 2, baca [references/panduan-teknik.md](references/panduan-teknik.md) agar seluruh pertanyaan, probing, etika, komunikasi, dan dokumentasi foto mematuhi standar wawancara budaya Bali.

---

## Workflow 3 Tahap (Hybrid 2-Tahap Adaptif)

### Tahap 1 — Riset Ringan & Clarity Gate

Setiap kali user memberikan topik, judul, atau bahan artikel:

1. **Riset Konteks Ringan (Langsung, Tanpa Subagent):**
   - Jika user melampirkan file/dossier/catatan lokal, baca terlebih dahulu.
   - Jalankan **1–3 kueri `search_web` cepat** secukupnya untuk memahami:
     - Gambaran dasar objek/tradisi & lokasi spesifiknya (desa adat, kecamatan, kabupaten).
     - Fakta umum yang **tidak perlu ditanyakan lagi** ke narasumber (agar pewawancara tidak datang kosong).
     - Istilah lokal Bali penting yang berkaitan dengan topik.
     - Peran adat/tokoh/lembaga yang paling otoritatif untuk diwawancarai.
2. **Pemetaan Narasumber Ringkas:**
   - Petakan **1–2 rekomendasi narasumber paling utama** beserta alasan singkat mengapa mereka paling tepat (dan fokus informasi yang digali dari masing-masing). Jika nama tokoh/lembaga nyata ditemukan valid dari sumber kredibel, boleh dicantumkan sebagai referensi; **jangan pernah mengarang nama**.
3. **Evaluasi Clarity Gate (Routing Adaptif):**
   - **Langsung ke Tahap 2** jika input user sudah spesifik (objek/tradisi + lokasi/angle jelas, dan target narasumber sudah jelas atau hanya punya 1–2 pilihan alami yang tidak ambigu).
   - **Berhenti sejenak untuk konfirmasi cepat** jika topik masih terlalu luas (mis. hanya nama tradisi umum tanpa desa/angle spesifik) atau ada beberapa pilihan peran narasumber yang arah wawancaranya sangat berbeda. Sajikan:
     - Ringkasan konteks singkat (2–3 kalimat).
     - **1–2 rekomendasi narasumber utama** + alasan singkat.
     - 1 pertanyaan konfirmasi singkat: narasumber/lokasi/sudut mana yang ingin dikunci untuk brief final.
   - Begitu user mengonfirmasi → lanjut ke **Tahap 2**.

---

### Tahap 2 — Penyusunan Brief Wawancara (Komprehensif tapi Brief)

Baca [references/panduan-teknik.md](references/panduan-teknik.md), lalu susun dokumen brief dengan prinsip penulisan berikut:
- **Ringkas & Scannable:** Gunakan bullet pendek, tabel ringkas, dan teks tebal untuk kata kunci agar mudah dibaca cepat saat wawancara berlangsung. Hindari paragraf panjang.
- **Spesifik ke Topik:** Semua pertanyaan, skenario probing, etika, glosarium, dan shot-list harus **disesuaikan langsung dengan konteks topik**, bukan teks template generik.
- **Pertanyaan Terbuka & Bebas Fakta Dasar:** Utamakan kata tanya *bagaimana, mengapa, apa maknanya, apa yang berubah, apa yang tetap dipertahankan*. Hindari pertanyaan ya/tidak, pertanyaan sensasional/provokatif, atau pertanyaan dasar yang jawabannya sudah ditemukan di Tahap 1.

Gunakan struktur 8 bagian berikut secara konsisten:

```markdown
# Brief Wawancara: [Nama Topik / Judul Artikel]

- **Lokasi Target:** [Desa Adat / Kecamatan / Kabupaten]
- **Estimasi Durasi:** 30–45 menit
- **Tujuan Utama:** [1 kalimat tegas informasi inti yang ingin digali]

---

## 1. Ringkasan Konteks (Bekal Sebelum Bertemu)
- **Yang sudah diketahui (jangan ditanyakan lagi sebagai pertanyaan dasar):**
  - [2–4 poin fakta dasar dari riset ringan]
- **Celah informasi yang ingin digali di lapangan:**
  - [2–3 poin spesifik: makna, proses detail, versi lokal, perubahan, atau cerita manusia]

## 2. Target Narasumber Utama (1–2 Rekomendasi)
1. **[Peran/Jabatan — mis. Pemangku / Bendesa Adat / Maestro + nama/lembaga bila ada]**
   - **Alasan:** [1 kalimat singkat mengapa paling tepat]
   - **Fokus Galian:** [Informasi spesifik yang paling tepat ditanyakan ke narasumber ini]
2. *(Opsional jika perlu 2)* **[Peran/Jabatan]**
   - **Alasan:** [1 kalimat singkat]
   - **Fokus Galian:** [Informasi spesifik]

## 3. Template Pesan WA / Chat (Siap Copy-Paste)
**A. Janji Temu (Jangan kirim daftar pertanyaan di chat awal):**
> [Draft pesan sopan yang sudah diisi konteks topik & estimasi 30–45 menit]

**B. Ucapan Terima Kasih (Pasca-Wawancara):**
> [Draft pesan singkat pasca-wawancara + izin klarifikasi bila perlu]

## 4. Etika, Tata Krama & Batasan Sakral
- **Pakaian & Sikap:** [Sesuai lokasi: pura/griya/banjar/rumah; hadir 10–15 menit lebih awal]
- **Skrip Izin Rekam & Foto:** [1–2 kalimat natural untuk meminta izin rekam suara & foto]
- **Batasan Sensitif/Sakral:** [Hal spesifik pada topik ini yang perlu ditanyakan dulu: *"Apakah bagian ini boleh dijelaskan/difoto untuk publik?"*]

## 5. Glosarium Awal Istilah Bali (Konfirmasi Ejaan & Arti)
| Istilah | Dugaan Arti / Konteks Awal | Catatan Konfirmasi Lapangan |
|---|---|---|
| `[Istilah 1]` | [Arti singkat dari riset] | Cek ejaan & arti spesifik di lokasi |
| `[Istilah 2]` | [Arti singkat dari riset] | Cek ejaan & konteks penggunaan |

## 6. Alur Pertanyaan Bertahap & Skenario Probing
*(Gunakan sebagai kompas percakapan — biarkan narasumber bicara 80%, dengarkan aktif, jangan dibaca seperti kuesioner.)*

### A. Pembukaan & Pemanasan (5 menit)
- [1 kalimat skrip pembuka singkat]
- [2 pertanyaan mudah untuk mencairkan suasana]

### B. Pertanyaan Inti Terbuka + Skenario Probing (20–25 menit)
1. **[Pertanyaan terbuka 1 — proses/sejarah/keunikan spesifik topik]**
   - *Probing:* Jika narasumber menyebut [jawaban umum/indikasi X] → gali: *"[pertanyaan lanjutan konkret]"*
2. **[Pertanyaan terbuka 2 — makna simbol/perlengkapan/pantangan]**
   - *Probing:* Jika narasumber menyebut [indikasi Y] → gali: *"[pertanyaan lanjutan konkret]"*
3. **[Pertanyaan terbuka 3 — perubahan vs hal yang dipertahankan / miskonsepsi umum]**
   - *Probing:* Jika narasumber menyebut ada perubahan → gali: *"Bagian apa yang berubah, sejak kapan, dan mana yang pantang diubah?"*
*(Tambah hingga 4–5 pertanyaan inti paling tajam sesuai kebutuhan topik.)*

### C. Cerita Personal & Detail Hidup (5 menit)
- [2 pertanyaan untuk menggali pengalaman pribadi, momen berkesan, atau suasana khas]

### D. Klarifikasi Istilah, Sumber Versi & Penutup Emas (5–10 menit)
- **Cek Sumber Versi:** *"Apakah cerita/aturan tersebut memiliki sumber tertulis (lontar/awig-awig/catatan), atau diwariskan secara lisan turun-temurun?"* *(Catat jika ada perbedaan versi; jangan memaksakan satu versi.)*
- **Rujukan bila tidak tahu:** *"Baik, tidak apa-apa. Menurut Bapak/Ibu, siapa yang lebih tepat kami tanyai mengenai bagian tersebut?"*
- **Konfirmasi Data:** Ulangi ringkas nama, tanggal, tahapan, dan ejaan istilah penting.
- **Pertanyaan Emas:** *"Apakah ada hal penting yang belum kami tanyakan, tetapi menurut Bapak/Ibu seharusnya diketahui pembaca?"* / *"Jika pembaca hanya mengingat satu hal dari artikel ini, apa yang Bapak/Ibu ingin mereka pahami?"*
- **Penutup:** Ucapkan terima kasih tulus & minta izin menghubungi kembali jika ada klarifikasi.

## 7. Shot-List Foto Orisinal (Ambil Sendiri di Lapangan)
- [ ] **Wide / Konteks Lokasi:** [Objek/lokasi spesifik topik]
- [ ] **Proses / Aktivitas:** [Momen/tahapan spesifik yang relevan]
- [ ] **Detail / Artefak Kunci:** [Perlengkapan, simbol, bahan, atau ornamen spesifik]
- [ ] **Potret Narasumber:** [Narasumber di latar yang relevan — wajib izin dulu]
*(Ambil beberapa variasi tiap bidikan, catat bahan caption, dan hormati larangan foto di area/benda sakral.)*

## 8. Checklist Lapangan Singkat
- **Pra-Wawancara:** [ ] Baterai & memori perekam/HP aman  [ ] Alat tulis cadangan  [ ] Pakaian sesuai tata krama lokasi  [ ] Hadir 10–15 menit lebih awal
- **Pasca-Wawancara:** [ ] Simpan & *backup* rekaman + foto dengan nama file jelas  [ ] Tulis catatan penting segera  [ ] Tandai kutipan langsung (jangan ubah makna; gunakan parafrasa untuk inti jawaban)  [ ] Kirim pesan terima kasih
```

---

### Tahap 3 — Penyimpanan Output & Cek Ketersediaan Skill `docx`

1. **Simpan File Markdown Siap Cetak:**
   - Simpan brief final ke `result/wawancara-<slug-topik>.md` (gunakan slug huruf kecil dipisah tanda hubung, mis. `result/wawancara-gong-luang-tangkas.md`).
2. **Cek Ketersediaan Skill `docx`:**
   - Periksa apakah skill `docx` tersedia di workspace (mis. folder `.agents/skills/docx` atau daftar skill aktif di sesi).
   - **Jika skill `docx` tersedia:** Tawarkan (atau langsung jalankan bila user meminta dokumen Word) konversi file brief ke format `.docx` menggunakan skill `docx`.
   - **Jika skill `docx` belum tersedia:** Cukup pertahankan output dalam format Markdown bersih di `result/wawancara-<slug-topik>.md` (sudah terstruktur rapi agar siap dikonversi ke `.docx` kapan saja nanti).
3. **Respon di Chat:**
   - Tampilkan ringkasan singkat (target narasumber, jumlah pertanyaan inti, catatan etika penting) beserta tautan klik ke file `result/wawancara-<slug-topik>.md`.
