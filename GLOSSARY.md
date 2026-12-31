# ArtikelPDP

Konteks data artikel budaya Bali dari budayabali.com yang disajikan sebagai katalog web dengan eksplorasi area di peta.

## Language

**Artikel**:
Entri budaya Bali yang sudah terbit di budayabali.com dan menjadi satu-satunya unit data yang disimpan serta ditampilkan.
_Avoid_: Post, konten, entri draft

**Lokasi**:
Metadata daerah asal Artikel berupa nama tempat, misalnya "Tamblingan, Buleleng". Nilai "Bali (Umum)" berarti Artikel tidak menunjuk daerah spesifik.
_Avoid_: Alamat, wilayah

**Titik Lokasi**:
Koordinat hasil geocoding dari Lokasi yang dipakai untuk menentukan apakah sebuah Artikel berada di dalam Area.
_Avoid_: Pin, marker

**Area**:
Wilayah administratif yang sedang dipilih pengguna di peta pada salah satu Level Area; satu-satunya cara memfilter Artikel berdasarkan geografi. Area mencakup semua Region yang berada di dalamnya. Hanya satu Area yang aktif pada satu waktu.
_Avoid_: Pin, kotak, marker

**Level Area**:
Tingkat wilayah untuk memilih Area: Desa (satu Region), Kecamatan (gabungan Region dalam satu kecamatan), atau Kabupaten (gabungan Region dalam satu kabupaten/kota).
_Avoid_: Zoom, level peta

**Region**:
Wilayah administratif Bali level desa/kelurahan yang batasnya digambar di peta dan bisa diklik untuk menjadi Area pada level Desa.
_Avoid_: Daerah, kabupaten

**Tanpa Region**:
Artikel tersaring yang tidak memiliki Region, misalnya karena Lokasinya "Bali (Umum)", berada di luar Bali, atau tidak memiliki Titik Lokasi. Artikel Tanpa Region dihitung terpisah di kartu Statistik.
_Avoid_: Tanpa lokasi, tidak berlokasi, luar area

**Katalog**:
Tampilan daftar Artikel yang bisa difilter, diurutkan, dan dicari, berdampingan dengan peta.
_Avoid_: Sidebar, katalog hotel

**Panel Daftar**:
Panel berisi kartu-kartu Artikel. Saat panel ini ditutup, Area disembunyikan dan digantikan badge hitungan.
_Avoid_: Sidebar

**Badge Area**:
Label di tengah Area yang menampilkan jumlah Artikel yang lolos filter aktif di Area tersebut saat Panel Daftar ditutup. Badge bisa diklik untuk membuka kembali Panel Daftar dan menampilkan Area.
_Avoid_: Pin, label harga

**Label Region**:
Keterangan kontekstual yang muncul saat kursor berada di atas sebuah Region di peta, menampilkan nama wilayah sesuai Level Area aktif (desa/kecamatan/kabupaten) dan jumlah Artikel di cakupan itu yang cocok dengan filter kategori + pencarian aktif (Area aktif tidak memengaruhi angka; cakupan tanpa Artikel cocok menampilkan `0 Artikel`) tanpa mengubah Area aktif. Hanya wilayah yang sedang di-hover yang diberi label dan highlight cakupannya.
_Avoid_: Legend, tooltip, label peta

**Mode Sebaran**:
Mode tampilan peta yang mewarnai setiap Region menurut jumlah Artikel yang cocok dengan filter kategori + pencarian aktif, diagregasi sesuai Level Area aktif. Sebaran selalu mencakup seluruh Bali; Area aktif tidak membatasi warna. Mode ini bisa dinyalakan/dimatikan dan disimpan di URL.
_Avoid_: Heatmap, choropleth, peta panas

**Panel Info**:
Panel mengambang di kanan peta berisi dua kartu mengambang terpisah dengan jarak, Recent dan Statistik, yang isinya mengikuti filter kategori + pencarian + Area aktif. Panel bisa dibuka/ditutup lewat ikon di pojok kanan atas peta dan diciutkan lewat tombol chevron di kartu Recent; di layar sempit panel tampil sebagai bottom sheet berisi kedua kartu terpisah.
_Avoid_: Sidebar, statistik panel

**Recent**:
Kartu di Panel Info yang menampilkan maksimal dua Artikel terbaru berdasarkan tanggal terbit dari kumpulan Artikel yang sedang tersaring.
_Avoid_: Terbaru, latest

**Statistik**:
Kartu di Panel Info yang menampilkan jumlah Artikel tersaring: total, sebaran per kategori, sebaran per kabupaten, dan Artikel Tanpa Region yang dihitung terpisah.
_Avoid_: Statistic, ringkasan
