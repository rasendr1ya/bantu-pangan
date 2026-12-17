# Bantu Pangan

Prototype web app mobile-first untuk berbagi makanan berlebih yang masih layak konsumsi, dari warga untuk warga. Pemberi memposting makanan, penerima menemukannya lewat peta **Radar**, lalu keduanya berkoordinasi lewat chat realtime.

## Stack

- Next.js 16 (App Router) + TypeScript + Tailwind CSS v4
- Supabase: Auth, Postgres + RLS, Storage, Realtime
- Leaflet + react-leaflet dengan tile OpenStreetMap
- Vercel untuk deploy

## Menjalankan lokal

1. Salin `.env.local.example` menjadi `.env.local` lalu isi:

   ```bash
   NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=<publishable-or-anon-key>
   ```

   Jangan pernah memakai `service_role` key di aplikasi client.

2. Di Supabase SQL Editor, jalankan `supabase/schema.sql` (tabel, RLS, RPC, bucket storage, realtime).

3. Di Supabase Dashboard, buka **Authentication > Sign In / Providers > Email** dan matikan **Confirm email** agar pendaftaran langsung mendapat sesi.

4. Jalankan:

   ```bash
   npm install
   npm run dev
   ```

   Buka `http://localhost:3000`.

## Akun demo

Halaman `/demo` membuat data contoh fiktif (8 postingan Bu Sari di sekitar Surabaya) lalu masuk sebagai salah satu akun:

| Peran   | Email                       | Kata sandi |
| ------- | --------------------------- | ---------- |
| Pemberi | `sari@bantupangan.demo`     | `demo12345`|
| Penerima| `andi@bantupangan.demo`     | `demo12345`|

Skenario 2 perangkat: masuk sebagai Bu Sari di laptop dan Andi di HP. Andi klaim 2 nasi kotak, Sari setujui, alamat persis dan nomor telepon terbuka untuk Andi, chat teks/foto/shareloc, lalu Sari tandai selesai. Sisa nasi kotak menjadi 8.

## Halaman

- `/` landing, `/login`, `/register`, `/demo`
- `/profile` profil + kontak privat + foto
- `/food/new` posting makanan (wajib profil lengkap)
- `/radar` peta makanan sekitar + filter
- `/food/[id]` detail, klaim, persetujuan pemberi, alamat persis setelah disetujui
- `/activity` postingan saya dan klaim saya
- `/chat`, `/chat/[claimId]` chat realtime (teks, foto, shareloc)

## Privasi & keamanan

- RLS aktif di semua tabel.
- `post_locations` dan `profile_private` hanya terbaca oleh pemilik atau penerima yang klaimnya berstatus `accepted`.
- Klaim dan persetujuan berjalan lewat RPC atomik (`submit_claim`, `respond_claim`, `close_post`).
- Foto chat disimpan di bucket privat dan diakses lewat signed URL.
- Alamat persis dan nomor telepon tetap tersembunyi sampai klaim disetujui.

## Scripts

```bash
npm run dev      # development server
npm run build    # production build
npm run start    # jalankan hasil build
npm run lint     # ESLint
```

## Kredit peta

© OpenStreetMap contributors. Peta menampilkan atribusi OpenStreetMap di Radar, pemilih lokasi, dan shareloc chat.
