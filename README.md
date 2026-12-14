# Portal Supplier PT Kimpai Dyna Tube

Portal supplier untuk login dan melihat daftar CAPA dari backend Laravel.

## Konfigurasi API

Salin `.env.example` menjadi `.env.local`, lalu atur `NEXT_PUBLIC_API_BASE_URL` ke base URL backend Laravel yang dapat dijangkau browser. Isi base URL tanpa akhiran `/api`, misalnya `http://127.0.0.1:8000` untuk pengembangan lokal. Buka portal lokal melalui `http://127.0.0.1:3000` agar hostname cookie sama dengan API; QualiSync harus mengizinkan origin tersebut di `CAPA_FRONTEND_ORIGINS`. Untuk deployment di belakang gateway yang meneruskan API pada origin yang sama, gunakan path seperti `/qualisync`.

Untuk production, gunakan HTTPS dan API same-origin seperti `/qualisync`. Login menggunakan cookie `HttpOnly`, `Secure`, dan `SameSite=Lax`; browser tidak menyimpan Bearer token di JavaScript. Backend harus mengatur `CAPA_FRONTEND_ORIGINS` ke origin portal yang tepat dan cookie path ke `/qualisync/api/supplier/capas`. Untuk development, API beda origin tetapi masih satu site dapat memakai CORS dengan origin eksplisit dan credentials. Hindari API beda site karena cookie `SameSite=Lax` tidak akan dikirim pada request lintas-site. Jangan gunakan `localhost` sebagai alamat API pada portal yang di-host karena alamat itu menunjuk ke komputer supplier.

Nilai `NEXT_PUBLIC_API_BASE_URL` dimasukkan ke bundle browser saat build; atur nilainya sebelum menjalankan `npm run build`. Setelah mengubah `.env.local` saat development, jalankan ulang dev server.

## Deployment lokal

`compose.yaml` membangun portal di `/capa` dan menghubungkan container hanya ke network Nginx `developer-box_default`. Container tidak menerbitkan host port dan tidak memasang volume. Vhost HTTPS `apps.kimpaidyna.com` meneruskan `/capa` ke gateway lokal dan membatasi akses menggunakan ACL internal yang sama dengan `/qualisync`. API QualiSync diakses melalui path same-origin `/qualisync`.

Jalankan dari direktori proyek:

```bash
docker compose -p capa -f compose.yaml up -d --build
```

Gateway lokal meneruskan `/capa/` ke portal dan `/qualisync/api/` ke API QualiSync. DNS internal (misalnya static DNS MikroTik) perlu mengarahkan `apps.kimpaidyna.com` ke IP internal server; sertifikat HTTPS yang tersedia dipakai oleh vhost yang sama.

## Menjalankan portal

```bash
npm install
npm run dev
```

Login menggunakan `POST /api/supplier/capas/login`. Pada browser baru atau setelah masa kepercayaan berakhir, setelah kata sandi benar masukkan kode OTP enam digit yang dikirim ke email terdaftar. Browser yang sudah diverifikasi dapat masuk dengan kata sandi saja selama 24 jam; QualiSync memberi respons login langsung dan portal menggunakan cookie sesi. Setelah OTP diverifikasi, QualiSync juga memberi cookie sesi yang hanya berlaku untuk rute API CAPA. Portal menggunakan cookie untuk mengambil data dan mengirim tanggapan. Logout mencabut token server dan menghapus cookie. Fitur OTP tidak menambahkan migrasi database khusus pada portal.

Data supplier non-rahasia disimpan di `sessionStorage` untuk memulihkan tampilan setelah halaman dimuat ulang; rahasia autentikasi tetap berada di cookie `HttpOnly`.
