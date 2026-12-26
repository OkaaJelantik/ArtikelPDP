# Web publik statis di Vercel

Web katalog bersifat publik dan read-only, sehingga data Artikel diekspor menjadi file statis saat build dan di-deploy ke Vercel, bukan dibaca dari database hosted saat runtime. Artikel baru muncul setelah crawl lokal, ekspor ulang, dan redeploy. Kami memilih ini agar tidak ada kredensial database atau scheduler yang perlu diurus; kalau nanti butuh artikel baru tampil tanpa redeploy, keputusan ini perlu ditinjau ulang.
