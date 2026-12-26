// Mesin hitung zakat. ES module tanpa dependensi: dipakai di browser dan di Node (tes).
// Semua nominal dalam rupiah (Number). Baris hasil: { label, nilai, jenis } dengan jenis
// 'plus' | 'minus' | 'total' | 'info' (info = nilai bukan rupiah, sudah berupa teks).

// ---------- Acuan (perbarui tiap ada keputusan/harga baru) ----------
export const ACUAN = {
  tarif: 0.025,
  emas: {
    nisabGram: 85,
    harga: 2458000, // Rp per gram, harga emas Antam 17 Desember 2026
    tanggal: '17 Desember 2026',
    sumber: 'Harga emas batangan Antam',
  },
  perak: {
    nisabGram: 595,
    harga: 30600, // Rp per gram, harga perak Antam 12 Desember 2026
    tanggal: '12 Desember 2026',
    sumber: 'Harga perak Antam',
  },
  penghasilan: {
    nisabTahun: 91681728,
    nisabBulan: 7640144,
    dasar: 'SK Ketua BAZNAS No. 15 Tahun 2026',
  },
  fitrah: {
    rupiah: 50000,
    berasKg: 2.5,
    berasLiter: 3.5,
    dasar: 'SK Ketua BAZNAS No. 14 Tahun 2026 (1447 H)',
  },
  fidyah: {
    rupiah: 65000,
    dasar: 'SK Ketua BAZNAS No. 14 Tahun 2026 (1447 H)',
  },
  pertanian: {
    nisabGabahKg: 653,
    nisabBerasKg: 520,
  },
};

const n = (v) => (Number.isFinite(+v) && +v > 0 ? +v : 0);
const bulat = (v) => Math.round(v);

export const nisabEmas = (hargaEmas = ACUAN.emas.harga) => bulat(ACUAN.emas.nisabGram * n(hargaEmas));

// ---------- Zakat penghasilan (profesi) ----------
// skema 'baznas': nisab tetap menurut SK Ketua BAZNAS; 'emas': 85 gram x harga emas hari ini.
// periode 'bulan' | 'tahun'. pokok: kebutuhan pokok untuk periode itu; cicilan: per bulan, di mode tahunan dikalikan kaliCicilan
// (bawaan 12). Keduanya opsional dan tidak dipakai BAZNAS.
// Mode tahunan: gaji diisi per bulan lalu dikalikan jumlah bulan (kali, bawaan 12); lain diisi total setahun.
export function zakatPenghasilan({ gaji, lain, pokok, cicilan, kaliCicilan = 12, periode = 'bulan', skema = 'baznas', hargaEmas, kali = 12 } = {}) {
  const perBulan = periode === 'bulan';
  const k = perBulan ? 1 : Math.max(1, Math.floor(n(kali) || 12));
  const gajiTotal = n(gaji) * k;
  const bruto = gajiTotal + n(lain);
  const kc = perBulan ? 1 : Math.max(1, Math.floor(n(kaliCicilan) || 12));
  const kurangPokok = Math.min(n(pokok), bruto);
  const cicilanTotal = n(cicilan) * kc;
  const kurangCicilan = Math.min(cicilanTotal, bruto - kurangPokok);
  const dasar = bruto - kurangPokok - kurangCicilan;
  let nisab;
  if (skema === 'emas') {
    const tahunan = nisabEmas(hargaEmas ?? ACUAN.emas.harga);
    nisab = perBulan ? bulat(tahunan / 12) : tahunan;
  } else {
    nisab = perBulan ? ACUAN.penghasilan.nisabBulan : ACUAN.penghasilan.nisabTahun;
  }
  const wajib = nisab > 0 && dasar > 0 && dasar >= nisab;
  const zakat = wajib ? bulat(dasar * ACUAN.tarif) : 0;
  const rows = [
    { label: k > 1 ? `Gaji ${rp(n(gaji))} × ${k} bulan` : 'Gaji / pendapatan tetap', nilai: gajiTotal, jenis: 'plus' },
  ];
  if (n(lain)) rows.push({ label: 'Pendapatan lain (bonus, THR, honor)', nilai: n(lain), jenis: 'plus' });
  if (kurangPokok) rows.push({ label: 'Kebutuhan pokok', nilai: kurangPokok, jenis: 'minus' });
  if (kurangCicilan) rows.push({ label: kc > 1 ? `Cicilan ${rp(n(cicilan))} × ${kc} bulan` : 'Cicilan utang', nilai: kurangCicilan, jenis: 'minus' });
  rows.push({ label: perBulan ? 'Penghasilan kena zakat per bulan' : 'Penghasilan kena zakat per tahun', nilai: dasar, jenis: 'total' });
  return { zakat, wajib, nisab, dasar, rows, perBulan, kali: k };
}

// ---------- Zakat maal (harta simpanan & investasi) ----------
export function zakatMaal({ tabungan, emasPerak, investasi, piutang, asetLain, utang, hargaEmas, haul = true } = {}) {
  const harta = n(tabungan) + n(emasPerak) + n(investasi) + n(piutang) + n(asetLain);
  const kurang = Math.min(n(utang), harta);
  const dasar = harta - kurang;
  const nisab = nisabEmas(hargaEmas ?? ACUAN.emas.harga);
  const capai = nisab > 0 && dasar > 0 && dasar >= nisab;
  const wajib = capai && !!haul;
  const zakat = wajib ? bulat(dasar * ACUAN.tarif) : 0;
  const rows = [];
  if (n(tabungan)) rows.push({ label: 'Uang tunai, tabungan, deposito', nilai: n(tabungan), jenis: 'plus' });
  if (n(emasPerak)) rows.push({ label: 'Emas, perak, permata (nilai)', nilai: n(emasPerak), jenis: 'plus' });
  if (n(investasi)) rows.push({ label: 'Saham, reksa dana, sukuk', nilai: n(investasi), jenis: 'plus' });
  if (n(piutang)) rows.push({ label: 'Piutang lancar', nilai: n(piutang), jenis: 'plus' });
  if (n(asetLain)) rows.push({ label: 'Aset lain yang diniatkan dijual', nilai: n(asetLain), jenis: 'plus' });
  if (kurang) rows.push({ label: 'Utang jatuh tempo', nilai: kurang, jenis: 'minus' });
  rows.push({ label: 'Harta kena zakat', nilai: dasar, jenis: 'total' });
  return { zakat, wajib, capai, nisab, dasar, rows, haul: !!haul };
}

// ---------- Zakat emas & perak (dihitung per jenis) ----------
export function zakatEmasPerak({ gramEmas, gramPerak, hargaEmas, hargaPerak, haul = true } = {}) {
  const hE = n(hargaEmas ?? ACUAN.emas.harga);
  const hP = n(hargaPerak ?? ACUAN.perak.harga);
  const gE = n(gramEmas), gP = n(gramPerak);
  const emasCapai = gE >= ACUAN.emas.nisabGram;
  const perakCapai = gP >= ACUAN.perak.nisabGram;
  const emasWajib = emasCapai && !!haul;
  const perakWajib = perakCapai && !!haul;
  const zEmasGram = emasWajib ? gE * ACUAN.tarif : 0;
  const zPerakGram = perakWajib ? gP * ACUAN.tarif : 0;
  const zEmas = bulat(zEmasGram * hE);
  const zPerak = bulat(zPerakGram * hP);
  const rows = [];
  if (gE) {
    rows.push({ label: `Emas ${fmtGram(gE)} × ${rp(hE)}`, nilai: bulat(gE * hE), jenis: 'plus' });
    rows.push({ label: `Zakat emas (${fmtGram(zEmasGram)})`, nilai: zEmas, jenis: emasWajib ? 'plus' : 'info', teks: emasWajib ? null : (emasCapai ? 'belum haul' : `di bawah ${ACUAN.emas.nisabGram} g`) });
  }
  if (gP) {
    rows.push({ label: `Perak ${fmtGram(gP)} × ${rp(hP)}`, nilai: bulat(gP * hP), jenis: 'plus' });
    rows.push({ label: `Zakat perak (${fmtGram(zPerakGram)})`, nilai: zPerak, jenis: perakWajib ? 'plus' : 'info', teks: perakWajib ? null : (perakCapai ? 'belum haul' : `di bawah ${ACUAN.perak.nisabGram} g`) });
  }
  return {
    zakat: zEmas + zPerak, wajib: emasWajib || perakWajib, capai: emasCapai || perakCapai,
    emas: { gram: gE, capai: emasCapai, wajib: emasWajib, zakatGram: zEmasGram, zakat: zEmas },
    perak: { gram: gP, capai: perakCapai, wajib: perakWajib, zakatGram: zPerakGram, zakat: zPerak },
    rows, haul: !!haul,
  };
}

// ---------- Zakat perdagangan ----------
// (aset lancar − utang jangka pendek) × 2,5%. Aset lancar: kas, stok (harga jual saat ini), piutang lancar.
export function zakatPerdagangan({ kas, stok, piutang, utang, hargaEmas, haul = true } = {}) {
  const aset = n(kas) + n(stok) + n(piutang);
  const kurang = Math.min(n(utang), aset);
  const dasar = aset - kurang;
  const nisab = nisabEmas(hargaEmas ?? ACUAN.emas.harga);
  const capai = nisab > 0 && dasar > 0 && dasar >= nisab;
  const wajib = capai && !!haul;
  const zakat = wajib ? bulat(dasar * ACUAN.tarif) : 0;
  const rows = [];
  if (n(kas)) rows.push({ label: 'Kas dan saldo bank usaha', nilai: n(kas), jenis: 'plus' });
  if (n(stok)) rows.push({ label: 'Stok barang dagangan', nilai: n(stok), jenis: 'plus' });
  if (n(piutang)) rows.push({ label: 'Piutang lancar', nilai: n(piutang), jenis: 'plus' });
  if (kurang) rows.push({ label: 'Utang jangka pendek', nilai: kurang, jenis: 'minus' });
  rows.push({ label: 'Aset lancar bersih', nilai: dasar, jenis: 'total' });
  return { zakat, wajib, capai, nisab, dasar, rows, haul: !!haul };
}

// ---------- Zakat pertanian ----------
// komoditas 'gabah' | 'beras' | 'lain' (nisab setara 653 kg gabah). pengairan 'hujan' 10%, 'biaya' 5%, 'campur' 7,5%.
export const TARIF_PERTANIAN = { hujan: 0.1, biaya: 0.05, campur: 0.075 };
export function zakatPertanian({ hasilKg, hargaKg, komoditas = 'gabah', pengairan = 'hujan' } = {}) {
  const kg = n(hasilKg);
  const harga = n(hargaKg);
  const nisabKg = komoditas === 'beras' ? ACUAN.pertanian.nisabBerasKg : ACUAN.pertanian.nisabGabahKg;
  const tarif = TARIF_PERTANIAN[pengairan] ?? TARIF_PERTANIAN.hujan;
  const wajib = kg > 0 && kg >= nisabKg;
  const zakatKg = wajib ? Number((kg * tarif).toFixed(6)) : 0;
  const zakat = bulat(zakatKg * harga);
  const rows = [
    { label: 'Hasil panen', nilai: 0, jenis: 'info', teks: fmtKg(kg) },
  ];
  if (harga) rows.push({ label: `Nilai panen (× ${rp(harga)}/kg)`, nilai: bulat(kg * harga), jenis: 'plus' });
  rows.push({ label: `Tarif (${tarifStr(tarif)})`, nilai: 0, jenis: 'info', teks: fmtKg(zakatKg) });
  return { zakat, zakatKg, wajib, nisabKg, tarif, rows };
}

// ---------- Zakat fitrah ----------
export function zakatFitrah({ jiwa, tarif } = {}) {
  const j = Math.floor(n(jiwa));
  const t = n(tarif ?? ACUAN.fitrah.rupiah);
  const zakat = j * t;
  const berasKg = j * ACUAN.fitrah.berasKg;
  const berasLiter = j * ACUAN.fitrah.berasLiter;
  return {
    zakat, wajib: j > 0, jiwa: j, tarif: t, berasKg, berasLiter,
    rows: [
      { label: 'Jumlah jiwa', nilai: 0, jenis: 'info', teks: `${j} orang` },
      { label: 'Tarif per jiwa', nilai: t, jenis: 'plus' },
      { label: 'Setara beras', nilai: 0, jenis: 'info', teks: `${fmtKg(berasKg)} / ${fmtNum(berasLiter)} liter` },
    ],
  };
}

// ---------- Fidyah ----------
export function fidyah({ hari, orang = 1, tarif } = {}) {
  const h = Math.floor(n(hari));
  const o = Math.max(1, Math.floor(n(orang) || 1));
  const t = n(tarif ?? ACUAN.fidyah.rupiah);
  const total = h * o * t;
  return {
    zakat: total, wajib: h > 0, hari: h, orang: o, tarif: t,
    rows: [
      { label: 'Hari puasa yang ditinggalkan', nilai: 0, jenis: 'info', teks: `${h} hari${o > 1 ? ` × ${o} orang` : ''}` },
      { label: 'Tarif per hari', nilai: t, jenis: 'plus' },
      { label: 'Setara makanan pokok', nilai: 0, jenis: 'info', teks: `${h * o} mud (± ${fmtKg(h * o * 0.675)})` },
    ],
  };
}

// ---------- Zakat peternakan (sapi/kerbau, kambing/domba) ----------
// Sapi: 30 ekor = 1 tabi' (umur 1 th), 40 ekor = 1 musinnah (umur 2 th). Kambing: 40-120 = 1, 121-200 = 2, 201-399 = 3, lalu tiap 100 = 1.
export function zakatPeternakan({ jenis = 'sapi', ekor, hargaEkor, haul = true } = {}) {
  const e = Math.floor(n(ekor));
  const harga = n(hargaEkor);
  let bayar = [];
  let nisab;
  if (jenis === 'kambing') {
    nisab = 40;
    const k = e < 40 ? 0 : e <= 120 ? 1 : e <= 200 ? 2 : e < 400 ? 3 : Math.floor(e / 100);
    if (k) bayar.push({ jumlah: k, nama: 'ekor kambing/domba (umur ≥ 1 tahun)' });
  } else {
    nisab = 30;
    if (e >= 30) {
      let tabi = 0, musinnah = 0;
      if (e < 40) tabi = 1;
      else if (e < 60) musinnah = 1;
      else {
        const p = Math.floor(e / 10) * 10;
        // utamakan musinnah sebanyak mungkin: 30a + 40b = p
        for (let b = Math.floor(p / 40); b >= 0; b--) {
          const sisa = p - 40 * b;
          if (sisa % 30 === 0) { musinnah = b; tabi = sisa / 30; break; }
        }
      }
      if (tabi) bayar.push({ jumlah: tabi, nama: "ekor tabi'/tabi'ah (sapi umur 1 tahun)" });
      if (musinnah) bayar.push({ jumlah: musinnah, nama: 'ekor musinnah (sapi umur 2 tahun)' });
    }
  }
  const capai = e >= nisab;
  const wajib = capai && !!haul;
  if (!wajib) bayar = [];
  const jumlahEkor = bayar.reduce((a, x) => a + x.jumlah, 0);
  const zakat = bulat(jumlahEkor * harga);
  const rows = [
    { label: jenis === 'kambing' ? 'Kambing / domba' : 'Sapi / kerbau', nilai: 0, jenis: 'info', teks: `${e} ekor` },
    ...bayar.map((x) => ({ label: 'Zakat', nilai: 0, jenis: 'info', teks: `${x.jumlah} ${x.nama}` })),
  ];
  if (harga && jumlahEkor) rows.push({ label: `Nilai (${jumlahEkor} × ${rp(harga)})`, nilai: zakat, jenis: 'total' });
  return { zakat, wajib, capai, nisab, ekor: e, bayar, jumlahEkor, rows, haul: !!haul };
}

// ---------- Zakat lain: sewa properti, tambang, rikaz ----------
// sewa: (pendapatan sewa setahun - biaya) x 2,5% bila >= nisab 85 g emas.
// tambang (ma'dan): nilai hasil x 2,5% bila >= nisab, setelah haul. rikaz (harta temuan): 20%, tanpa nisab dan haul.
export function zakatLain({ haul = false, jenis = 'sewa', nilai, biaya, hargaEmas } = {}) {
  const bruto = n(nilai);
  const kurang = jenis === 'sewa' ? Math.min(n(biaya), bruto) : 0;
  const dasar = bruto - kurang;
  const tarif = jenis === 'rikaz' ? 0.2 : ACUAN.tarif;
  const nisab = jenis === 'rikaz' ? 0 : nisabEmas(hargaEmas ?? ACUAN.emas.harga);
  const wajib = dasar > 0 && (jenis === 'rikaz' || (nisab > 0 && dasar >= nisab && (jenis !== 'tambang' || haul)));
  const zakat = wajib ? bulat(dasar * tarif) : 0;
  const label = { sewa: 'Pendapatan sewa setahun', tambang: 'Nilai hasil tambang', rikaz: 'Nilai harta temuan (rikaz)' }[jenis];
  const rows = [{ label, nilai: bruto, jenis: 'plus' }];
  if (kurang) rows.push({ label: 'Biaya perawatan, pajak, dan operasional', nilai: kurang, jenis: 'minus' });
  rows.push({ label: 'Dasar zakat', nilai: dasar, jenis: 'total' });
  return { zakat, wajib, nisab, dasar, tarif, rows };
}

// ---------- Format ----------
export function rp(v) { return 'Rp ' + Math.round(n(v)).toLocaleString('id-ID'); }
export function fmtNum(v, d = 2) { return (+v || 0).toLocaleString('id-ID', { maximumFractionDigits: d }); }
export function fmtGram(v) { return fmtNum(v, 3) + ' g'; }
export function fmtKg(v) { return fmtNum(v, 6) + ' kg'; }
export function tarifStr(t) { return fmtNum(t * 100, 2) + '%'; }

