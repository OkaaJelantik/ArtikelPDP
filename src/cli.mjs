#!/usr/bin/env node
import { openDb, countMissingLokasi, toFtsQuery } from './lib/db.mjs';
import { crawl, discoverCategories } from './lib/scrape.mjs';

const argv = process.argv.slice(2);
const cmd = argv[0] || 'help';
const flag = (name, def) => {
  const i = argv.indexOf(`--${name}`);
  if (i === -1) return def;
  const v = argv[i + 1];
  return v && !v.startsWith('--') ? v : true;
};
const DB = flag('db', 'data/artikel.db');
const HELP = `artikelpdp — ${DB} (Artikel budayabali.com, locale ID)

  node src/cli.mjs crawl [--full] [--category Pura,Seni] [--pages N] [--limit N]
                         [--concurrency 24] [--refresh 5]
  node src/cli.mjs topik [--q <cari>] [--kategori Pura] [--limit 20] [--json] [--ringkas]
  node src/cli.mjs stats [--json]                      # agregasi jumlah Artikel per lokasi/kabupaten
  node src/cli.mjs verify [--dry] [--concurrency 20]   # buang Artikel yang sudah tidak publik
  node src/cli.mjs report [--json]
  node src/cli.mjs export [--out out/topik.json]
  node src/cli.mjs export-web [--out web/src/data/artikel.json] [--geocoding data/geocoding/lokasi.json] [--wilayah web/public/batas-wilayah]
  node src/cli.mjs geocode [--refresh] [--out data/geocoding/lokasi.json]  # cache geocoding Lokasi (Nominatim)
  node src/cli.mjs init                                # siapkan DB Artikel
  node src/cli.mjs cats
global: --db ${DB}
`;

if (cmd === 'cats') {
  const cats = await discoverCategories((m) => console.log(m));
  console.table(cats.map((c) => ({ label: c.label, url: c.url, induk: c.parent ?? '-' })));
} else if (cmd === 'crawl') {
  const db = openDb(DB);
  const only = flag('category');
  let cats = await discoverCategories((m) => console.log(m));
  if (only) {
    const wanted = String(only).split(',').map((s) => s.trim().toLowerCase());
    cats = cats.filter((c) => wanted.includes(c.label.toLowerCase()));
    if (!cats.length) throw new Error(`kategori tidak dikenal: ${only}`);
  }
  const stat = await crawl(db, {
    categories: cats, full: !!flag('full'),
    maxPages: Number(flag('pages', Infinity)), maxArticles: Number(flag('limit', Infinity)),
    concurrency: Number(flag('concurrency', 24)), refresh: Number(flag('refresh', 0)),
    log: (m) => console.log(m),
  });
  console.log('== RINGKAS ==', JSON.stringify(stat));
  if (stat.inserted > 0) {
    const belum = countMissingLokasi(db);
    console.log(`\n[NEXT] Ada ${stat.inserted} Artikel baru tanpa metadata lokasi (total belum terisi: ${belum}).`);
    console.log('       Jalankan skill `isi-lokasi` di agent untuk melengkapi kolom lokasi secara inkremental.');
  }
} else if (cmd === 'topik') {
  const q = flag('q') ? toFtsQuery(flag('q')) : null;
  const kat = flag('kategori');
  const limit = Number(flag('limit', 20));
  const asJson = !!flag('json');

  const db = openDb(DB);
  const where = [], params = [];
  if (q) { where.push('artikel_fts MATCH ?'); params.push(q); }
  if (kat) { where.push('t.kategori LIKE ?'); params.push(`%${kat}%`); }
  const join = q ? 'JOIN artikel_fts ON artikel_fts.rowid = t.id' : '';
  const whereSql = where.length ? 'WHERE ' + where.join(' AND ') : '';
  const rankCol = q ? ', bm25(artikel_fts) AS _rank' : ', 0 AS _rank';
  const order = q ? 'ORDER BY bm25(artikel_fts), t.id DESC' : 'ORDER BY t.id DESC';
  const rows = db.prepare(`SELECT t.id, t.kategori, t.judul, t.lokasi, t.ringkasan, t.penulis, t.tanggal, t.url${rankCol} FROM artikel t ${join} ${whereSql} ${order} LIMIT ?`).all(...params, limit);
  const full = !flag('ringkas');
  const out = rows.map(({ _rank, ...r }) => ({ ...r, ringkasan: r.ringkasan && (full ? r.ringkasan : r.ringkasan.slice(0, 120) + '…') }));
  if (asJson) console.log(JSON.stringify(out));
  else {
    console.table(out.map((r) => ({ id: r.id, kategori: r.kategori ?? '-', lokasi: r.lokasi ?? '-', judul: r.judul.slice(0, 60), tanggal: r.tanggal ?? '-' })));
    console.log(`${out.length} baris (${DB} / artikel${q ? ', q=' + flag('q') : ''}${kat ? ', kategori~' + kat : ''})`);
  }
} else if (cmd === 'stats') {
  const db = openDb(DB);
  const KAB = ['Badung', 'Bangli', 'Buleleng', 'Denpasar', 'Gianyar', 'Jembrana', 'Karangasem', 'Klungkung', 'Tabanan'];
  const artLok = db.prepare("SELECT COALESCE(lokasi, '(kosong)') lokasi, COUNT(*) n FROM artikel GROUP BY 1").all();

  const lokMap = new Map();
  for (const r of artLok) {
    const cur = lokMap.get(r.lokasi) || { lokasi: r.lokasi, artikel: 0 };
    cur.artikel += r.n;
    lokMap.set(r.lokasi, cur);
  }

  const perKab = KAB.map((kab) => {
    const low = kab.toLowerCase();
    let artikel = 0;
    for (const r of lokMap.values()) {
      if (r.lokasi.toLowerCase().includes(low)) artikel += r.artikel;
    }
    return { kabupaten: kab, artikel };
  }).sort((a, b) => a.artikel - b.artikel || a.kabupaten.localeCompare(b.kabupaten));

  const perLokasi = [...lokMap.values()].sort((a, b) => a.artikel - b.artikel || a.lokasi.localeCompare(b.lokasi));
  const totalArt = artLok.reduce((s, r) => s + r.n, 0);
  const belumLokasi = lokMap.get('(kosong)')?.artikel ?? 0;
  const out = { total: { artikel: totalArt, belum_lokasi: belumLokasi }, per_kabupaten: perKab, per_lokasi: perLokasi };

  if (flag('json')) console.log(JSON.stringify(out));
  else {
    console.log(`total: ${totalArt} artikel | belum lokasi: ${belumLokasi}`);
    console.table(perKab);
  }
} else if (cmd === 'verify') {
  const { verify } = await import('./lib/verify.mjs');
  await verify(openDb(DB), { concurrency: Number(flag('concurrency', 20)), dry: !!flag('dry') });
} else if (cmd === 'report' || cmd === 'export') {
  const { report } = await import('./lib/report.mjs');
  await report(openDb(DB), { json: !!flag('json'), exportFile: cmd === 'export' ? flag('out', 'out/topik.json') : null });
} else if (cmd === 'export-web') {
  const { exportWeb, DEFAULT_WEB_DATA_FILE } = await import('./lib/export-web.mjs');
  const { DEFAULT_GEOCODING_FILE, DEFAULT_WILAYAH_DIR } = await import('./lib/paths.mjs');
  const { bacaGeocoding, muatWilayah } = await import('./lib/wilayah.mjs');
  const geocodingFile = flag('geocoding', DEFAULT_GEOCODING_FILE);
  const wilayahDir = flag('wilayah', DEFAULT_WILAYAH_DIR);
  const hasil = exportWeb(openDb(DB), {
    outFile: flag('out', DEFAULT_WEB_DATA_FILE),
    geocoding: bacaGeocoding(geocodingFile),
    wilayah: muatWilayah(wilayahDir),
  });
  console.log(`export-web: ${hasil.outFile} — ${hasil.totalArtikel} Artikel (${hasil.denganTitikLokasi} dengan Titik Lokasi, ${hasil.tanpaTitikLokasi} tanpa Titik Lokasi)`);
} else if (cmd === 'geocode') {
  const { DEFAULT_GEOCODING_FILE } = await import('./lib/paths.mjs');
  const { geocodeLokasi } = await import('./lib/geocode.mjs');
  const db = openDb(DB);
  const lokasi = db.prepare('SELECT DISTINCT lokasi FROM artikel WHERE lokasi IS NOT NULL ORDER BY lokasi').all().map((r) => r.lokasi);
  const hasil = await geocodeLokasi(lokasi, {
    cacheFile: flag('out', DEFAULT_GEOCODING_FILE),
    refresh: !!flag('refresh'),
    log: (m) => console.log(m),
  });
  console.log(`geocode: ${hasil.total} nilai Lokasi — ${hasil.ok} ok, ${hasil.ambigu} ambigu, ${hasil.gagal} gagal (${hasil.request} request Nominatim, ${hasil.cacheHit} cache hit)`);
} else if (cmd === 'init') {
  openDb(DB);
  console.log('db siap:', DB);
} else console.log(HELP);
