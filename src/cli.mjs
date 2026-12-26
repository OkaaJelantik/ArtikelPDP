#!/usr/bin/env node
import { existsSync } from 'node:fs';
import { openDb, openDraftDb, countMissingLokasi, toFtsQuery } from './lib/db.mjs';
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
const DRAFT_DB = flag('draft-db', 'data/draft.db');
const HELP = `artikelpdp — 2 file DB terpisah: ${DB} (situs) & ${DRAFT_DB} (spreadsheet ACC), locale ID

  node src/cli.mjs crawl [--full] [--category Pura,Seni] [--pages N] [--limit N]
                         [--concurrency 24] [--refresh 5]
  node src/cli.mjs draft [--sheet <url-google-sheets> | --file data/draft.csv]
  node src/cli.mjs topik [--q <cari>] [--kategori Pura] [--tabel draft|artikel|all] [--limit 20] [--json] [--ringkas]
  node src/cli.mjs stats [--json]                      # agregasi jumlah entri per lokasi/kabupaten
  node src/cli.mjs verify [--dry] [--concurrency 20]   # buang artikel yang sudah tidak publik
  node src/cli.mjs report [--json]
  node src/cli.mjs export [--out out/topik.json]
  node src/cli.mjs cats
global: --db ${DB} --draft-db ${DRAFT_DB}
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
    const belum = countMissingLokasi(db, 'artikel');
    console.log(`\n[NEXT] Ada ${stat.inserted} entri baru tanpa metadata lokasi (total belum terisi: ${belum}).`);
    console.log('       Jalankan skill `isi-lokasi` di agent untuk melengkapi kolom lokasi secara inkremental.');
  }
} else if (cmd === 'draft') {
  const { importDrafts, DEFAULT_SHEET } = await import('./lib/drafts.mjs');
  const draftDb = openDraftDb(DRAFT_DB);
  const siteDb = existsSync(DB) ? openDb(DB) : null;
  const total = await importDrafts(draftDb, { file: flag('file'), sheet: flag('sheet', DEFAULT_SHEET), siteDb });
  if (total.baru > 0) {
    const belum = countMissingLokasi(draftDb, 'draft');
    console.log(`\n[NEXT] Ada ${total.baru} draft baru tanpa metadata lokasi (total belum terisi: ${belum}).`);
    console.log('       Jalankan skill `isi-lokasi` di agent untuk melengkapi kolom lokasi secara inkremental.');
  }
} else if (cmd === 'topik') {
  const tabel = flag('tabel') || (flag('status') === 'publish' ? 'artikel' : 'draft');
  const q = flag('q') ? toFtsQuery(flag('q')) : null;
  const kat = flag('kategori');
  const limit = Number(flag('limit', 20));
  const asJson = !!flag('json');

  const queryTable = (db, tbl, cols) => {
    const where = [], params = [];
    if (q) { where.push(`${tbl}_fts MATCH ?`); params.push(q); }
    if (kat) { where.push('t.kategori LIKE ?'); params.push(`%${kat}%`); }
    const join = q ? `JOIN ${tbl}_fts ON ${tbl}_fts.rowid = t.id` : '';
    const whereSql = where.length ? 'WHERE ' + where.join(' AND ') : '';
    const rankCol = q ? `, bm25(${tbl}_fts) AS _rank` : ', 0 AS _rank';
    const order = q ? `ORDER BY bm25(${tbl}_fts), t.id DESC` : 'ORDER BY t.id DESC';
    return db.prepare(`SELECT ${cols}${rankCol} FROM ${tbl} t ${join} ${whereSql} ${order} LIMIT ?`).all(...params, limit);
  };

  if (tabel === 'all') {
    const db = openDb(DB);
    const draftDb = existsSync(DRAFT_DB) ? openDraftDb(DRAFT_DB) : null;
    const artRows = queryTable(db, 'artikel', 't.id, t.judul, t.lokasi').map((r) => ({ source: 'artikel', ...r }));
    const drfRows = draftDb ? queryTable(draftDb, 'draft', 't.id, t.judul, t.lokasi').map((r) => ({ source: 'draft', ...r })) : [];
    const merged = [...artRows, ...drfRows]
      .sort((a, b) => (q ? a._rank - b._rank : b.id - a.id))
      .slice(0, limit)
      .map(({ source, id, judul, lokasi }) => ({ source, id, judul, lokasi: lokasi ?? null }));
    if (asJson) console.log(JSON.stringify(merged));
    else {
      console.table(merged.map((r) => ({ source: r.source, id: r.id, lokasi: r.lokasi ?? '-', judul: r.judul.slice(0, 60) })));
      console.log(`${merged.length} baris (all${q ? ', q=' + flag('q') : ''}${kat ? ', kategori~' + kat : ''})`);
    }
  } else if (tabel === 'artikel') {
    const db = openDb(DB);
    const rows = queryTable(db, 'artikel', 't.id, t.kategori, t.judul, t.lokasi, t.ringkasan, t.penulis, t.tanggal, t.url');
    const full = !flag('ringkas');
    const out = rows.map(({ _rank, ...r }) => ({ ...r, ringkasan: r.ringkasan && (full ? r.ringkasan : r.ringkasan.slice(0, 120) + '…') }));
    if (asJson) console.log(JSON.stringify(out));
    else {
      console.table(out.map((r) => ({ id: r.id, kategori: r.kategori ?? '-', lokasi: r.lokasi ?? '-', judul: r.judul.slice(0, 60), tanggal: r.tanggal ?? '-' })));
      console.log(`${out.length} baris (${DB} / artikel${q ? ', q=' + flag('q') : ''}${kat ? ', kategori~' + kat : ''})`);
    }
  } else {
    const draftDb = openDraftDb(DRAFT_DB);
    const rows = queryTable(draftDb, 'draft', 't.id, t.kategori, t.judul, t.lokasi, t.penulis').map(({ _rank, ...r }) => r);
    if (asJson) console.log(JSON.stringify(rows));
    else {
      console.table(rows.map((r) => ({ id: r.id, kategori: r.kategori ?? '-', lokasi: r.lokasi ?? '-', judul: r.judul.slice(0, 60), penulis: r.penulis ?? '-' })));
      console.log(`${rows.length} baris (${DRAFT_DB} / draft${q ? ', q=' + flag('q') : ''}${kat ? ', kategori~' + kat : ''})`);
    }
  }
} else if (cmd === 'stats') {
  const db = openDb(DB);
  const draftDb = existsSync(DRAFT_DB) ? openDraftDb(DRAFT_DB) : null;
  const KAB = ['Badung', 'Bangli', 'Buleleng', 'Denpasar', 'Gianyar', 'Jembrana', 'Karangasem', 'Klungkung', 'Tabanan'];
  const artLok = db.prepare("SELECT COALESCE(lokasi, '(kosong)') lokasi, COUNT(*) n FROM artikel GROUP BY 1").all();
  const drfLok = draftDb ? draftDb.prepare("SELECT COALESCE(lokasi, '(kosong)') lokasi, COUNT(*) n FROM draft GROUP BY 1").all() : [];

  const lokMap = new Map();
  const addLok = (rows, key) => {
    for (const r of rows) {
      const cur = lokMap.get(r.lokasi) || { lokasi: r.lokasi, artikel: 0, draft: 0, total: 0 };
      cur[key] += r.n; cur.total += r.n;
      lokMap.set(r.lokasi, cur);
    }
  };
  addLok(artLok, 'artikel');
  addLok(drfLok, 'draft');

  const perKab = KAB.map((kab) => {
    const low = kab.toLowerCase();
    let artikel = 0, draft = 0;
    for (const r of lokMap.values()) {
      if (r.lokasi.toLowerCase().includes(low)) { artikel += r.artikel; draft += r.draft; }
    }
    return { kabupaten: kab, artikel, draft, total: artikel + draft };
  }).sort((a, b) => a.total - b.total || a.kabupaten.localeCompare(b.kabupaten));

  const perLokasi = [...lokMap.values()].sort((a, b) => a.total - b.total || a.lokasi.localeCompare(b.lokasi));
  const totalArt = artLok.reduce((s, r) => s + r.n, 0);
  const totalDrf = drfLok.reduce((s, r) => s + r.n, 0);
  const belumLokasi = (lokMap.get('(kosong)')?.total ?? 0);
  const out = { total: { artikel: totalArt, draft: totalDrf, belum_lokasi: belumLokasi }, per_kabupaten: perKab, per_lokasi: perLokasi };

  if (flag('json')) console.log(JSON.stringify(out));
  else {
    console.log(`total: ${totalArt} artikel | ${totalDrf} draft | belum lokasi: ${belumLokasi}`);
    console.table(perKab);
  }
} else if (cmd === 'verify') {
  const { verify } = await import('./lib/verify.mjs');
  await verify(openDb(DB), { concurrency: Number(flag('concurrency', 20)), dry: !!flag('dry') });
} else if (cmd === 'report' || cmd === 'export') {
  const { report } = await import('./lib/report.mjs');
  const db = openDb(DB);
  const draftDb = existsSync(DRAFT_DB) ? openDraftDb(DRAFT_DB) : null;
  await report(db, { draftDb, json: !!flag('json'), exportFile: cmd === 'export' ? flag('out', 'out/topik.json') : null });
} else if (cmd === 'init') {
  openDb(DB); openDraftDb(DRAFT_DB);
  console.log('db siap:', DB, '|', DRAFT_DB);
} else console.log(HELP);
