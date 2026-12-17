# Kalkulator Zakat

Kalkulator zakat berbasis web statis, tanpa server dan tanpa dependensi. Live: https://zakat.agung.my.id

## Jenis zakat

- **Penghasilan / profesi**: per bulan atau per tahun, nisab SK Ketua BAZNAS No. 15 Tahun 2026 (Rp 7.640.144/bulan, Rp 91.681.728/tahun) atau 85 g emas harga hari ini; opsional dikurangi kebutuhan pokok.
- **Maal**: tabungan, deposito, emas (nilai), saham/reksa dana, piutang, aset yang diniatkan dijual, dikurangi utang jatuh tempo. Nisab 85 g emas, haul.
- **Emas dan perak**: dalam gram, nisab 85 g emas dan 595 g perak, dihitung terpisah.
- **Perdagangan**: kas + stok + piutang lancar − utang jangka pendek.
- **Pertanian**: nisab 653 kg gabah / 520 kg beras, 10% tadah hujan, 5% berbiaya, 7,5% campuran.
- **Peternakan**: sapi/kerbau (tabi' dan musinnah) dan kambing/domba.
- **Lainnya**: sewa properti (2,5% pendapatan bersih), tambang (2,5%), rikaz (20%).
- **Zakat fitrah** Rp 50.000/jiwa dan **fidyah** Rp 65.000/hari (SK Ketua BAZNAS No. 14 Tahun 2026).

Tautan bisa dibagikan (isian tersimpan di URL), cetak/PDF, mode gelap, dan PWA (bisa dipasang dan dipakai offline).

Referensi: BAZNAS (bayarzakat.baznas.go.id, baznas.go.id/kalkulatorzakat), Dompet Dhuafa, Lazismu, Rumah Zakat, NU Care-LAZISNU.

## Memperbarui acuan

Semua angka acuan ada di `ACUAN` pada `public/assets/zakat.js`:

- `emas.harga` / `perak.harga` beserta `tanggal`: harga default per gram (pengguna tetap bisa mengubahnya di form).
- `penghasilan`: nisab dari SK Ketua BAZNAS terbaru (biasanya terbit Februari).
- `fitrah` dan `fidyah`: dari SK Ketua BAZNAS menjelang Ramadan.

Setelah mengubah, jalankan tes dan naikkan `VERSION` di `public/sw.js`.

## Pengembangan

```bash
npm test          # uji mesin hitung (Node 18+)
npm run dev       # server lokal di http://localhost:8766
```

Struktur:

- `public/assets/zakat.js`: mesin hitung dan acuan (ES module, dipakai di browser dan Node)
- `public/assets/app.js`: antarmuka (form dibangun dari definisi field per tab)
- `public/assets/style.css`: gaya, mengikuti desain pajak.agung.my.id dan waris.agung.my.id (font Plus Jakarta Sans, `public/fonts/`)
- `test/zakat.test.mjs`: tes
- PWA: `public/manifest.webmanifest`, `public/sw.js`, ikon di `public/icons/`

## Deploy

Di-deploy sebagai Cloudflare Worker (static assets) dengan custom domain `zakat.agung.my.id`:

```bash
npx wrangler deploy
```
