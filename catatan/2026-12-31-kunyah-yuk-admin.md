# Kunyah Yuk! Admin — implementasi web admin

## Konteks
Pemilik meminta implementasi rancangan `Rancangan Website Admin Kunyah Yuk.html` + `ARSITEKTUR.md` (Downloads) menjadi aplikasi web di `~/Projects/kunyah-yuk-admin`. Isi: pencatatan pesanan Shopee manual, jadwal kirim, belanja, laporan, pengaturan.

## Keputusan atau temuan
- Stack: Next.js 15 App Router + Server Actions, TypeScript, Tailwind v4, Supabase (Auth + Postgres + RLS), Zod, exceljs.
- Supabase: proyek `kunyah-yuk-admin` ref `aqiymabqmsgivwjvoilx` (ACTIVE). Proyek `web-porto` dihapus (slot penuh) dan `washly-laundry-app` dijeda sementara atas persetujuan pemilik. Slot gratis hanya 2 proyek aktif; ingat menjeda/menghapus proyek lain bila perlu.
- Rumus dihitung di database: trigger `orders_before_write` menyalin potongan & menghitung `ship_by` via `compute_ship_by` (zona Asia/Jakarta, lewati libur & Minggu jika `ship_on_sunday` mati). View `v_orders` menghitung `gross`, `items`, `net_income`, `reminder`.
- Uang disimpan sebagai integer rupiah; waktu `timestamptz`, dibaca di Asia/Jakarta.
- RLS: `is_staff()` baca/tulis staf, `is_owner()` untuk hapus pesanan, belanja, laporan, pengaturan. Trigger `handle_new_user` membuat profil saat signup; akun pertama jadi pemilik.
- Brand UI memakai palet Kunyah Yuk (kuning #FFC629, oranye #FF7A3D, cream #FFF7E8, coklat #3A2E21).
- Akun pemilik awal sudah dibuat untuk verifikasi; kredensial disampaikan langsung ke pemilik, sebaiknya password diganti lewat dashboard Supabase.

## Alasan
- Spesifikasi ARSITEKTUR menetapkan perhitungan di DB agar konsisten di semua halaman; form hanya pratinjau.
- Komponen UI dibuat sendiri dengan Tailwind (tanpa menyalin aset Qiscus).

- Lanjutan yang sudah dikerjakan: filter periode laporan + baris Total, tab daftar kirim Hari ini, pengelompokan bulan di Semua pesanan, logo toko di Supabase Storage (`store-assets`), tambah/hapus admin via service role, script `scripts/import-sheet.ts`, tes Vitest (money & ship-by). Lolos typecheck/lint/build/test.
- Service role key ada di berkas env lokal (server saja; jangan di-commit) untuk fitur akun & script impor.

## Deploy
- Repo GitHub: `fanugraha/shopee-admin` (branch `main`, remote `origin`), commit awal sudah di-push.
- Vercel project: `fajar-ari-ns-projects/kunyah-yuk-admin`, terhubung ke repo GitHub, production URL https://kunyah-yuk-admin.vercel.app
- Env var Vercel (production, preview, development): URL Supabase, anon key (config), service role key (secret).
- Login production diuji berhasil (akun pemilik awal).

## Langkah berikutnya
- Ganti password akun pemilik / tambah fitur ubah password.
- Kandidat lanjutan: deploy Vercel, migrasi komponen ke shadcn/ui + React Hook Form + TanStack Table bila diinginkan, struktur folder mengikuti pohon ARSITEKTUR persis.
- Pertimbangkan mengaktifkan kembali `washly-laundry-app` setelah proyek selesai.
