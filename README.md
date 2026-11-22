# Final Project Cloud Computing: Portal Pendaftaran Lomba & Acara

Aplikasi web modern berbasis arsitektur **Micro-Service Ready** yang dibangun menggunakan **Express.js (Node.js)** untuk backend, **React SPA + Tailwind CSS** untuk antarmuka pengguna, dan **PostgreSQL** sebagai sistem basis data relasional. Proyek ini siap dideploy ke cloud environment menggunakan **Docker & Docker Compose**.

---

## 🏗️ Arsitektur Sistem

```
cloud-computing/
├── backend/                  # RESTful API Service (Node.js & Express.js)
│   ├── src/
│   │   ├── config/           # Database Connection Pool (PostgreSQL)
│   │   ├── controllers/      # Logika Bisnis & Transaksi Database
│   │   ├── middleware/       # Autentikasi JWT & Role Authorization (Admin/User)
│   │   ├── routes/           # Endpoint Routing API
│   │   ├── app.js            # Express Server Configuration
│   │   └── index.js          # Entry Point Listener
│   ├── Dockerfile            # Containerization Backend
│   └── package.json
│
├── frontend/                 # Client Single Page Application (React + Vite + Tailwind CSS)
│   ├── src/
│   │   ├── components/       # Komponen UI (Navbar, Footer, ProtectedRoute)
│   │   ├── context/          # Global State Management (AuthContext)
│   │   ├── pages/            # Halaman Web (Home, Detail, Pendaftaran, Tiket, Admin)
│   │   ├── services/         # Axios API Client dengan Interceptor JWT
│   │   ├── App.jsx           # Client-Side Routing
│   │   └── main.jsx
│   ├── Dockerfile            # Multi-stage Containerization (Nginx Alpine)
│   └── vite.config.js
│
└── deployment/               # Cloud & Container Orchestration
    ├── database/
    │   └── init.sql          # Skema DDL & Data Awal (Seed Data)
    └── docker-compose.yml    # Orkestrasi Database, Backend, & Frontend
```

---

## 🌟 Fitur Utama

1. **Katalog & Detail Lomba:** Menampilkan daftar perlombaan yang tersedia lengkap dengan status keterisian kuota secara realtime.
2. **Pendaftaran Transaksional:** Sistem registrasi peserta dengan mekanisme *Database Lock / Transaction* (`BEGIN ... FOR UPDATE ... COMMIT`) untuk mencegah overbooking kuota lomba.
3. **Penerbitan Kode Tiket Unik:** Setiap pendaftar otomatis memperoleh kode konfirmasi alfanumerik unik (contoh: `REG-XXXXXX`).
4. **Autentikasi & Otorisasi:**
   - Enkripsi password menggunakan `bcryptjs`.
   - Autentikasi sesi menggunakan stateless `JSON Web Token (JWT)`.
   - Pemisahan hak akses antara Role `user` (pendaftaran dan tiket) dan `admin` (manajemen lomba dan peserta).
5. **Admin Panel:** Dashboard untuk admin mengelola data lomba (Tambah, Edit, Hapus) dan memantau daftar seluruh peserta pendaftar.
6. **Health Check Endpoint:** Endpoint `/health` pada backend untuk pemantauan kesehatan container oleh Cloud Load Balancer.

---

## 🗄️ Database Schema & Akun Bawaan

Database telah diinisialisasi melalui `deployment/database/init.sql`:

### Akun Bawaan (Demo):
| Role | Username | Password | Deskripsi |
|---|---|---|---|
| **Admin** | `admin` | `admin123` | Akses penuh dashboard admin & manajemen lomba |
| **User (Peserta)** | `peserta` | `user123` | Akun peserta untuk mendaftar lomba & melihat tiket |

> 📖 **Panduan Detail per Komponen:**
> - Untuk panduan kontrol Azure VM & REST API, lihat [backend/README.md](backend/README.md).
> - Untuk panduan antarmuka web dan alur penggunaan, lihat [frontend/README.md](frontend/README.md).

---

## 🚀 Panduan Menjalankan Aplikasi

### Opsi 1: Menggunakan Docker Compose (Direkomendasikan untuk Cloud)

Pastikan **Docker Desktop** sudah berjalan, kemudian jalankan:

```bash
cd deployment
docker compose up -d --build
```

Setelah proses build selesai:
- **Frontend App:** Buka [http://localhost](http://localhost) (Port 80)
- **Backend API:** Buka [http://localhost:5000](http://localhost:5000)
- **Database PostgreSQL:** Port 5432

Untuk menghentikan container:
```bash
docker compose down
```

---

### Opsi 2: Menjalankan Secara Lokal (Development Mode)

#### 1. Nyalakan Database PostgreSQL
Jalankan container database saja melalui Docker:
```bash
cd deployment
docker compose up -d database
```

#### 2. Jalankan Backend
```bash
cd backend
npm install
npm run dev
```
*Backend berjalan di `http://localhost:5000`.*

#### 3. Jalankan Frontend
Buka terminal baru:
```bash
cd frontend
npm install
npm run dev
```
*Frontend berjalan di `http://localhost:5173`.*

---

## 📡 Daftar Endpoint API

### Autentikasi (`/api/auth`)
- `POST /api/auth/register` - Registrasi akun peserta baru
- `POST /api/auth/login` - Login dan dapatkan token JWT
- `GET /api/auth/me` - Ambil profil pengguna aktif *(Harus menyertakan Bearer Token)*

### Lomba (`/api/lomba`)
- `GET /api/lomba` - Ambil semua daftar kompetisi (Publik)
- `GET /api/lomba/:id` - Ambil detail satu lomba (Publik)
- `POST /api/lomba` - Tambah lomba baru *(Admin only)*
- `PUT /api/lomba/:id` - Perbarui data lomba *(Admin only)*
- `DELETE /api/lomba/:id` - Hapus data lomba *(Admin only)*

### Pendaftaran (`/api/pendaftaran`)
- `POST /api/pendaftaran` - Mendaftar lomba *(User login)*
- `GET /api/pendaftaran/my` - Riwayat pendaftaran & tiket milik user *(User login)*
- `GET /api/pendaftaran/all` - Seluruh data pendaftar *(Admin only)*
- `GET /api/pendaftaran/verify/:code` - Cek validitas tiket berdasarkan kode konfirmasi (Publik)
