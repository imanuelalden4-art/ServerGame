# Module Server Side: Platform Game Browser (MVP)

Platform game browser. Developer mengunggah game (ZIP), player memainkannya langsung di browser, dan administrator mengelola user.

- **Backend:** REST API dengan Laravel, MySQL, dan Laravel Sanctum
- **Frontend:** React (Vite) dengan React Router (hash routing)

## Kebutuhan

- PHP 8.2 atau lebih baru, dengan ekstensi `zip` dan `pdo_mysql` aktif
- Composer
- MySQL (misalnya lewat XAMPP)
- Node.js dan npm

## Menjalankan Backend

1. Buat database `lks_server`, lalu import file SQL dari soal (`lks-server.sql`).
2. Masuk ke folder backend dan install dependensi:

   ```bash
   cd backend
   composer install
   ```

3. Salin file environment dan atur database:

   ```bash
   copy .env.example .env      # Windows
   cp .env.example .env        # Mac / Linux
   ```

   Isi bagian database di `.env`:

   ```
   DB_CONNECTION=mysql
   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_DATABASE=lks_server
   DB_USERNAME=root
   DB_PASSWORD=
   ```

4. Buat application key:

   ```bash
   php artisan key:generate
   ```

5. Pastikan `extension=zip` aktif di `php.ini` (dibutuhkan untuk upload ZIP game).
6. Jalankan server:

   ```bash
   php artisan serve
   ```

   API tersedia di `http://127.0.0.1:8000/api/v1`.

> Jangan menjalankan `php artisan migrate` biasa atau `migrate:fresh`. Struktur dan data database berasal dari `lks-server.sql`. Tabel `personal_access_tokens` perlu kolom `expires_at`:
>
> ```sql
> ALTER TABLE personal_access_tokens
> ADD COLUMN expires_at TIMESTAMP NULL DEFAULT NULL;
> ```

## Menjalankan Frontend

### Mode development

```bash
cd frontend
npm install
```

Buat file `frontend/.env`:

```
VITE_API_URL=http://127.0.0.1:8000
```

Lalu jalankan:

```bash
npm run dev
```

### Build production

```bash
npm run build
npm run preview
```

Hasil build berada di `frontend/build`. Nilai `VITE_API_URL` tertanam saat build, jadi pastikan sudah benar sebelum build.

## Akun Uji

| Peran | Username | Password |
|---|---|---|
| Administrator | `admin1` | `hellouniverse1!` |
| Administrator | `admin2` | `hellouniverse2!` |
| Developer | `dev1` | `hellobyte1!` |
| Developer | `dev2` | `hellobyte2!` |
| Player | `player1` | `helloworld1!` |
| Player | `player2` | `helloworld2!` |

## Fitur

### Backend

- Autentikasi: signup, signin, signout dengan token Sanctum
- Manajemen user oleh admin: lihat, buat, ubah, hapus, blokir, buka blokir
- Game: daftar dengan paginasi dan sortir, buat, detail, ubah, hapus
- Upload versi game (ZIP) dengan nomor versi otomatis
- Penyajian file game di `/games/:slug/:version/`
- Skor: kirim skor, skor tertinggi per player
- Format error seragam: 400 (validasi), 401, 403 (termasuk user diblokir), 404

### Frontend

- Sign Up, Sign In, Sign Out dengan alert error
- Menu berbeda untuk administrator dan user
- Home, List Admin, List User (create, update, delete, block, unblock)
- Discover Games dengan infinite scroll dan sortir
- Detail Game: game di iframe dan highscore yang diperbarui otomatis
- User Profile: authored games dan highscores
- Manage Game: ubah judul dan deskripsi, upload ZIP, hapus dengan konfirmasi

## Ringkasan Endpoint

Semua endpoint berada di bawah `/api/v1`.

| Method | Path | Akses |
|---|---|---|
| POST | `/auth/signup` | Publik |
| POST | `/auth/signin` | Publik |
| POST | `/auth/signout` | Token |
| GET | `/admins` | Admin |
| GET, POST | `/users` | Admin |
| PUT, DELETE | `/users/:id` | Admin |
| PUT | `/users/:id/block`, `/users/:id/unblock` | Admin (tambahan) |
| GET | `/users/:username` | Token |
| GET | `/games`, `/games/:slug`, `/games/:slug/scores` | Publik |
| POST | `/games` | Token |
| PUT, DELETE | `/games/:slug` | Token (author) |
| POST | `/games/:slug/upload` | Token lewat form field `token` (author) |
| POST | `/games/:slug/scores` | Token |
| GET | `/games/:slug/:version/` | Publik (file game) |

Token dikirim lewat header `Authorization: Bearer <token>`. Khusus upload, token dikirim sebagai form field `token`.

## Catatan Implementasi

- Admin tersimpan di tabel `administrators`, user di tabel `users`. Signin mengecek kedua tabel.
- Status blokir memakai kolom `deleted_at` dan `delete_reason` di tabel `users`.
- Endpoint block dan unblock ditambahkan sendiri karena dibutuhkan frontend namun tidak ada di spesifikasi.
- File game hasil upload disimpan di `backend/public/games/{slug}/{versi}/`.
- Frontend memakai hash routing agar halaman tetap bisa di-refresh dari folder `build`.

## Pengujian

Endpoint dapat diuji dengan Postman collection dan environment dari soal. Atur variabel domain ke `http://127.0.0.1:8000`.
