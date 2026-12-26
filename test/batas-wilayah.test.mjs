import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const dir = 'web/public/batas-wilayah';
const index = JSON.parse(readFileSync(join(dir, 'index.json'), 'utf8'));

test('data batas wilayah Bali: 716 desa/kelurahan dalam 9 file per kabupaten/kota', () => {
  assert.equal(index.total, 716);
  assert.equal(index.kabupaten.length, 9);
  assert.equal(index.lisensi, 'CC BY 3.0 IGO');
  assert.match(index.atribusi, /OCHA\/BPS/);
  assert.match(index.atribusi, /CC BY 3\.0 IGO/);

  const semuaKode = new Set();
  let jumlah = 0;
  for (const kab of index.kabupaten) {
    const file = join(dir, kab.berkas);
    assert.ok(existsSync(file), `file ${kab.berkas} ada`);
    const fc = JSON.parse(readFileSync(file, 'utf8'));
    assert.equal(fc.type, 'FeatureCollection');
    assert.equal(fc.features.length, kab.jumlah);
    jumlah += fc.features.length;
    for (const f of fc.features) {
      const p = f.properties;
      assert.match(p.kode, /^51\.\d{2}\.\d{2}\.\d{4}$/, `kode Kemendagri valid: ${p.kode}`);
      assert.ok(p.nama && p.kabupaten && p.kecamatan, `metadata lengkap untuk ${p.kode}`);
      assert.ok(['Polygon', 'MultiPolygon'].includes(f.geometry.type));
      assert.ok(!semuaKode.has(p.kode), `kode unik: ${p.kode}`);
      semuaKode.add(p.kode);
    }
    assert.deepEqual(kab.bbox.length, 4);
    assert.ok(kab.bbox[0] < kab.bbox[2] && kab.bbox[1] < kab.bbox[3]);
  }
  assert.equal(jumlah, 716);
  assert.equal(semuaKode.size, 716);
});
