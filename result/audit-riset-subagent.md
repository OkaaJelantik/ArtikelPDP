# Audit Temuan Riset Subagent — Artikel Arca Bawi Siati Keramas

Dokumen ini mengaudit laporan dari tiga subagent riset terhadap `Artikel/IdeaList.md`, norma verifikasi faktual, guardrail editorial, larangan pengisian `[GAP]`, dan gaya penulisan `budayabali.com`.

---

## 1. Pemeriksaan Duplikasi Topik
- **`data/artikel.db` & `data/draft.db`:** 0 hasil untuk topik *Arca Bawi Siati* maupun *Pura Besakih Keramas*.
- **Situs `budayabali.com` (sitemap & pencarian):** 0 artikel tentang *Arca Bawi Siati* atau *Pura Besakih Keramas* (dua artikel yang memuat kata "Keramas" membahas *Pura Kawitan Keramas* di Desa Sidan dan *Dalem Agung Sri Nararya Kreshna Kepakisan*, topik berbeda).
- **Keputusan Audit:** **LOLOS.** Topik aman ditulis dan bebas duplikasi.

---

## 2. Audit Klaim Faktual, Koreksi Konflik, & Guardrail

### A. Idea 1 — Desa Keramas, Pura Besakih Keramas, & Status Cagar Budaya
| Klaim / Temuan | Status Audit | Keputusan Pemakaian di Draft |
|---|---|---|
| Desa Keramas (Blahbatuh, Gianyar) berada di kawasan dataran rendah hingga pesisir selatan (Selat Badung, ±70 mdpl, ±3,5 km dari Kota Gianyar) dan merupakan kawasan kaya tinggalan prasejarah. | **Terverifikasi** (BPS / profil wilayah, *PELITA II*, Saputra 2015) | **Dipakai** untuk paragraf orientasi pembuka (Desa → Pura → Artefak), disederhanakan tanpa angka birokratis berlebihan. |
| Pura Besakih Keramas (Banjar Lebah, Desa Keramas) masuk pendataan, pemetaan udara, dan pemantauan rutin program Cagar Budaya (CB/ODCB) oleh BPK Wilayah XV (Bali–NTB) dalam Kegiatan Pemantauan & Evaluasi Cagar Budaya Kec. Blahbatuh Tahun 2025 di portal Manajemen Aset Digital (MAD) Kementerian Kebudayaan RI, dalam klaster Pering–Keramas bersama Pura Panti Keramas, Pura Kebo Edan Keramas, Pura Dalem Sekah, dll. | **Terverifikasi Penuh** (aset MAD Kemenbud `196641`, `196642`, `196645`, `196649`, `196652`) | **Dipakai** dengan bahasa jurnalistik mengalir (tanpa mencantumkan kode internal aset seperti `20260100060` atau istilah teknis drone/UTM/GCP). |
| Status hukum CB/ODCB & UU No. 11 Tahun 2010: tidak ada nomor SK Penetapan khusus Pura Besakih Keramas yang ditemukan; dokumen MAD `196641` mencatatnya sebagai CB/ODCB dalam penghimpunan data menuju pengkajian & penetapan. Pasal 31 ayat (5) UU No. 11 Tahun 2010 menjamin ODCB tetap dilindungi dan diperlakukan setara Cagar Budaya selama proses pengkajian. | **Terverifikasi Penuh** (JDIH BPK & MAD Kemenbud) | **Dipakai** secara halus untuk menegaskan perlindungan hukum tanpa mengklaim nomor SK Penetapan spesifik (**Guardrail terpenuhi**). |
| SK Bupati Bangli No. 430.05/1233/2022 (30 Des 2022) tentang Pura Penataran Keramas (Kel. Kawan, Bangli) merujuk Pura Besakih Keramas (Gianyar) sebagai pembanding arkeologis karena persamaan ciri arca primitifnya, meski secara genealogis warga Keramas di Bangli menyatakan tidak diketahui hubungannya dengan Desa Keramas Gianyar. | **Terverifikasi Penuh** (PDF JDIH Kab. Bangli) | **Dipakai** dengan penegasan pembeda agar pembaca tidak menyamakan Pura Besakih Keramas (Gianyar) dengan Pura Penataran Keramas (Bangli) maupun Pura Agung Besakih (Karangasem). |

### B. Idea 2 — Provenance Non-GAP & Etimologi
| Klaim / Temuan | Status Audit | Keputusan Pemakaian di Draft |
|---|---|---|
| **KONFLIK ATRIBUSI `IdeaList.md`:** `IdeaList.md` menyebut temuan **22 arca kuno (50–75 cm)** di tembok keliling Pura Besakih Keramas tercatat dalam laporan PELITA II (**I Made Sutaba**). Hasil verifikasi sumber primer (*PELITA II*, Puslit Arkenas 1985, hlm. 32–33) membuktikan tim Situs Keramas (1978–1979) dipimpin **Drs. Purusa Mahaviranata** (Balai Arkeologi Denpasar), **bukan I Made Sutaba**. Selanjutnya dalam makalah PIA II (1980:6, dikutip Widia dkk. 1990/1991:12–13), **Purusa Mahawiranata** mencatat jumlah keseluruhan arca menjadi **34 buah** berbahan **batu andesit** (tinggi rata-rata 40–50 cm) yang kini ditempatkan dalam sebuah pelinggih. | **Koreksi Wajib** | **Diperbaiki di draft:** Sebut laporan survei arkeologi era PELITA II (oleh tim Balai Arkeologi Denpasar pimpinan Purusa Mahaviranata) mencatat 22 arca sederhana setinggi 50–75 cm di bagian tembok keliling pura saat penggalian fondasi, yang dalam pendataan lanjutan tercatat seluruhnya berjumlah 34 arca batu andesit. Nama I Made Sutaba dipakai secara akurat pada kerangka *living megalithic tradition* di Bali. |
| **Koreksi Register Bahasa `bawi`:** *Kamus Bali–Indonesia* Edisi ke-3 (2016, hlm. 79) mengklasifikasikan *bawi* sebagai ragam *alus mider* (`Ami`), bukan *alus singgih* (`Asi`), dibanding bentuk biasa *céléng*. | **Terverifikasi + Koreksi Halus** | **Dipakai:** Tulis sebagai ragam bahasa Bali *alus* (*alus mider*) yang menunjukkan penghormatan sakral terhadap *sungsungan* (objek pemujaan yang dijunjung warga). |
| **Akar Kata `siat` vs `siati`:** Kata *siat* dalam *Kamus Bali–Indonesia* berarti "perang", sedangkan bentukan *siati* tidak tercatat sebagai lema kamus baku Bali modern (bahasa Bali umumnya memakai akhiran `-in`, sementara `-i` bercorak Jawa Kuna/sastra). | **Parsial / Hati-hati** | **Dipakai sebatas kata dasar:** Jelaskan bahwa secara leksikal *siat* bermakna perang atau pertarungan, **tanpa** menebak atau memaksakan arti bentukan *Siati* (**tetap `[GAP DRAFT]`**). |

### C. Idea 3 — Makna Simbolis Wujud Babi
| Klaim / Temuan | Status Audit | Keputusan Pemakaian di Draft |
|---|---|---|
| Konsep *living megalithic tradition* di Bali (I Made Sutaba, 1998; Soejono, 1977; Prasetyo, 2015): tradisi batu besar/arca leluhur di Bali tidak berhenti sebagai monumen mati, melainkan terus hidup dalam sistem pura Hindu Bali sebagai penghormatan roh leluhur. | **Terverifikasi Penuh** | **Dipakai** sebagai kerangka penjelasan kosmologis, dengan bahasa naratif mengalir. |
| Catatan Saputra (2015) menyatakan arca sederhana di Pura Besakih Keramas berfungsi sebagai penghormatan arwah nenek moyang dan menhirnya melambangkan kesuburan/Dewi Pertiwi, serta secara eksplisit menyebut *Arca binatang Bawi Siati* sebagai lambang penghormatan kepada **Dewi Pertiwi** dan **Dewa Wisnu**. | **Terverifikasi** | **Dipakai** sesuai inti `IdeaList.md`. |
| Kajian teologi *Waraha Awatara* (Kariarta & Marselinawati, 2024; *Kakawin Bhomantaka*) tentang pertemuan Dewa Wisnu berwujud babi hutan dan Dewi Pertiwi/Basundari sebagai simbol penyatuan air dan tanah yang melahirkan kesuburan. | **Terverifikasi Kontekstual** | **Dipakai ringan sebagai latar Hindu Bali** (tanpa mengklaim secara langsung bahwa teologi *Bhomantaka* itu adalah tuturan lokal pengempon Keramas — beri jarak redaksional yang jujur). |
| **DITOLAK / WASPADA:** Klaim bahwa *Arca Bawi Siati* adalah "penolak bala" dari ringkasan mesin pencari. Dalam Saputra (2015), keterangan arca penolak bala di depan pintu masuk merujuk pada arca perempuan dan kera di **Pura Sekah**, bukan *Arca Bawi Siati*. | **Ditolak (Mencegah salah atribusi & kebocoran GAP)** | **Tidak dipakai** untuk Bawi Siati. Soal apakah krama Keramas memaknai Bawi Siati sebagai penolak bala atau terkait kisah subak tetap masuk ke **`[GAP DRAFT]`**. |

### D. Idea 4 & Idea 5 — Etika Sakral Pura & Jejaring Megalitik Desa Keramas
| Klaim / Temuan | Status Audit | Keputusan Pemakaian di Draft |
|---|---|---|
| Tata krama kesucian pura Bali (*sungsungan*, *melinggih*, *pelinggih*/*stana*, larangan masuk saat *cuntaka*/*sebel* terutama di *Utama Mandala*, peran *pengempon* dan *pemangku* berdasar *Lontar Krama Pura* & PHDI). | **Terverifikasi Penuh** | **Dipakai** sebagai pengantar Idea 4 dengan penjelasan istilah Bali yang ramah pembaca umum. |
| Sebaran megalitik Desa Keramas: menhir & arca di Pura Besakih Keramas; dua arca di *Pura Pasek Ngukuhin* (Saputra 2015 — catatan peta BPK juga mencatat *Pura Puseh Ngukuhin*); arca perempuan, kera, dan *bhatara-bhatari* di *Pura Sekah* (nama resmi di peta BPK: *Pura Dalem Sekah*); lumpang batu di *Sedaan Purwa* (hanya tercatat di Saputra 2015, ejaan lazim Bali *Sedahan*); serta penemuan sarkofagus sejak 1975 saat penggalian fondasi Balai Desa Keramas (diteliti P3N Jakarta 1976, Soejono–Mahaviranata 1977–1979, hingga temuan Subak Abang 2009 dan Subak Amping 2018 yang mencatat total 16 sarkofagus asal Keramas). | **Terverifikasi dengan Catatan Variasi Nama** | **Dipakai dengan presisi:** Sebut variasi nama secara luwes (mis. *Pura Dalem Sekah* yang juga disebut *Pura Sekah* dalam kajian arkeologi, *Pura Pasek Ngukuhin*, temuan lumpang batu di kawasan yang disebut *Sedaan Purwa* dalam kajian arkeologi setempat, serta sarkofagus di area Balai Desa hingga subak-subak Keramas), sekaligus menjelaskan perbedaan *living monument* (arca di pura) vs *dead monument* (sarkofagus). |

---

## 3. Audit Zero `[GAP]` Leakage & Peran Kak Mangku Sunia
- **Zero `[GAP]` Leakage:** Seluruh 6 klaster `[GAP]` di `IdeaList.md`—(1) makna spesifik *Siati* versi pengempon, (2) riwayat penemuan awal & proses penempatan Arca Bawi Siati di pelinggih, (3) pemaknaan penolak bala & kisah subak/pertanian lokal, (4) jadwal *piodalan*, jenis *banten* khusus/pantangan babi, tata cara penyucian, & perawatan harian, (5) kaitan ritual antar-situs megalitik Keramas, dan (6) seluruh Idea 6 (`[FULL GAP]`)—**tidak ada satu pun yang diisi atau direka-reka**. Semuanya dirangkum sebagai `[GAP DRAFT: <Ide Pokok Paragraf>]`.
- **Integrasi Kak Mangku Sunia:**
  - Pembuka artikel murni membangun orientasi **Desa Keramas → Pura Besakih Keramas → Arca Bawi Siati**.
  - Sosok **Kak Mangku Sunia** (*Kak* dari kata *Pekak*, panggilan hormat untuk kakek dalam bahasa Bali) baru muncul secara alami pada paragraf peralihan sesudah orientasi situs, sebagai pemangku yang menjaga keseharian pura dan menyimpan tuturan lokal, lalu hadir berulang di ruang `[GAP DRAFT]` sebagai benang merah sudut pandang orang ketiga—tanpa kalimat kaku seperti *"pemegang otoritas spiritual harian"*.

---

## 4. Catatan Adaptasi Bahasa Menuju Draft Final
- Hapus seluruh kode dokumen birokratis (`196645`, `430.05/1233/2022` boleh disebut ringan bila relevan atau cukup disebut "Keputusan Bupati Bangli tahun 2022" agar tetap mengalir—tetap patuh menyebutkan rujukan lintas kabupaten secara akurat; dalam draft, menyebut *"SK Bupati Bangli tahun 2022 tentang penetapan cagar budaya Pura Penataran Keramas di Bangli"* atau nomor resminya sekali secara natural masih wajar seperti gaya *Pura Dalem Tamblingan* yang menyebut angka prasasti). Kita bisa menyebut nomor SK Bupati Bangli secara ringkas agar bobot buktinya terasa tanpa membuatnya terasa seperti surat dinas.
- Hilangkan seluruh subjudul (`##`), bullet list, bold di tengah teks, foto placeholder, daftar pustaka, dan tanda em-dash (`—`) agar naskah bersih dan siap diaudit kata demi kata oleh user.
