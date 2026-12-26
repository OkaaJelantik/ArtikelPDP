import test from 'node:test';
import assert from 'node:assert/strict';
import { norm, normKabupaten, squash } from '../src/lib/normalisasi.mjs';

test('normalisasi nama wilayah: buang diakritik, prefiks, dan "Karang Asem" → "karangasem"', () => {
  assert.equal(norm('  Kabupatén   Dénpasar '), 'kabupaten denpasar');
  assert.equal(normKabupaten('Kabupaten Tabanan'), 'tabanan');
  assert.equal(normKabupaten('Kota Denpasar'), 'denpasar');
  assert.equal(normKabupaten('Kabupaten Karang Asem'), 'karangasem');
  assert.equal(normKabupaten('Karang Asem'), 'karangasem');
  assert.equal(squash('Nusa Penida'), 'nusapenida');
});
