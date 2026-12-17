import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ACUAN, nisabEmas, zakatPenghasilan, zakatMaal, zakatEmasPerak, zakatPerdagangan,
  zakatPertanian, zakatFitrah, fidyah, zakatPeternakan, zakatLain,
} from '../public/assets/zakat.js';

test('nisab emas = 85 g x harga', () => {
  assert.equal(nisabEmas(1_000_000), 85_000_000);
  assert.equal(nisabEmas(), 85 * ACUAN.emas.harga);
});

test('penghasilan bulanan di atas nisab BAZNAS', () => {
  const r = zakatPenghasilan({ gaji: 10_000_000, lain: 0 });
  assert.equal(r.nisab, 7_640_144);
  assert.equal(r.wajib, true);
  assert.equal(r.zakat, 250_000);
});

test('penghasilan tepat di nisab wajib, di bawahnya tidak', () => {
  assert.equal(zakatPenghasilan({ gaji: 7_640_144 }).wajib, true);
  const r = zakatPenghasilan({ gaji: 7_640_143 });
  assert.equal(r.wajib, false);
  assert.equal(r.zakat, 0);
});

test('penghasilan tahunan + pengurang', () => {
  const r = zakatPenghasilan({ gaji: 10_000_000, lain: 20_000_000, pokok: 30_000_000, periode: 'tahun' });
  assert.equal(r.nisab, 91_681_728);
  assert.equal(r.dasar, 110_000_000);
  assert.equal(r.zakat, 2_750_000);
});

test('penghasilan skema emas', () => {
  const r = zakatPenghasilan({ gaji: 10_000_000, skema: 'emas', hargaEmas: 1_200_000 });
  assert.equal(r.nisab, Math.round(85 * 1_200_000 / 12));
  assert.equal(r.wajib, true);
});

test('maal: utang dikurangkan, haul wajib', () => {
  const r = zakatMaal({ tabungan: 250_000_000, investasi: 50_000_000, utang: 20_000_000, hargaEmas: 2_000_000 });
  assert.equal(r.nisab, 170_000_000);
  assert.equal(r.dasar, 280_000_000);
  assert.equal(r.zakat, 7_000_000);
  const b = zakatMaal({ tabungan: 250_000_000, hargaEmas: 2_000_000, haul: false });
  assert.equal(b.capai, true);
  assert.equal(b.wajib, false);
  assert.equal(b.zakat, 0);
});

test('maal di bawah nisab', () => {
  const r = zakatMaal({ tabungan: 100_000_000, hargaEmas: 2_000_000 });
  assert.equal(r.wajib, false);
});

test('emas dan perak dihitung terpisah', () => {
  const r = zakatEmasPerak({ gramEmas: 100, gramPerak: 500, hargaEmas: 2_000_000, hargaPerak: 30_000 });
  assert.equal(r.emas.wajib, true);
  assert.equal(r.emas.zakatGram, 2.5);
  assert.equal(r.emas.zakat, 5_000_000);
  assert.equal(r.perak.wajib, false);
  assert.equal(r.zakat, 5_000_000);
  const p = zakatEmasPerak({ gramPerak: 600, hargaPerak: 30_000 });
  assert.equal(p.perak.zakat, 450_000);
});

test('perdagangan', () => {
  const r = zakatPerdagangan({ kas: 100_000_000, stok: 150_000_000, piutang: 50_000_000, utang: 60_000_000, hargaEmas: 2_000_000 });
  assert.equal(r.dasar, 240_000_000);
  assert.equal(r.zakat, 6_000_000);
});

test('pertanian tadah hujan 10%, berbiaya 5%, campuran 7,5%', () => {
  assert.equal(zakatPertanian({ hasilKg: 1000, hargaKg: 6000 }).zakat, 600_000);
  assert.equal(zakatPertanian({ hasilKg: 1000, hargaKg: 6000, pengairan: 'biaya' }).zakatKg, 50);
  assert.equal(zakatPertanian({ hasilKg: 1000, pengairan: 'campur' }).zakatKg, 75);
  assert.equal(zakatPertanian({ hasilKg: 600 }).wajib, false);
  assert.equal(zakatPertanian({ hasilKg: 600, komoditas: 'beras' }).wajib, true);
});

test('fitrah dan fidyah', () => {
  const f = zakatFitrah({ jiwa: 4 });
  assert.equal(f.zakat, 200_000);
  assert.equal(f.berasKg, 10);
  assert.equal(zakatFitrah({ jiwa: 3, tarif: 45_000 }).zakat, 135_000);
  assert.equal(fidyah({ hari: 30 }).zakat, 1_950_000);
  assert.equal(fidyah({ hari: 10, orang: 2 }).zakat, 1_300_000);
});

test('input kosong tidak error', () => {
  for (const fn of [zakatPeternakan, zakatLain, zakatPenghasilan, zakatMaal, zakatEmasPerak, zakatPerdagangan, zakatPertanian, zakatFitrah, fidyah]) {
    const r = fn({});
    assert.equal(r.zakat, 0);
  }
});

test('peternakan sapi', () => {
  const t = (e) => zakatPeternakan({ jenis: 'sapi', ekor: e }).bayar.map((x) => x.jumlah + (x.nama.includes('musinnah') ? 'm' : 't')).join('+');
  assert.equal(t(29), '');
  assert.equal(t(35), '1t');
  assert.equal(t(45), '1m');
  assert.equal(t(65), '2t');
  assert.equal(t(75), '1t+1m');
  assert.equal(t(85), '2m');
  assert.equal(t(90), '3t');
  assert.equal(t(120), '3m');
});

test('peternakan kambing', () => {
  const k = (e) => zakatPeternakan({ jenis: 'kambing', ekor: e }).jumlahEkor;
  assert.equal(k(39), 0);
  assert.equal(k(40), 1);
  assert.equal(k(121), 2);
  assert.equal(k(201), 3);
  assert.equal(k(400), 4);
  assert.equal(k(550), 5);
  assert.equal(zakatPeternakan({ jenis: 'kambing', ekor: 50, hargaEkor: 3_000_000 }).zakat, 3_000_000);
  assert.equal(zakatPeternakan({ jenis: 'kambing', ekor: 50, haul: false }).wajib, false);
});

test('sewa, tambang, rikaz', () => {
  assert.equal(zakatLain({ jenis: 'sewa', nilai: 240_000_000, biaya: 40_000_000, hargaEmas: 2_000_000 }).zakat, 5_000_000);
  assert.equal(zakatLain({ jenis: 'tambang', nilai: 100_000_000, hargaEmas: 2_000_000 }).wajib, false);
  assert.equal(zakatLain({ jenis: 'rikaz', nilai: 10_000_000 }).zakat, 2_000_000);
});

test('penghasilan tahunan: gaji per bulan x jumlah bulan', () => {
  const r = zakatPenghasilan({ gaji: 10_000_000, kali: 13, periode: 'tahun' });
  assert.equal(r.dasar, 130_000_000);
  assert.equal(r.zakat, 3_250_000);
  assert.equal(zakatPenghasilan({ gaji: 10_000_000, kali: 13, periode: 'bulan' }).dasar, 10_000_000);
});

test('penghasilan: kebutuhan pokok dan cicilan dipisah, cicilan dikalikan di mode tahunan', () => {
  const t = zakatPenghasilan({ gaji: 20_000_000, periode: 'tahun', pokok: 60_000_000, cicilan: 3_000_000, kaliCicilan: 10 });
  assert.equal(t.dasar, 240_000_000 - 60_000_000 - 30_000_000);
  const b = zakatPenghasilan({ gaji: 20_000_000, pokok: 5_000_000, cicilan: 3_000_000, kaliCicilan: 10 });
  assert.equal(b.dasar, 12_000_000);
  const x = zakatPenghasilan({ gaji: 5_000_000, pokok: 4_000_000, cicilan: 3_000_000 });
  assert.equal(x.dasar, 0);
});
