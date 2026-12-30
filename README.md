# Kunyah Yuk! Admin

Website internal untuk mencatat pesanan Shopee, mengatur pengiriman harian, dan pembukuan sederhana.
Spesifikasi lengkap ada di `~/Downloads/ARSITEKTUR.md`.

## Fitur

- **Hari ini** — pengingat batas kirim, jumlah pesanan (hari ini / terlambat / besok / di jalan), daftar kirim dengan tombol *Sudah dikirim* + isi resi, ringkasan bulan ini.
- **Semua pesanan** — tabel, saringan status, pencarian nama/resi/no. pesanan, unduh Excel.
- **Tambah pesanan** — form dengan produk dinamis, harga otomatis, pratinjau potongan Shopee & jadwal kirim.
- **Detail pesanan** — ubah status, isi resi, riwayat status, hapus (pemilik).
- **Belanja** — catat pengeluaran per kategori, ringkasan kategori.
- **Laporan** — filter periode (bulan ini / 3 bulan / tahun ini), omzet, pendapatan bersih, belanja, untung, dana tertahan; tabel per bulan + baris Total, per produk, per kategori; unduh Excel.
- **Pengaturan** — toko, logo (Supabase Storage) & potongan Shopee; produk & harga; jadwal kirim & hari libur; kategori belanja; akun (tambah admin, atur peran, hapus admin).

Peran: **pemilik** (semua fitur) dan **admin** (pesanan & daftar kirim, tanpa ringkasan uang/belanja/laporan/pengaturan).

## Stack

Next.js 15 (App Router, Server Actions) · TypeScript · Supabase (Postgres, Auth, RLS) · Tailwind CSS v4 · Zod · exceljs · Lucide.

## Database

Proyek Supabase: `kunyah-yuk-admin` (ref `aqiymabqmsgivwjvoilx`, region `ap-southeast-1`).

Migrasi ada di `supabase/migrations/` (tabel, fungsi `compute_ship_by`, trigger `orders_before_write`, view `v_orders`/`v_monthly_report`/`v_product_sales`, RLS) dan seed di `supabase/seed.sql`.

```bash
npx supabase link --project-ref aqiymabqmsgivwjvoilx
npx supabase db push
```

Perhitungan penting (batas kirim, potongan, pendapatan) dihitung di database. `lib/money.ts` hanya untuk pratinjau form.

## Menjalankan

```bash
npm install
npm run dev      # http://localhost:3000
npm run build
npm run lint
npm run typecheck
npm test         # Vitest: hitungan potongan & batas kirim
```

Salin `.env.example` menjadi `.env.local` lalu isi `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY`.

## Akun

Halaman `/login` mendukung masuk dan daftar. Akun pertama yang mendaftar otomatis menjadi **pemilik**; akun berikutnya **admin** (peran bisa diubah di Pengaturan → Akun). `SUPABASE_SERVICE_ROLE_KEY` hanya untuk script lokal, jangan dipakai di aplikasi.

## Impor dari Google Sheet

Ekspor tab **Pesanan** dan **Belanja** dari Google Sheet ke CSV, lalu:

```bash
npm run import:sheet -- --orders Pesanan.csv --expenses Belanja.csv
```

Kolom dibaca (huruf besar/kecil bebas, pemisah koma/titik-koma/tab): Tanggal, Jam (atau "Tanggal + Jam"), No. Resi, Nama Customer, No. Pesanan, Produk, Jumlah, Harga Shopee, Status, Uang Diterima, Catatan. Baris dengan No. Pesanan sama digabung jadi satu pesanan; nomor yang sudah ada dilewati. Script membaca service role key dari berkas env lokal (jangan dipakai di aplikasi).

## Tes

`tests/money.test.ts` (potongan 23% + Rp1.250 → contoh Rp66.700) dan `tests/ship-by.test.ts` (13.59 / 14.00 / Sabtu sore / hari Minggu / tanggal libur). Logika batas kirim di database tetap sumber kebenaran; fungsi TS di `lib/dates.ts` mencerminkan aturan yang sama.
