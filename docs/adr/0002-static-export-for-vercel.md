# Web publik statis di Vercel

Web katalog bersifat publik dan read-only, sehingga data Artikel diekspor secara lokal menjadi file statis yang di-commit dan ikut build, lalu di-deploy ke Vercel, bukan dibaca dari database hosted saat runtime. Build Vercel tidak memanggil `export-web`; Artikel baru muncul setelah crawl lokal, ekspor ulang, commit, dan redeploy. Kami memilih ini agar tidak ada kredensial database atau scheduler yang perlu diurus; kalau nanti butuh artikel baru tampil tanpa redeploy, keputusan ini perlu ditinjau ulang.
