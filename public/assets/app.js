import {
  ACUAN, nisabEmas, zakatPenghasilan, zakatMaal, zakatEmasPerak, zakatPerdagangan,
  zakatPertanian, zakatFitrah, fidyah, zakatPeternakan, zakatLain, rp, fmtNum, fmtKg, tarifStr,
} from './zakat.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const root = document.documentElement;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function toast(msg) {
  const t = $('#toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 1800);
}

// ---------- Definisi field ----------
// type: rp (rupiah), num (angka desimal), seg (pilihan), check
const F = {
  periode: { type: 'seg', label: 'Dihitung per', opts: [['bulan', 'Bulan'], ['tahun', 'Tahun']], def: 'bulan' },
  gaji: { type: 'rp', label: 'Gaji / pendapatan tetap per bulan', ph: 'mis. 10.000.000' },
  kali: { type: 'num', label: 'Dikalikan', def: 12, int: true, unit: 'bulan', hint: 'Gaji per bulan × jumlah bulan = gaji setahun. Isi 13 atau 14 bila gaji ke-13/14 ingin ikut dihitung di sini.' },
  lain: { type: 'rp', label: 'Pendapatan lain (bonus, THR, honor)', ph: '0' },
  pokok: { type: 'rp', label: 'Kebutuhan pokok', ph: '0', hint: 'BAZNAS menghitung dari penghasilan bruto. Sebagian ulama dan lembaga membolehkan dikurangi kebutuhan pokok dan cicilan utang lebih dulu. Kosongkan untuk mengikuti BAZNAS. Isi untuk periode yang dipilih (sebulan atau setahun).' },
  cicilan: { type: 'rp', label: 'Cicilan utang per bulan', ph: '0' },
  kaliCicilan: { type: 'num', label: 'Cicilan dikalikan', def: 12, int: true, unit: 'bulan', hint: 'Cicilan per bulan × jumlah bulan cicilan dalam setahun.' },
  skema: { type: 'seg', label: 'Acuan nisab', opts: [['baznas', 'SK BAZNAS 2026'], ['emas', 'Simulasi harga emas']], def: 'baznas' },
  hargaEmas: { type: 'rp', label: 'Harga emas per gram', def: ACUAN.emas.harga, hint: `${ACUAN.emas.sumber}, ${ACUAN.emas.tanggal}. Ubah sesuai harga hari ini (<a href="https://www.logammulia.com/id/harga-emas-hari-ini" target="_blank" rel="noopener">cek harga</a>).` },
  hargaPerak: { type: 'rp', label: 'Harga perak per gram', def: ACUAN.perak.harga, hint: `${ACUAN.perak.sumber}, ${ACUAN.perak.tanggal}.` },
  kandang: { type: 'check', label: 'Ternak dipelihara dalam kandang untuk usaha', def: false },
  haul: { type: 'check', label: 'Sudah mencapai haul (satu tahun Hijriah)', def: false },

  tabungan: { type: 'rp', label: 'Uang tunai, tabungan, deposito', ph: '0' },
  emasPerak: { type: 'rp', label: 'Emas, perak, permata (nilai rupiah)', ph: '0', hint: 'Emas perhiasan yang dipakai sehari-hari dalam batas wajar tidak dihitung.' },
  investasi: { type: 'rp', label: 'Saham, reksa dana, sukuk, obligasi', ph: '0' },
  piutang: { type: 'rp', label: 'Piutang yang dapat ditagih', ph: '0' },
  asetLain: { type: 'rp', label: 'Properti / kendaraan yang diniatkan dijual', ph: '0', hint: 'Rumah tinggal dan kendaraan yang dipakai sendiri tidak dihitung.' },
  utang: { type: 'rp', label: 'Utang jatuh tempo', ph: '0' },

  gramEmas: { type: 'num', label: 'Emas simpanan (gram)', ph: 'mis. 100', unit: 'g' },
  gramPerak: { type: 'num', label: 'Perak simpanan (gram)', ph: '0', unit: 'g' },

  kas: { type: 'rp', label: 'Kas dan saldo bank usaha', ph: '0' },
  stok: { type: 'rp', label: 'Stok barang dagangan (harga jual saat ini)', ph: '0' },
  piutangDagang: { type: 'rp', label: 'Piutang dagang lancar', ph: '0' },
  utangDagang: { type: 'rp', label: 'Utang jangka pendek', ph: '0', hint: 'Utang usaha yang jatuh tempo dalam tahun ini.' },

  komoditas: { type: 'seg', label: 'Hasil panen berupa', opts: [['gabah', 'Gabah / lainnya'], ['beras', 'Beras']], def: 'gabah' },
  hasilKg: { type: 'num', label: 'Jumlah hasil panen (kg)', ph: 'mis. 1.000', unit: 'kg' },
  hargaKg: { type: 'rp', label: 'Harga jual per kg', ph: 'mis. 6.500' },
  pengairan: { type: 'seg', label: 'Pengairan', opts: [['hujan', 'Tadah hujan 10%'], ['biaya', 'Berbiaya 5%'], ['campur', 'Campuran 7,5%']], def: 'hujan' },

  jenisTernak: { type: 'seg', label: 'Jenis ternak', opts: [['sapi', 'Sapi / kerbau'], ['kambing', 'Kambing / domba']], def: 'sapi' },
  ekor: { type: 'num', label: 'Jumlah ternak', ph: 'mis. 45', int: true, unit: 'ekor' },
  hargaEkor: { type: 'rp', label: 'Harga per ekor hewan zakat', ph: 'opsional', hint: 'Isi bila zakat ingin dibayar dengan uang senilai hewan yang wajib dikeluarkan.' },

  jenisLain: { type: 'seg', label: 'Jenis harta', opts: [['sewa', 'Sewa properti'], ['tambang', 'Tambang'], ['rikaz', 'Rikaz']], def: 'sewa' },
  nilaiLain: { type: 'rp', label: 'Nilai / pendapatan', ph: '0' },
  biayaLain: { type: 'rp', label: 'Biaya perawatan, pajak, dan operasional setahun', ph: '0' },

  jiwa: { type: 'step', label: 'Jumlah jiwa', def: 1, min: 1, max: 50, readonly: true, unit: 'orang', hint: 'Termasuk diri sendiri dan keluarga yang ditanggung.' },
  tarifFitrah: { type: 'rp', label: 'Besaran per jiwa', def: ACUAN.fitrah.rupiah, hint: `${ACUAN.fitrah.dasar}: Rp 50.000 setara ${fmtNum(ACUAN.fitrah.berasKg)} kg atau ${fmtNum(ACUAN.fitrah.berasLiter)} liter beras. BAZNAS daerah dapat menetapkan nilai lain sesuai harga beras setempat.` },

  hari: { type: 'step', label: 'Jumlah hari puasa yang ditinggalkan', def: 0, min: 0, max: 360, unit: 'hari' },
  orang: { type: 'step', label: 'Untuk berapa orang', def: 1, min: 1, max: 20, readonly: true, unit: 'orang' },
  tarifFidyah: { type: 'rp', label: 'Besaran per hari', def: ACUAN.fidyah.rupiah, hint: `${ACUAN.fidyah.dasar}: Rp 65.000 per hari per jiwa, setara satu kali makan lengkap.` },
};

// ---------- Tab ----------
const TABS = [
  {
    id: 'penghasilan', t: 'Penghasilan', s: 'Gaji, profesi',
    title: 'Zakat penghasilan', intro: 'Zakat atas gaji, honor, dan pendapatan profesi. Dibayar setiap menerima penghasilan (bulanan) atau sekali setahun, sebesar 2,5%.',
    fields: ['periode', 'gaji', 'kali', 'lain', ['Opsional: kurangi kebutuhan pokok dan cicilan', 'pokok', 'cicilan', 'kaliCicilan'], 'skema', 'hargaEmas'],
    hide: (s) => ({ hargaEmas: s.skema !== 'emas', kali: s.periode !== 'tahun', kaliCicilan: s.periode !== 'tahun' }),
    calc: (s) => zakatPenghasilan({ gaji: s.gaji, kali: s.kali, lain: s.lain, pokok: s.pokok, cicilan: s.cicilan, kaliCicilan: s.kaliCicilan, periode: s.periode, skema: s.skema, hargaEmas: s.hargaEmas }),
  },
  {
    id: 'maal', t: 'Maal', s: 'Harta simpanan',
    title: 'Zakat maal', intro: 'Zakat atas harta simpanan dan investasi yang sudah dimiliki satu tahun dan mencapai nisab 85 gram emas. Tarif 2,5%.',
    fields: ['tabungan', 'emasPerak', 'investasi', 'piutang', 'asetLain', 'utang', 'haul', ['Acuan nisab', 'hargaEmas']],
    calc: (s) => zakatMaal({ ...s, hargaEmas: s.hargaEmas }),
  },
  {
    id: 'emas', t: 'Emas', s: 'Emas & perak',
    title: 'Zakat emas dan perak', intro: 'Emas dan perak simpanan (batangan, koin, atau perhiasan yang tidak dipakai). Nisab emas 85 gram, perak 595 gram, tarif 2,5% dan sudah haul.',
    fields: ['gramEmas', 'gramPerak', 'haul', ['Harga acuan', 'hargaEmas', 'hargaPerak']],
    calc: (s) => zakatEmasPerak(s),
  },
  {
    id: 'dagang', t: 'Dagang', s: 'Usaha',
    title: 'Zakat perdagangan', intro: 'Zakat usaha dagang: aset lancar dikurangi utang jangka pendek, dihitung setiap tutup buku satu tahun. Nisab 85 gram emas, tarif 2,5%.',
    fields: ['kas', 'stok', 'piutangDagang', 'utangDagang', 'haul', ['Acuan nisab', 'hargaEmas']],
    calc: (s) => zakatPerdagangan({ kas: s.kas, stok: s.stok, piutang: s.piutangDagang, utang: s.utangDagang, hargaEmas: s.hargaEmas, haul: s.haul }),
  },
  {
    id: 'pertanian', t: 'Pertanian', s: 'Hasil panen',
    title: 'Zakat pertanian', intro: 'Dibayar setiap panen tanpa haul. Nisab 653 kg gabah (520 kg beras). Tarif 10% bila diairi hujan atau sungai, 5% bila berbiaya.',
    fields: ['komoditas', 'hasilKg', 'hargaKg', 'pengairan'],
    calc: (s) => zakatPertanian(s),
  },
  {
    id: 'ternak', t: 'Ternak', s: 'Sapi, kambing',
    title: 'Zakat peternakan', intro: 'Ternak yang digembalakan atau diternakkan untuk dikembangbiakkan dan sudah dimiliki satu tahun. Nisab sapi/kerbau 30 ekor, kambing/domba 40 ekor. Ternak untuk dijual dihitung sebagai perdagangan.',
    fields: ['kandang', 'jenisTernak', 'ekor', 'hargaEkor', 'haul'],
    calc: (s) => zakatPeternakan({ jenis: s.jenisTernak, ekor: s.ekor, hargaEkor: s.hargaEkor, haul: s.haul }),
  },
  {
    id: 'lain', t: 'Lainnya', s: 'Sewa, tambang',
    title: 'Zakat sewa, tambang, dan rikaz', intro: 'Pendapatan sewa properti (rumah, ruko, kos) setahun, hasil tambang, dan rikaz (harta temuan atau harta karun).',
    fields: ['jenisLain', 'nilaiLain', 'biayaLain', 'haul', ['Acuan nisab', 'hargaEmas']],
    hide: (s) => ({ haul: s.jenisLain !== 'tambang', hargaEmas: s.jenisLain === 'rikaz', biayaLain: s.jenisLain !== 'sewa' }),
    calc: (s) => zakatLain({ haul: s.haul, jenis: s.jenisLain, nilai: s.nilaiLain, biaya: s.biayaLain, hargaEmas: s.hargaEmas }),
  },
  {
    id: 'fitrah', t: 'Fitrah', s: 'Per jiwa',
    title: 'Zakat fitrah', intro: 'Wajib bagi setiap muslim yang hidup di bulan Ramadan dan memiliki kelebihan makanan pada malam Idulfitri. Dibayar sebelum salat Id.',
    fields: ['jiwa', 'tarifFitrah'],
    calc: (s) => zakatFitrah({ jiwa: s.jiwa, tarif: s.tarifFitrah }),
  },
  {
    id: 'fidyah', t: 'Fidyah', s: 'Ganti puasa',
    title: 'Fidyah', intro: 'Bagi yang tidak mampu berpuasa dan tidak dapat menggantinya: lansia, sakit menahun, atau ibu hamil dan menyusui (menurut sebagian ulama).',
    fields: ['hari', 'orang', 'tarifFidyah'],
    calc: (s) => fidyah({ hari: s.hari, orang: s.orang, tarif: s.tarifFidyah }),
  },
];
const TAB_BY_ID = Object.fromEntries(TABS.map((t) => [t.id, t]));

// ---------- State ----------
const S = {};
const saved = new Map();
function switchTab(next) {
  saved.set(tab,{...S});
  for(const k of Object.keys(S)) delete S[k];
  Object.assign(S,DEFAULTS,saved.get(next));
  tab=next;
}
const DEFAULTS = Object.fromEntries(Object.entries(F).filter(([, f]) => f.def !== undefined).map(([k, f]) => [k, f.def]));
Object.assign(S, DEFAULTS);
let tab = 'penghasilan';

const parseRp = (s) => Number(String(s ?? '').replace(/[^\d]/g, '')) || 0;
const parseNum = (s) => {
  const t = String(s ?? '').trim();
  if (!t) return 0;
  // Format Indonesia: titik ribuan, koma desimal.
  const norm = t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : (/^\d{1,3}(\.\d{3})+$/.test(t) ? t.replace(/\./g, '') : t);
  const v = Number(norm.replace(/[^\d.]/g, ''));
  return Number.isFinite(v) ? v : 0;
};
const fmtInput = (k, v) => {
  const f = F[k];
  if (!v) return '';
  if (f.type === 'rp') return Number(v).toLocaleString('id-ID');
  return Number(v).toLocaleString('id-ID', { maximumFractionDigits: f.int ? 0 : 3 });
};

// ---------- Render form ----------
function fieldHtml(k) {
  const f = F[k];
  const hint = f.hint ? `<p class="hint">${f.hint}</p>` : '';
  if (f.type === 'seg') {
    return `<div class="field" data-f="${k}"><span class="label">${esc(f.label)}</span><div class="seg" role="group" aria-label="${esc(f.label)}">${
      f.opts.map(([v, l]) => `<button type="button" data-k="${k}" data-v="${v}" aria-pressed="${S[k] === v}">${esc(l)}</button>`).join('')
    }</div>${hint}</div>`;
  }
  if (f.type === 'step') {
    return `<div class="field step-row" data-f="${k}"><span class="label" id="l_${k}">${esc(f.label)}</span>
      <div class="stepper big-step" role="group" aria-labelledby="l_${k}">
        <button type="button" class="dec" data-step="${k}" data-d="-1" aria-label="Kurangi">−</button>
        <input type="text" inputmode="numeric" id="f_${k}" data-k="${k}" value="${S[k] ?? 0}" ${f.readonly ? 'readonly tabindex="-1"' : ''} aria-label="${esc(f.label)}">
        <button type="button" class="inc" data-step="${k}" data-d="1" aria-label="Tambah">+</button>
      </div>${f.unit ? `<span class="step-unit">${esc(f.unit)}</span>` : ''}${hint}</div>`;
  }
  if (f.type === 'check') {
    return `<label class="check" data-f="${k}"><input type="checkbox" id="f_${k}" data-k="${k}" ${S[k] ? 'checked' : ''}><span>${esc(f.label)}</span></label>`;
  }
  const mode = f.type === 'rp' || f.int ? 'numeric' : 'decimal';
  const pre = f.type === 'rp' ? '<span class="pre">Rp</span>' : '';
  const unit = f.unit ? `<span class="unit">${esc(f.unit)}</span>` : '';
  return `<div class="field" data-f="${k}"><label for="f_${k}">${esc(f.label)}</label><div class="inp${pre ? ' has-pre' : ''}${unit ? ' has-unit' : ''}">${pre}<input type="text" inputmode="${mode}" id="f_${k}" data-k="${k}" placeholder="${esc(f.ph || '')}" value="${esc(fmtInput(k, S[k]))}">${unit}</div>${hint}</div>`;
}

function renderForm() {
  const t = TAB_BY_ID[tab];
  $('#formTitle').textContent = t.title;
  $('#intro').textContent = t.intro;
  let html = '';
  for (const item of t.fields) {
    if (Array.isArray(item)) {
      const [title, ...keys] = item;
      const open = keys.some((k) => S[k] && S[k] !== DEFAULTS[k]) ? ' open' : '';
      html += `<details class="more"${open}><summary>${esc(title)}</summary>${keys.map(fieldHtml).join('')}</details>`;
    } else html += fieldHtml(item);
  }
  $('#fields').innerHTML = html;
  for (const b of $$('#tabs button')) {
    const on = b.dataset.tab === tab;
    b.setAttribute('aria-selected', String(on));
    b.tabIndex = on ? 0 : -1;
  }
}

function applyHide() {
  const t = TAB_BY_ID[tab];
  const h = t.hide ? t.hide(S) : {};
  for (const el of $$('#fields [data-f]')) el.hidden = !!h[el.dataset.f];
}

// ---------- Render hasil ----------
function setHero(label, value, sub) {
  $('#heroLabel').textContent = label;
  $('#heroValue').textContent = value;
  $('#heroSub').textContent = sub || '';
  $('#dockLabel').textContent = label;
  $('#dockValue').textContent = value;
  $('#dockSub').textContent = sub || '';
}

function rowsHtml(rows) {
  let html = '<div class="rows">';
  for (const r of rows) {
    const cls = r.jenis === 'minus' ? 'line minus' : r.jenis === 'total' ? 'line total' : 'line';
    const val = r.jenis === 'info' ? esc(r.teks ?? '') : (r.jenis === 'minus' ? '− ' : '') + rp(r.nilai);
    html += `<div class="${cls}"><span>${esc(r.label)}</span><strong>${r.teks && r.jenis !== 'info' ? esc(r.teks) : val}</strong></div>`;
  }
  return html + '</div>';
}

function statusHtml(ok, text) {
  return `<p class="status ${ok ? 'ok' : 'no'}"><b>${ok ? 'Wajib zakat' : 'Belum wajib zakat'}</b>${text ? ` · ${esc(text)}` : ''}</p>`;
}

function meter(dasar, nisab) {
  if (!nisab) return '';
  const pct = Math.min(100, (dasar / nisab) * 100);
  return `<div class="meter" role="img" aria-label="Harta dibanding nisab ${fmtNum(pct, 0)}%"><span style="width:${pct}%"></span></div>
  <div class="meter-l"><span>${fmtNum((dasar / nisab) * 100, 0)}% dari nisab</span><span>Nisab ${rp(nisab)}</span></div>`;
}

function render() {
  const t = TAB_BY_ID[tab];
  applyHide();
  const mandatory = ['hargaEmas','hargaPerak','tarifFitrah','tarifFidyah','kali','kaliCicilan'];
  const missing = mandatory.find(k => t.fields.flat().includes(k) && !t.hide?.(S)[k] &&
    !(tab === 'emas' && !(k === 'hargaEmas' ? S.gramEmas : S.gramPerak)) && !(S[k] > 0));
  const trade = tab === 'ternak' && S.kandang;
  if (missing || trade) {
    const note = trade ? 'Untuk ternak usaha dalam kandang, gunakan menu Dagang.' : F[missing].label + ' harus lebih dari nol.';
    setHero(t.title, trade ? 'Pilih Dagang' : 'Lengkapi data', note);
    $('#status').textContent = '';
    $('#out').textContent = note;
    $('#result').dataset.printTitle = t.title;
    writeHash();
    return;
  }
  const r = t.calc(S);
  const isi = Object.keys(F).some((k) => t.fields.flat().includes(k) && F[k].type !== 'seg' && F[k].type !== 'check' && S[k] && S[k] !== DEFAULTS[k]);
  let html = '';
  let status = '';
  const notes = [];

  if (tab === 'penghasilan') {
    const per = r.perBulan ? 'per bulan' : 'per tahun';
    setHero('Zakat penghasilan ' + per, rp(r.zakat), `Nisab ${rp(r.nisab)} ${per}`);
    if (isi) status = statusHtml(r.wajib, r.wajib ? '2,5% dari penghasilan' : 'penghasilan di bawah nisab');
    html += meter(r.dasar, r.nisab) + rowsHtml(r.rows);
    notes.push(S.skema === 'emas'
      ? `Nisab 85 gram × ${rp(S.hargaEmas)} = ${rp(nisabEmas(S.hargaEmas))} per tahun${r.perBulan ? `, atau ${rp(r.nisab)} per bulan` : ''}.`
      : `${ACUAN.penghasilan.dasar}: nisab ${rp(ACUAN.penghasilan.nisabTahun)} per tahun atau ${rp(ACUAN.penghasilan.nisabBulan)} per bulan.`);
    notes.push('Zakat = 2,5% × penghasilan. Dasar: QS. Al-Baqarah 267, Fatwa MUI No. 3 Tahun 2003, PMA No. 31 Tahun 2019.');
    if (isi && !r.wajib && r.dasar > 0) notes.push('Belum mencapai nisab, tetapi tetap dianjurkan berinfak atau bersedekah.');
  } else if (tab === 'maal' || tab === 'dagang') {
    setHero(tab === 'maal' ? 'Zakat maal' : 'Zakat perdagangan', rp(r.zakat), `Nisab 85 g emas = ${rp(r.nisab)}`);
    if (isi) status = statusHtml(r.wajib, r.wajib ? '2,5% dari harta' : !r.capai ? 'harta di bawah nisab' : 'belum haul satu tahun');
    html += meter(r.dasar, r.nisab) + rowsHtml(r.rows);
    notes.push(tab === 'maal'
      ? 'Zakat = 2,5% × (harta simpanan − utang jatuh tempo), bila mencapai nisab dan sudah haul.'
      : 'Zakat = 2,5% × (kas + stok + piutang lancar − utang jangka pendek). Aset tetap seperti gedung dan peralatan tidak dihitung.');
    if (isi && r.capai && !r.haul) notes.push('Harta sudah mencapai nisab. Zakat wajib dibayar setelah genap satu tahun hijriah.');
  } else if (tab === 'emas') {
    setHero('Zakat emas dan perak', rp(r.zakat), r.wajib ? [r.emas.wajib && `${fmtNum(r.emas.zakatGram, 3)} g emas`, r.perak.wajib && `${fmtNum(r.perak.zakatGram, 3)} g perak`].filter(Boolean).join(' + ') : `Nisab emas 85 g = ${rp(nisabEmas(S.hargaEmas))}`);
    if (isi) status = statusHtml(r.wajib, r.wajib ? 'boleh dibayar dengan emas/perak atau uang senilai' : !r.capai ? 'di bawah nisab' : 'belum haul satu tahun');
    if (r.emas.gram) html += meter(r.emas.gram, ACUAN.emas.nisabGram).replace(/Nisab Rp [\d.]+/, 'Nisab 85 g');
    if (r.rows.length) html += rowsHtml(r.rows);
    else html += '<p class="empty">Isi berat emas atau perak yang disimpan.</p>';
    notes.push(`Nisab emas ${ACUAN.emas.nisabGram} gram dan perak ${ACUAN.perak.nisabGram} gram, masing-masing dihitung terpisah. Zakat 2,5% dari berat.`);
    notes.push('Untuk emas dan perak yang ingin digabung dengan tabungan dan investasi lain, gunakan tab Maal dan isi nilai rupiahnya.');
  } else if (tab === 'pertanian') {
    setHero('Zakat pertanian', r.zakat ? rp(r.zakat) : fmtKg(r.zakatKg), r.zakat ? `${fmtKg(r.zakatKg)} hasil panen` : `Nisab ${fmtKg(r.nisabKg)}`);
    if (isi) status = statusHtml(r.wajib, r.wajib ? `${tarifStr(r.tarif)} dari hasil panen` : 'hasil panen di bawah nisab');
    html += meter(n(S.hasilKg), r.nisabKg).replace(/Nisab Rp [\d.]+/, `Nisab ${fmtKg(r.nisabKg)}`) + rowsHtml(r.rows);
    notes.push(`Nisab 5 wasaq: ${ACUAN.pertanian.nisabGabahKg} kg gabah atau ${ACUAN.pertanian.nisabBerasKg} kg beras. Tarif 10% bila diairi hujan/sungai, 5% bila memakai irigasi berbiaya, 7,5% bila campuran (HR. Bukhari).`);
    notes.push('Zakat dihitung dari hasil bruto setiap panen dan boleh dibayar dalam bentuk hasil panen atau uang senilai.');
  } else if (tab === 'ternak') {
    const nama = S.jenisTernak === 'kambing' ? 'kambing/domba' : 'sapi/kerbau';
    setHero('Zakat peternakan', r.jumlahEkor ? `${r.jumlahEkor} ekor` : '0 ekor', r.zakat ? `Senilai ${rp(r.zakat)}` : `Nisab ${r.nisab} ekor ${nama}`);
    if (isi) status = statusHtml(r.wajib, r.wajib ? 'dibayar dengan hewan ternak' : !r.capai ? 'di bawah nisab' : 'belum haul satu tahun');
    html += meter(r.ekor, r.nisab).replace(/Nisab Rp [\d.]+/, `Nisab ${r.nisab} ekor`) + rowsHtml(r.rows);
    notes.push(S.jenisTernak === 'kambing'
      ? 'Kambing/domba: 40–120 ekor zakatnya 1 ekor, 121–200 ekor 2 ekor, 201–399 ekor 3 ekor, selanjutnya setiap 100 ekor 1 ekor.'
      : "Sapi/kerbau: setiap 30 ekor zakatnya 1 ekor tabi' (umur 1 tahun), setiap 40 ekor 1 ekor musinnah (umur 2 tahun).");
    notes.push('Syarat: digembalakan atau diternakkan untuk dikembangbiakkan, bukan dipekerjakan, dan sudah haul. Dasar: HR. Bukhari dan Abu Dawud.');
  } else if (tab === 'lain') {
    const j = S.jenisLain;
    setHero({ sewa: 'Zakat sewa properti', tambang: 'Zakat tambang', rikaz: 'Zakat rikaz' }[j], rp(r.zakat), j === 'rikaz' ? 'Tarif 20%, tanpa nisab dan haul' : `Nisab 85 g emas = ${rp(r.nisab)}`);
    if (isi) status = statusHtml(r.wajib, r.wajib ? `${tarifStr(r.tarif)} dari ${j === 'sewa' ? 'pendapatan bersih' : 'nilainya'}` : j === 'tambang' && !S.haul && r.dasar >= r.nisab ? 'belum haul' : 'di bawah nisab');
    if (j !== 'rikaz') html += meter(r.dasar, r.nisab);
    html += rowsHtml(r.rows);
    notes.push({
      sewa: 'Zakat properti yang disewakan dihitung dari pendapatan sewa bersih setahun, 2,5% bila mencapai nisab 85 gram emas. Nilai bangunannya sendiri tidak dizakati.',
      tambang: "Hasil tambang (ma'dan) seperti emas, perak, batu bara: 2,5% dari nilai hasil bila mencapai nisab, dibayar setelah haul (PMA 52/2014 Pasal 22).",
      rikaz: 'Rikaz adalah harta terpendam peninggalan masa lalu yang ditemukan. Zakatnya 20% (seperlima) saat ditemukan, tanpa nisab dan haul (HR. Bukhari dan Muslim).',
    }[j]);
  } else if (tab === 'fitrah') {
    setHero('Zakat fitrah', rp(r.zakat), `${r.jiwa} jiwa × ${rp(r.tarif)}`);
    html += rowsHtml(r.rows);
    notes.push(`${ACUAN.fitrah.dasar}: ${rp(ACUAN.fitrah.rupiah)} per jiwa, setara ${fmtNum(ACUAN.fitrah.berasKg)} kg atau ${fmtNum(ACUAN.fitrah.berasLiter)} liter beras premium.`);
    notes.push('Kepala keluarga membayarkan untuk dirinya dan orang yang ditanggungnya, termasuk bayi yang lahir sebelum terbenam matahari akhir Ramadan.');
  } else if (tab === 'fidyah') {
    setHero('Fidyah', rp(r.zakat), `${r.hari * r.orang} hari × ${rp(r.tarif)}`);
    html += rowsHtml(r.rows);
    notes.push(`${ACUAN.fidyah.dasar}: ${rp(ACUAN.fidyah.rupiah)} per hari per jiwa. Dasar: QS. Al-Baqarah 184.`);
    notes.push('Fidyah boleh dibayar dalam bentuk makanan pokok (1 mud ± 675 gram) atau makanan siap santap untuk satu fakir miskin per hari.');
  }

  $('#result').dataset.printTitle = 'Perhitungan ' + t.title.charAt(0).toLowerCase() + t.title.slice(1);
  $('#status').innerHTML = status;
  html += `<div class="formula">${notes.map(esc).join('<br><br>')}</div>`;
  $('#out').innerHTML = html;
  writeHash();
}
const n = (v) => (+v > 0 ? +v : 0);

let raf = 0;
function update() { cancelAnimationFrame(raf); raf = requestAnimationFrame(render); }

// ---------- URL ----------
function writeHash() {
  const t = TAB_BY_ID[tab];
  const p = new URLSearchParams();
  p.set('j', tab);
  for (const k of new Set(t.fields.flat())) {
    if (!F[k] || t.hide?.(S)[k]) continue;
    if (S[k] === DEFAULTS[k] || (S[k] === 0 && DEFAULTS[k] === undefined) || S[k] === undefined) continue;
    p.set(k, F[k].type === 'check' ? (S[k] ? '1' : '0') : S[k]);
  }
  const qs = p.toString();
  history.replaceState(null, '', qs === 'j=penghasilan' ? location.pathname : '#' + qs);
}
function readHash() {
  for(const k of Object.keys(S)) delete S[k];
  Object.assign(S, DEFAULTS);
  tab="penghasilan";
  const p = new URLSearchParams(location.hash.slice(1));
  if (Object.hasOwn(TAB_BY_ID,p.get('j'))) tab = p.get('j');
  for (const [k, v] of p) {
    const f = F[k];
    if (!Object.hasOwn(F,k) || !TAB_BY_ID[tab].fields.flat().includes(k)) continue;
    if (f.type === 'check') S[k] = v === '1';
    else if (f.type === 'seg') { if (f.opts.some(([o]) => o === v)) S[k] = v; }
    else if(Number.isFinite(+v) && +v>=0 && +v<=Number.MAX_SAFE_INTEGER) S[k] = +v;
  }
}

// ---------- Event ----------
function buildTabs() {
  $('#tabs').innerHTML = TABS.map((t) => `<button type="button" role="tab" data-tab="${t.id}" aria-selected="false"><span class="t">${t.t}</span><span class="s">${t.s}</span></button>`).join('');
  $('#tabs').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-tab]');
    if (!b || b.dataset.tab === tab) return;
    switchTab(b.dataset.tab); renderForm(); render();
  });
  $('#tabs').addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const i = TABS.findIndex((t) => t.id === tab);
    switchTab(TABS[(i + (e.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length].id);
    renderForm(); render();
    $(`#tabs button[data-tab="${tab}"]`).focus();
  });
}

const fields = $('#fields');
fields.addEventListener('click', (e) => {
  const st = e.target.closest('button[data-step]');
  if (st) {
    const k = st.dataset.step, f = F[k];
    S[k] = Math.max(f.min ?? 0, Math.min(f.max ?? 999, (+S[k] || 0) + +st.dataset.d));
    $('#f_' + k).value = S[k];
    update();
    return;
  }
  const b = e.target.closest('.seg button');
  if (!b) return;
  S[b.dataset.k] = b.dataset.v;
  for (const x of $$(`.seg button[data-k="${b.dataset.k}"]`)) x.setAttribute('aria-pressed', String(x === b));
  update();
});
fields.addEventListener('change', (e) => {
  if (e.target.type === 'checkbox') { S[e.target.dataset.k] = e.target.checked; update(); }
});
fields.addEventListener('input', (e) => {
  const el = e.target;
  const k = el.dataset.k;
  if (!k || el.type !== 'text') return;
  const f = F[k];
  el.setCustomValidity('');
  if (/[-−]/.test(el.value) || ((f.int || f.type==='rp' || f.type==='step') && el.value.includes(','))) {
    el.setCustomValidity('Gunakan angka positif sesuai satuan.');
    el.reportValidity();
    S[k]=0;
    el.value='';
    update();return;
  }
  if (f.type === 'step') {
    const v = Math.min(f.max ?? 999, parseRp(el.value));
    el.value = el.value === '' ? '' : v;
    S[k] = Math.max(f.min ?? 0, v);
  } else if (f.type === 'rp' || f.int) {
    const fromEnd = el.value.length - el.selectionStart;
    const v = parseRp(el.value);
    el.value = v ? v.toLocaleString('id-ID') : '';
    const pos = Math.max(0, el.value.length - fromEnd);
    el.setSelectionRange(pos, pos);
    S[k] = v;
  } else {
    S[k] = parseNum(el.value);
  }
  update();
});
fields.addEventListener('blur', (e) => {
  const el = e.target;
  const k = el.dataset?.k;
  if (k && F[k]?.type === 'num' && !F[k].int) el.value = fmtInput(k, S[k]);
  if (k && F[k]?.type === 'step') el.value = S[k];
}, true);

const examples = {
  penghasilan:{gaji:10000000}, maal:{tabungan:250000000,haul:true},
  emas:{gramEmas:100,haul:true}, dagang:{kas:50000000,stok:200000000,utangDagang:10000000,haul:true},
  pertanian:{hasilKg:1000,hargaKg:6500},ternak:{ekor:70,haul:true},
  lain:{nilaiLain:300000000,biayaLain:20000000},fitrah:{jiwa:4},fidyah:{hari:5,orang:2}
};
$('#sample').onclick = () => {
  for (const k of TAB_BY_ID[tab].fields.flat()) if(F[k]) S[k]=DEFAULTS[k]??0;
  Object.assign(S,examples[tab]);
  renderForm();render();toast('Data contoh dimuat');
};
$('#reset').onclick = () => {
  for (const k of new Set(TAB_BY_ID[tab].fields.flat())) { if (F[k]) S[k] = DEFAULTS[k] ?? 0; }
  renderForm(); render();
  toast('Isian dikosongkan');
};
$('#share').onclick = async () => {
  writeHash();
  try { await navigator.clipboard.writeText(location.href); toast('Tautan disalin'); }
  catch { prompt('Salin tautan ini:', location.href); }
};
$('#print').onclick = () => window.print();

// Daftar acuan di panduan
$('#acuanList').innerHTML = [
  `<li><strong>Penghasilan</strong>: nisab ${rp(ACUAN.penghasilan.nisabBulan)} per bulan atau ${rp(ACUAN.penghasilan.nisabTahun)} per tahun (${ACUAN.penghasilan.dasar}), tarif 2,5%.</li>`,
  `<li><strong>Maal, emas, perdagangan</strong>: nisab 85 gram emas, saat ini ± ${rp(nisabEmas())} (harga ${rp(ACUAN.emas.harga)}/g, ${ACUAN.emas.tanggal}). Tarif 2,5% setelah haul.</li>`,
  `<li><strong>Perak</strong>: nisab 595 gram, tarif 2,5%.</li>`,
  `<li><strong>Pertanian</strong>: nisab 653 kg gabah atau 520 kg beras, tarif 10% (tadah hujan) atau 5% (berbiaya).</li>`,
  `<li><strong>Peternakan</strong>: nisab 30 ekor sapi/kerbau atau 40 ekor kambing/domba, dibayar dengan hewan.</li>`,
  `<li><strong>Sewa properti dan tambang</strong>: nisab 85 gram emas, 2,5%. <strong>Rikaz</strong>: 20% tanpa nisab.</li>`,
  `<li><strong>Zakat fitrah</strong>: ${rp(ACUAN.fitrah.rupiah)} per jiwa atau 2,5 kg beras. <strong>Fidyah</strong>: ${rp(ACUAN.fidyah.rupiah)} per hari (${ACUAN.fitrah.dasar}).</li>`,
].join('');
$('#chipEmas').textContent = `Emas ${rp(ACUAN.emas.harga)}/g`;

// Tema (sama dengan pajak.agung.my.id)
const themeBtn = $('#theme');
function applyTheme(t) {
  if (t) root.dataset.theme = t; else delete root.dataset.theme;
  const dark = t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  themeBtn.setAttribute('aria-label', dark ? 'Ganti ke mode terang' : 'Ganti ke mode gelap');
  themeBtn.textContent = dark ? '☀' : '☾';
  $('meta[name="theme-color"]').content = dark ? '#17112b' : '#ff8a3c';
}
applyTheme(localStorage.getItem('theme'));
themeBtn.addEventListener('click', () => {
  const dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  const next = dark ? 'light' : 'dark';
  localStorage.setItem('theme', next);
  applyTheme(next);
});

// Dock ringkasan di layar kecil
const dock = $('#dock');
dock.addEventListener('click', () => $('#result').scrollIntoView({ behavior: 'smooth', block: 'start' }));
if ('IntersectionObserver' in window) {
  new IntersectionObserver(([e]) => dock.classList.toggle('hide', e.isIntersecting), { threshold: 0.15 }).observe($('#result'));
}

$('#year').textContent = new Date().getFullYear();
readHash();
buildTabs();
renderForm();
render();
addEventListener('hashchange', () => { readHash(); renderForm(); render(); });

