# Portal Supplier PT Kimpai Dyna Tube

Portal supplier untuk login dan melihat daftar CAPA dari backend Laravel.

## Konfigurasi API

Salin `.env.example` menjadi `.env.local`, lalu atur `NEXT_PUBLIC_API_BASE_URL` ke base URL backend Laravel yang dapat dijangkau browser. Isi base URL tanpa akhiran `/api`, misalnya `http://localhost:8000` untuk pengembangan lokal.

Untuk production, gunakan URL HTTPS dan konfigurasi CORS Laravel agar mengizinkan origin portal serta header `Authorization`, `Accept`, dan `Content-Type`. Jangan gunakan `localhost` sebagai alamat API pada portal yang di-host karena alamat itu menunjuk ke komputer supplier.

Nilai `NEXT_PUBLIC_API_BASE_URL` dimasukkan ke bundle browser saat build; atur nilainya sebelum menjalankan `npm run build`. Setelah mengubah `.env.local` saat development, jalankan ulang dev server.

## Menjalankan portal

```bash
npm install
npm run dev
```

Login menggunakan `POST /api/supplier/capas/login`. Setelah berhasil, portal mengambil daftar CAPA melalui `GET /api/supplier/capas` dengan token Bearer, dan mengakhiri sesi melalui `POST /api/supplier/capas/logout`.

Token disimpan di memori halaman saja; jika halaman dimuat ulang, supplier perlu login kembali.
