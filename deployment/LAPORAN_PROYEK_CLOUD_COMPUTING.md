# LAPORAN PROYEK AKHIR MATA KULIAH CLOUD COMPUTING

## **MyTicket: Platform Manajemen & Pemesanan Tiket Acara Berbasis Arsitektur Hybrid Multi-Cloud (Vercel & Microsoft Azure)**

---

| Informasi | Detail |
| :--- | :--- |
| **Nama Aplikasi** | **MyTicket** (Portal Pendaftaran Lomba, Acara, & E-Ticketing) |
| **Mata Kuliah** | Komputasi Awan (*Cloud Computing*) |
| **Arsitektur Cloud** | Hybrid Multi-Cloud — Vercel (Edge CDN & Serverless Functions) + Microsoft Azure Cloud VM (IaaS PostgreSQL 16) + Docker Failover |
| **Link Aplikasi (Live Frontend)** | https://myticket-portal-cloud.vercel.app |
| **Link Login Admin (Live)** | https://myticket-portal-cloud.vercel.app/admin-login |
| **Link Backend REST API (Live)** | https://myticket-backend-api.vercel.app |
| **Link Dokumentasi API (Swagger UI)** | https://myticket-backend-api.vercel.app/api-docs |
| **Link Monitoring Health Check** | https://myticket-backend-api.vercel.app/api/health |
| **Repositori GitHub** | https://github.com/iktiarr/final-project-cloud-computing |

---

## DAFTAR ANGGOTA & PEMBAGIAN TUGAS KELOMPOK

> *Catatan untuk penyusun: Silakan lengkapi kolom **Nama Anggota** dan **NIM** sesuai anggota kelompok Anda. Rincian tugas di bawah sudah diselaraskan dengan komponen nyata pada repositori proyek ini.*

| No | Nama Anggota | NIM | Peran Utama | Kontribusi & Tanggung Jawab Spesifik |
| :---: | :--- | :--- | :--- | :--- |
| 1 | *[Isi Nama Anggota 1]* | *[NIM]* | **Cloud Infrastructure & Database Engineer** | Provisioning Microsoft Azure Virtual Machine (`vm-database`, `rg-cloud-project`), konfigurasi Network Security Group (port 22 & 5432), instalasi & skema PostgreSQL 16 (`users`, `lomba`, `pendaftaran`), pembuatan Azure Service Principal RBAC (`myticket-vm-control`), dan konfigurasi Docker Backup (`docker-compose.yml`, `db:sync`). |
| 2 | *[Isi Nama Anggota 2]* | *[NIM]* | **Backend & API Engineer** | Pengembangan RESTful API berbasis Express.js (`authController`, `lombaController`, `pendaftaranController`, `vmController`), implementasi autentikasi JWT & hashing `bcryptjs`, mekanisme transaksi database anti-overbooking (`BEGIN ... FOR UPDATE ... COMMIT`), sistem dual-write & auto-failover (`db.js`), integrasi Azure ARM REST API untuk kontrol VM, serta dokumentasi interaktif OpenAPI 3.0.3 (Swagger UI). |
| 3 | *[Isi Nama Anggota 3]* | *[NIM]* | **Frontend & UI/UX Engineer** | Pembangunan antarmuka Single Page Application menggunakan React 19, Vite, dan Tailwind CSS 4; desain Landing Page (`HomePage`), autentikasi (`LoginPage`, `RegisterPage`, `AdminLoginPage`), formulir pemesanan 1 layar (`RegisterLombaPage`), generator E-Ticket PDF (`jsPDF`), halaman **Tiket Saya**, **Admin Dashboard** (monitoring live + kontrol VM 1-klik + manajemen lomba & pendaftar), dan halaman **Cek Registrasi** hari-H. |
| 4 | *[Isi Nama Anggota 4]* | *[NIM]* | **DevOps, Deployment, & QA Tester** | Konfigurasi deployment produksi Vercel (`frontend/vercel.json`, `backend/vercel.json`, region `sin1`, environment variables & CORS), penyusunan multi-stage `Dockerfile` (Node & Nginx), perancangan pipeline CI/CD GitHub Actions (`github-actions-ci-cd.yml`), pengujian fungsional *end-to-end*, pengujian *failover*, dan penyusunan dokumentasi serta laporan akhir. |

---

# BAB 1. PENDAHULUAN

## 1.1 Latar Belakang
Penyelenggaraan kompetisi, seminar, dan acara teknologi sering menghadapi beberapa kendala operasional ketika pengelolaan pendaftaran masih dilakukan secara manual atau menggunakan infrastruktur tunggal yang tidak dirancang untuk konkurensi:
1. **Risiko *Overbooking* (Kuota Ganda):** Ketika banyak peserta mendaftar secara bersamaan pada sisa kuota terakhir tanpa penguncian transaksi basis data (*row-level locking*), jumlah pendaftar dapat melebihi kapasitas yang tersedia.
2. **Duplikasi Pendaftaran & Validasi Hari-H yang Lambat:** Peserta dapat mendaftar berkali-kali dengan akun yang sama, sementara panitia kesulitan memverifikasi keabsahan bukti registrasi peserta secara cepat saat acara berlangsung.
3. **Efisiensi Biaya Infrastruktur Cloud (*Cloud Cost Optimization*):** Pada layanan *Infrastructure as a Service* (IaaS) seperti Microsoft Azure Virtual Machine, biaya komputasi terus berjalan selama mesin virtual berstatus *Running*. Diperlukan mekanisme kendali yang mudah agar pengelola dapat menyalakan dan mematikan (*deallocate*) VM database tanpa harus membuka portal cloud atau terminal setiap saat.
4. **Ketersediaan Layanan (*High Availability*):** Ketergantungan penuh pada satu titik basis data berisiko menghentikan aktivitas pengembangan maupun pengujian saat server utama mengalami gangguan jaringan.

Berdasarkan permasalahan tersebut, dibangunlah **MyTicket**, sebuah aplikasi web *full-stack* untuk manajemen acara, pemesanan tiket kompetisi, penerbitan E-Ticket PDF otomatis, verifikasi registrasi hari-H, serta pemantauan dan pengendalian infrastruktur cloud secara terintegrasi.

## 1.2 Tujuan Proyek
1. Membangun aplikasi web modern berbasis arsitektur **3-Tier (Client SPA, REST API, Relational Database)** yang siap diakses secara publik melalui internet (HTTPS).
2. Menerapkan arsitektur **Hybrid Multi-Cloud** yang mengombinasikan **Vercel** (Global Edge CDN & Serverless Functions) dengan **Microsoft Azure Cloud VM** (IaaS PostgreSQL 16) serta **Docker** sebagai cadangan lokal (*auto-failover*).
3. Menjamin integritas data kuota tiket melalui **Database Transaction (`FOR UPDATE`)** dan *unique constraint* pada PostgreSQL.
4. Mengimplementasikan **Cloud Resource Management & Monitoring** langsung dari dashboard web menggunakan **Azure Resource Manager (ARM) REST API** dengan keamanan **Role-Based Access Control (RBAC)**.
5. Menyediakan dokumentasi API interaktif (**Swagger UI**), kontainerisasi (**Docker & Docker Compose**), serta rancangan otomatisasi **CI/CD GitHub Actions**.

## 1.3 Tautan Akses Langsung (Live Production) & Akun Pengujian

Seluruh layanan telah dideploy dan dapat diakses langsung melalui tautan berikut:

| Layanan / Halaman | URL Publik | Keterangan |
| :--- | :--- | :--- |
| **Aplikasi Utama (Frontend)** | https://myticket-portal-cloud.vercel.app | Landing page, katalog tiket, pendaftaran, dan cetak PDF |
| **Halaman Login Admin** | https://myticket-portal-cloud.vercel.app/admin-login | Pintu masuk khusus administrator & kontrol VM Azure |
| **Backend REST API** | https://myticket-backend-api.vercel.app | Server Express.js pada Vercel Serverless (`sin1`) |
| **Dokumentasi Swagger UI** | https://myticket-backend-api.vercel.app/api-docs | Dokumentasi interaktif & alat uji seluruh endpoint API |
| **Endpoint Health Check** | https://myticket-backend-api.vercel.app/api/health | Monitoring status koneksi live Azure PostgreSQL & uptime |
| **Repositori Kode (GitHub)** | https://github.com/iktiarr/final-project-cloud-computing | Source code lengkap, Docker config, & CI/CD pipeline |

### Akun Pengujian Bawaan
| Peran | Username | Password | Hak Akses |
| :--- | :--- | :--- | :--- |
| **Administrator** | `admin` | `admin123` | Akses Dashboard Admin, tambah/edit/hapus/toggle lomba, kelola peserta, cek registrasi tiket, monitoring & kontrol VM. |
| **Peserta (User)** | `peserta` | `user123` | Melihat katalog acara, memesan tiket, melihat riwayat di menu **Tiket Saya**, dan mengunduh E-Ticket PDF. *(Pengguna juga dapat mendaftar akun baru secara mandiri di `/register`).* |

---

# BAB 2. FUNGSI, FITUR, DAN KEUNGGULAN SISTEM

## 2.1 Fungsi Utama Sistem
**MyTicket** berfungsi sebagai jembatan digital antara penyelenggara acara (panitia/admin) dan calon peserta. Sistem mengelola siklus lengkap sebuah acara mulai dari publikasi katalog dan kuota, pemesanan tiket oleh peserta, penerbitan kode konfirmasi unik & E-Ticket PDF, verifikasi kehadiran pada hari pelaksanaan, hingga pemantauan dan pengelolaan daya server basis data di cloud.

## 2.2 Daftar Fitur Lengkap

### A. Fitur Sisi Pengguna / Peserta
1. **Landing Page Informatif & Bersih (`/`):**
   - Terdiri dari 5 bagian terstruktur: *Hero Section* dengan statistik acara real-time, *Daftar Tiket Tersedia* dengan pencarian instan (*live search*), *Fitur & Alur Pemesanan (3 Langkah)*, *Kontak Pusat Bantuan*, serta *Portal Penyelenggara & Dokumentasi API*.
2. **Pop-up Detail Acara (Modal):**
   - Mengklik tombol **Detail**, gambar, atau judul kartu langsung membuka pop-up modal berisi poster acara, jadwal lengkap, persentase bar keterisian kuota, serta deskripsi dan ketentuan tanpa harus berpindah halaman.
3. **Autentikasi Aman (`/login` & `/register`):**
   - Login dan registrasi akun menggunakan *stateless JSON Web Token (JWT)* dengan masa berlaku 7 hari dan enkripsi kata sandi `bcryptjs` (10 salt rounds), dilengkapi tombol lihat/sembunyikan kata sandi (*toggle eye icon*) serta tata letak 1 layar penuh tanpa *scroll*.
4. **Formulir Pemesanan Tiket Ringkas (`/register-lomba/:id`):**
   - Tata letak grid 2 kolom 1 layar penuh tanpa *scroll*.
   - **Auto-fill Nama & Email:** Nama lengkap dan email otomatis terisi dari sesi akun yang login namun tetap dapat disunting (*editable*).
   - **Opsi Jenis Kelamin Interaktif:** Menggunakan tombol pilihan langsung (*Laki-laki* / *Perempuan*) alih-alih dropdown.
   - **Notifikasi In-Page Modal:** Hasil berhasil (menampilkan kode tiket unik `REG-XXXXXX`) maupun gagal ditampilkan melalui pop-up modern di dalam halaman (bukan *native browser alert*).
5. **Proteksi 1 Akun = 1 Pendaftaran & Status Kartu Otomatis:**
   - Apabila pengguna sudah terdaftar pada suatu acara, kartu acara di halaman utama otomatis berubah menjadi **abu-abu (*grayscale*)** dengan badge **Sudah Terdaftar**, tombol kiri bertuliskan **Terdaftar**, dan tombol kanan berubah menjadi tombol **Cetak** untuk langsung mengunduh PDF tiket.
6. **Halaman Tiket Saya (`/my-registrations`) & Cetak E-Ticket PDF:**
   - Menampilkan seluruh riwayat tiket milik peserta beserta tombol **Cetak PDF** yang menghasilkan dokumen resmi `E-Ticket-REG-XXXXXX.pdf` (berbasis `jsPDF`) secara instan di sisi browser.

### B. Fitur Sisi Administrator & Penyelenggara
1. **Halaman Login Khusus Admin (`/admin-login`):**
   - Terpisah dari halaman login peserta, tanpa form registrasi publik, dan menolak akses secara otomatis jika akun yang masuk tidak memiliki peran `admin`.
   - Dilengkapi widget **Kontrol Server Database (Azure VM)** agar admin tetap dapat menghidupkan VM database terlebih dahulu sebelum login apabila VM sedang dimatikan.
2. **Dashboard Fokus Manajemen Lomba (`/admin`):**
   - Tanpa tab yang membingungkan; seluruh acara ditampilkan dalam bentuk kartu lengkap dengan bar keterisian kuota, jumlah pendaftar, tombol **Edit**, **Hapus** (dengan konfirmasi modal), dan tombol **Aktifkan / Nonaktifkan** (acara yang dinonaktifkan otomatis disembunyikan dari halaman peserta dan diblokir pendaftarannya di backend).
   - Tombol **+ Tambah Lomba** dan **Cek Registrasi** diletakkan strategis di Header Navigasi atas.
3. **Pop-up Tabel Pendaftar Lengkap per Lomba:**
   - Mengklik tombol **Lihat Pendaftar** pada kartu lomba membuka tabel modal berisi seluruh biodata peserta (Kode Tiket, Nama, Gender & TTL, Nomor Identitas, Institusi & Domisili, Email & WhatsApp).
   - Dilengkapi 3 aksi langsung per baris peserta: **Cetak PDF**, **Edit Biodata Peserta**, dan **Hapus Pendaftar** (penghapusan peserta otomatis mengembalikan `+1` `available_quota` lomba di database secara transaksional).
4. **Halaman Cek Registrasi Tiket Hari-H (`/admin/check-ticket`):**
   - Digunakan panitia di meja registrasi ulang saat acara berlangsung. Admin cukup memasukkan kode tiket (contoh: `REG-42E0D6`):
     - Jika **terdaftar**, muncul pop-up hijau berisi biodata lengkap peserta, tombol cetak PDF, dan tombol **Log In Valid (Terima Peserta)**.
     - Jika **tidak terdaftar**, muncul pop-up error merah peringatan tiket tidak valid.
5. **Panel Monitoring Infrastruktur Live & Kontrol VM 1-Klik:**
   - Menampilkan status *real-time* dari `/api/health` dan `/api/vm/status`: status koneksi **Azure PostgreSQL (`70.153.147.184`)**, status **Docker Backup**, mode database aktif, *uptime* server API, total acara & pendaftar, serta tombol **Backend (Swagger) ↗**.
   - **1 Tombol Hidupkan / Matikan Server Azure VM:** Memungkinkan admin menghidupkan (`start`) atau mematikan (`deallocate`) VM Azure langsung dari browser dengan *auto-polling* setiap 5 detik untuk memantau tahapan *Menyalakan $\rightarrow$ Menyiapkan DB $\rightarrow$ Hidup & Siap*.

## 2.3 Keunggulan Teknis Sistem
1. **Anti-Overbooking dengan Transaksi & Row-Level Locking:** Proses pendaftaran membungkus pengecekan kuota, validasi duplikasi, insert pendaftaran, dan pengurangan kuota dalam transaksi SQL `BEGIN ... SELECT * FROM lomba WHERE id = $1 FOR UPDATE ... COMMIT`. Ini mencegah *race condition* ketika beberapa pengguna berebut kuota terakhir di waktu bersamaan.
2. **Arsitektur Hybrid Multi-Cloud (IaaS + Serverless + Edge CDN):** Memisahkan lapisan presentasi (Vercel Edge CDN), logika bisnis (Vercel Serverless Functions `sin1`), dan basis data (Azure Linux VM Indonesia Central), sehingga latensi antar-layanan di Asia Tenggara sangat rendah dan skalabilitas frontend/backend bersifat otomatis.
3. **High Availability & Auto-Failover (Mode Pengembangan):** Modul `backend/src/config/db.js` mendukung mekanisme *dual-write* (replikasi otomatis setiap operasi tulis dari Azure ke Docker lokal) dan *automatic failover* jika koneksi ke Azure terputus, dilengkapi script sinkronisasi penuh (`npm run db:sync`).
4. **Optimalisasi Biaya Cloud (*FinOps*) Terintegrasi:** Fitur *deallocate* Azure VM melalui Azure ARM REST API memungkinkan kredit *Azure for Students* dihemat secara signifikan ketika aplikasi tidak sedang digunakan, tanpa perlu akses manual ke Portal Azure maupun CLI lokal.
5. **Penanganan Error yang Informatif (`DB_OFFLINE`):** `errorHandler.js` mendeteksi kondisi `ECONNREFUSED` / timeout saat VM mati atau PostgreSQL sedang booting dan mengembalikan status `503 Service Unavailable` dengan pesan yang jelas kepada pengguna.
6. **Dokumentasi API Standar Industri (OpenAPI 3.0.3 / Swagger UI):** Memudahkan pengujian dan presentasi seluruh 16 endpoint backend secara interaktif langsung melalui browser.

---

# BAB 3. TEKNOLOGI, ALAT, DAN LAYANAN CLOUD

## 3.1 Stack Teknologi Aplikasi

| Kategori | Teknologi / Library | Versi | Fungsi dalam Proyek |
| :--- | :--- | :---: | :--- |
| **Frontend Core** | React & React DOM | `19.0.0` | Pustaka utama pembangun antarmuka Single Page Application (SPA) |
| **Build Tool** | Vite | `6.1.0` | Bundler dan dev server berkecepatan tinggi dengan HMR |
| **Styling** | Tailwind CSS (`@tailwindcss/vite`) | `4.0.9` | Utility-first CSS framework untuk desain responsif & minimalis |
| **Routing Client** | React Router DOM | `7.2.0` | Navigasi sisi klien & *Protected Route* (User & Admin) |
| **HTTP Client** | Axios | `1.7.9` | Komunikasi ke REST API dengan interceptor token JWT otomatis |
| **PDF Generator** | jsPDF | `4.2.1` | Pembuatan dan pengunduhan dokumen E-Ticket PDF di sisi klien |
| **Ikon UI** | Lucide React | `0.475.0` | Kumpulan ikon vektor ringan dan konsisten |
| **Backend Runtime** | Node.js & Express.js | Node 20/26, Express `4.21.2` | Kerangka kerja RESTful API dan middleware HTTP |
| **Database Driver** | `pg` (node-postgres) | `8.13.3` | Connection pooling, parameterized query, & transaksi PostgreSQL |
| **Keamanan & Auth** | `bcryptjs` & `jsonwebtoken` | `3.0.3` & `9.0.2` | Enkripsi hash password & pembuatan/verifikasi token JWT |
| **API Docs** | `swagger-ui-express` + Swagger CDN | `5.0.1` / Dist `5.18.2` | Antarmuka dokumentasi interaktif OpenAPI 3.0.3 (`/api-docs`) |
| **Utility Backend** | `cors`, `dotenv`, `morgan` | `2.8.5`, `16.4.7`, `1.10.0` | Kebijakan CORS, pembacaan variabel `.env`, dan HTTP request logging |

## 3.2 Layanan Cloud, Infrastruktur, & DevOps Tools

| Komponen | Layanan / Alat | Spesifikasi / Peran |
| :--- | :--- | :--- |
| **Cloud Database (IaaS)** | Microsoft Azure Virtual Machine | Resource Group: `rg-cloud-project`, VM: `vm-database`, OS: Linux, Ukuran: `Standard B2ats v2` (2 vCPU, 1 GiB RAM), Region: **Indonesia Central**, IP Publik: `70.153.147.184` |
| **Database Engine** | PostgreSQL | Versi `16.15` (Alpine Linux) pada port `5432`, nama database `lomba_db` |
| **Cloud Firewall** | Azure Network Security Group | `vm-database-nsg` (Inbound Allow TCP 22 SSH & Port 5432 PostgreSQL) |
| **Cloud Identity & API** | Azure Entra ID Service Principal & ARM REST API | Service Principal `myticket-vm-control` dengan peran *Virtual Machine Contributor* (scope terbatas ke VM `vm-database`) |
| **Backend Hosting (Serverless)** | Vercel Serverless Functions | Project: `myticket-backend-api`, Region: **`sin1` (Singapura)**, HTTPS otomatis |
| **Frontend Hosting (CDN)** | Vercel Edge Network | Project: `myticket-portal-cloud`, distribusi aset statis global dengan HTTPS |
| **Kontainerisasi & Backup** | Docker, Docker Compose, Nginx Alpine | Container PostgreSQL 16 lokal (backup failover), multi-stage `Dockerfile` frontend (Nginx) & backend (Node 20 Alpine) |
| **Version Control & CI/CD** | Git, GitHub, & GitHub Actions | Repositori terpusat & rancangan pipeline otomatis verifikasi sintaks, build produksi, dan deploy |
| **CLI Tools** | Azure CLI (`az`) & Vercel CLI (`vercel`) | Manajemen VM dari terminal (`npm run db:start/stop`) & deployment produksi |

---

# BAB 4. ARSITEKTUR APLIKASI & ALUR KERJA SISTEM

## 4.1 Arsitektur Aplikasi (3-Tier + Cloud Control Plane)

Aplikasi **MyTicket** memisahkan tanggung jawab secara tegas ke dalam tiga lapisan utama ditambah integrasi *Control Plane* ke Microsoft Azure:

```text
+-------------------------------------------------------------------------+
|                    1. PRESENTATION LAYER (FRONTEND)                     |
|      React 19 + Vite + Tailwind CSS + Axios + jsPDF (Vercel Edge)       |
|  - Public: HomePage, Pop-up Detail, Login, Register, AdminLogin         |
|  - User Protected: RegisterLombaPage, MyRegistrationsPage (Cetak PDF)   |
|  - Admin Protected: AdminDashboardPage, AdminCheckTicketPage, VmControl |
+------------------------------------+------------------------------------+
                                     | HTTPS REST JSON (Bearer JWT)
                                     v
+-------------------------------------------------------------------------+
|                    2. APPLICATION LAYER (BACKEND API)                   |
|        Node.js + Express.js + Swagger UI (Vercel Functions sin1)        |
|  - Middleware: CORS, Morgan, authMiddleware (JWT & Admin), errorHandler |
|  - Routes: /api/auth, /api/lomba, /api/pendaftaran, /api/vm, /api/health|
|  - Business Logic: DB Transaction (FOR UPDATE), Dual-Write & Failover   |
+------------------+-----------------------------------+------------------+
                   | TCP Port 5432 (pg Pool)           | HTTPS OAuth2 + ARM API
                   v                                   v
+--------------------------------------+  +-------------------------------+
|       3. DATA LAYER (DATABASE)       |  |   AZURE CONTROL PLANE (ARM)   |
|  Primary: Azure VM PostgreSQL 16     |  |  - login.microsoftonline.com  |
|  (70.153.147.184:5432 / lomba_db)    |  |  - management.azure.com       |
|                                      |  |  Aksi: instanceView, start,   |
|  Backup (Dev/Local): Docker Postgres |  |        deallocate vm-database |
|  (localhost:5432 / Auto-Failover)    |  +-------------------------------+
+--------------------------------------+
```

## 4.2 Struktur Direktori Proyek

```text
cloud-computing/
├── backend/
│   ├── api/index.js                        # Entrypoint Vercel Serverless Functions
│   ├── src/
│   │   ├── config/
│   │   │   ├── db.js                       # Connection pool Azure Primary + Docker Failover
│   │   │   └── swagger.js                  # Spesifikasi OpenAPI 3.0.3 (Swagger UI)
│   │   ├── controllers/
│   │   │   ├── authController.js           # Register, Login, GetMe (JWT + bcrypt)
│   │   │   ├── lombaController.js          # CRUD Lomba + status aktif/nonaktif
│   │   │   ├── pendaftaranController.js    # Transaksi daftar, cetak data, edit/hapus, verifikasi
│   │   │   └── vmController.js             # Integrasi Azure ARM API (status/start/stop + dbReady)
│   │   ├── middleware/
│   │   │   ├── authMiddleware.js           # Verifikasi Bearer Token & Require Admin
│   │   │   └── errorHandler.js             # Handler terpusat + deteksi DB_OFFLINE (503)
│   │   ├── routes/                         # Routing modular (auth, lomba, pendaftaran, vm)
│   │   ├── scripts/syncDb.js               # Script sinkronisasi Azure -> Docker
│   │   ├── app.js                          # Konfigurasi Express, CORS, Swagger CDN, Health
│   │   └── index.js                        # Listener lokal (nonaktif saat env VERCEL aktif)
│   ├── Dockerfile                          # Container image Node 20 Alpine
│   ├── vercel.json                         # Konfigurasi Serverless region sin1 & rewrite
│   └── package.json                        # Dependensi & script kontrol Azure/Docker
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Navbar.jsx                  # Header minimalis adaptif (Guest, User, Admin)
│   │   │   ├── ProtectedRoute.jsx          # Proteksi halaman login & khusus Admin
│   │   │   └── VmControl.jsx               # Kontrol 1-tombol Hidupkan/Matikan Azure VM
│   │   ├── context/AuthContext.jsx         # State autentikasi global & sinkronisasi sesi
│   │   ├── pages/
│   │   │   ├── HomePage.jsx                # 5 Section + Pop-up Detail + Status Terdaftar/Cetak
│   │   │   ├── LoginPage.jsx               # Login 1 layar minimalis + toggle password
│   │   │   ├── RegisterPage.jsx            # Daftar akun 1 layar + toggle password
│   │   │   ├── AdminLoginPage.jsx          # Login khusus Admin + VmControl compact
│   │   │   ├── RegisterLombaPage.jsx       # Form 1 layar auto-fill + modal in-page
│   │   │   ├── MyRegistrationsPage.jsx     # Daftar tiket peserta + tombol Cetak PDF
│   │   │   ├── AdminDashboardPage.jsx      # Monitoring live + Kartu Lomba + Pop-up Pendaftar
│   │   │   └── AdminCheckTicketPage.jsx    # Validasi kode tiket hari-H acara
│   │   ├── services/api.js                 # Instance Axios + JWT interceptor
│   │   ├── utils/ticketPdf.js              # Generator dokumen E-Ticket PDF (jsPDF)
│   │   └── App.jsx                         # Routing & layout 1 layar penuh
│   ├── Dockerfile & nginx.conf             # Multi-stage build + Nginx SPA fallback
│   ├── vercel.json                         # Rewrite SPA produksi di Vercel
│   └── .env.production                     # Target API produksi Vercel
└── deployment/
    ├── database/init.sql                   # Skema DDL & seed data awal
    ├── docker-compose.yml                  # Orkestrasi Database, Backend, & Frontend
    └── github-actions-ci-cd.yml            # Pipeline CI/CD GitHub Actions
```

## 4.3 Skema Basis Data Relasional (`lomba_db`)

Basis data PostgreSQL 16 memiliki 3 tabel utama yang saling berelasi dengan integritas referensial `ON DELETE CASCADE`:

### 1. Tabel `users`
| Kolom | Tipe Data | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `SERIAL` | `PRIMARY KEY` | ID unik pengguna |
| `name` | `VARCHAR(100)` | `NOT NULL` | Nama lengkap pengguna |
| `username` | `VARCHAR(50)` | `UNIQUE NOT NULL` | Username atau alamat email untuk login |
| `password` | `VARCHAR(255)` | `NOT NULL` | Hash kata sandi (`bcryptjs`) |
| `role` | `VARCHAR(20)` | `DEFAULT 'user'` | Peran pengguna (`user` atau `admin`) |
| `created_at` | `TIMESTAMP` | `DEFAULT CURRENT_TIMESTAMP` | Waktu pembuatan akun |

### 2. Tabel `lomba`
| Kolom | Tipe Data | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `SERIAL` | `PRIMARY KEY` | ID unik acara/lomba |
| `title` | `VARCHAR(150)` | `NOT NULL` | Judul acara atau kompetisi |
| `description` | `TEXT` | — | Deskripsi detail dan syarat |
| `thumbnail_url` | `TEXT` | — | URL gambar sampul acara |
| `event_date` | `DATE` | `NOT NULL` | Tanggal pelaksanaan acara |
| `total_quota` | `INT` | `NOT NULL` | Kapasitas total peserta |
| `available_quota` | `INT` | `NOT NULL` | Sisa kuota yang masih tersedia |
| `is_active` | `BOOLEAN` | `DEFAULT TRUE` | Status publikasi (`true`: Aktif, `false`: Nonaktif) |
| `created_at` | `TIMESTAMP` | `DEFAULT CURRENT_TIMESTAMP` | Waktu pembuatan acara |

### 3. Tabel `pendaftaran`
| Kolom | Tipe Data | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `SERIAL` | `PRIMARY KEY` | ID unik pendaftaran |
| `user_id` | `INT` | `FK -> users(id) ON DELETE CASCADE` | Relasi ke akun peserta |
| `lomba_id` | `INT` | `FK -> lomba(id) ON DELETE CASCADE` | Relasi ke acara/lomba |
| `confirmation_code` | `VARCHAR(10)` | `UNIQUE NOT NULL` | Kode tiket unik format `REG-XXXXXX` |
| `email` | `VARCHAR(100)` | `NOT NULL` | Email aktif peserta |
| `phone` | `VARCHAR(20)` | `NOT NULL` | Nomor WhatsApp / HP |
| `gender` | `VARCHAR(15)` | `NOT NULL` | Jenis kelamin (`Laki-laki` / `Perempuan`) |
| `id_number` | `VARCHAR(50)` | `NOT NULL` | Nomor identitas (NIK / NIM / NISN) |
| `birth_info` | `VARCHAR(100)` | `NOT NULL` | Tempat, Tanggal Lahir |
| `address` | `TEXT` | `NOT NULL` | Alamat lengkap domisili |
| `institution` | `VARCHAR(150)` | `NOT NULL` | Asal kampus / sekolah / instansi |
| `created_at` | `TIMESTAMP` | `DEFAULT CURRENT_TIMESTAMP` | Waktu pendaftaran |
| *Table Constraint* | `UNIQUE (user_id, lomba_id)` | `unique_user_per_lomba` | Mencegah 1 akun mendaftar >1 kali di lomba yang sama |

## 4.4 Alur Kerja Utama Sistem

### A. Alur Pemesanan Tiket Transaksional
1. Peserta login di `/login` dan menerima **JWT Token** yang disimpan di `localStorage` dan otomatis disisipkan oleh Axios pada header `Authorization: Bearer <token>`.
2. Peserta memilih acara di `/` (atau membuka Pop-up Detail) lalu menuju `/register-lomba/:id`. Nama dan email otomatis terisi dari sesi akun.
3. Saat formulir dikirim (`POST /api/pendaftaran`), backend memulai transaksi `BEGIN`:
   - Mengunci baris lomba dengan `SELECT * FROM lomba WHERE id = $1 FOR UPDATE`.
   - Memverifikasi `is_active !== false`, `available_quota > 0`, dan memastikan pasangan `(user_id, lomba_id)` belum ada di tabel `pendaftaran`.
   - Membangkitkan kode unik 10 karakter (`REG-` + 6 karakter heksadesimal acak via modul `crypto`).
   - Menyimpan data ke tabel `pendaftaran` dan menjalankan `UPDATE lomba SET available_quota = available_quota - 1`.
   - Menyelesaikan transaksi dengan `COMMIT` (atau `ROLLBACK` penuh jika terjadi kegagalan di tengah proses).
4. Frontend menampilkan pop-up konfirmasi berisi kode tiket, lalu kartu acara di halaman utama otomatis berubah status menjadi **Terdaftar** dengan tombol **Cetak** PDF.

### B. Alur Verifikasi Kehadiran Hari-H (Admin)
1. Panitia/Admin masuk ke menu **Cek Registrasi** (`/admin/check-ticket`) pada header.
2. Admin memasukkan kode tiket dari PDF peserta (`GET /api/pendaftaran/verify/:code`).
3. Jika ditemukan, muncul pop-up hijau berisi profil lengkap peserta, nama lomba, dan tombol **Log In Valid (Terima Peserta)**. Jika kode tidak valid, muncul pop-up error merah.

### C. Alur Kontrol Daya Server Azure VM dari Web
1. Admin mengklik tombol **Hidupkan** (`POST /api/vm/start`) atau **Matikan** (`POST /api/vm/stop`) pada widget `VmControl`.
2. Backend meminta *OAuth2 Access Token* ke Microsoft Entra ID menggunakan kredensial Service Principal `myticket-vm-control`, lalu mengirim perintah `start` atau `deallocate` ke Azure ARM REST API.
3. Frontend melakukan *polling* ke `GET /api/vm/status` setiap 5 detik. Endpoint ini memeriksa status `PowerState` VM di Azure **sekaligus** menjalankan `SELECT 1` ke PostgreSQL (`dbReady`) sehingga status baru berubah menjadi **Hidup & Siap** ketika database benar-benar siap menerima transaksi.

## 4.5 Daftar Lengkap Endpoint REST API

| Grup | Method | Endpoint | Otorisasi | Deskripsi |
| :--- | :---: | :--- | :---: | :--- |
| **Monitoring** | `GET` | `/api/health` | Publik | Cek status server, Azure DB Primary, Docker Backup, & uptime |
| **Docs** | `GET` | `/api-docs` | Publik | Antarmuka Swagger UI interaktif (OpenAPI 3.0.3) |
| **Auth** | `POST` | `/api/auth/register` | Publik | Registrasi akun peserta baru & terbitkan JWT |
| **Auth** | `POST` | `/api/auth/login` | Publik | Login peserta/admin & terbitkan JWT |
| **Auth** | `GET` | `/api/auth/me` | Bearer JWT | Mengambil profil pengguna aktif |
| **Lomba** | `GET` | `/api/lomba` | Publik | Daftar lomba aktif (`?include_inactive=true` untuk semua) |
| **Lomba** | `GET` | `/api/lomba/:id` | Publik | Detail satu acara berdasarkan ID |
| **Lomba** | `POST` | `/api/lomba` | Admin | Menambah acara/lomba baru |
| **Lomba** | `PUT` | `/api/lomba/:id` | Admin | Mengedit lomba atau toggle `is_active` |
| **Lomba** | `DELETE` | `/api/lomba/:id` | Admin | Menghapus lomba beserta pendaftar terkait |
| **Pendaftaran** | `POST` | `/api/pendaftaran` | Bearer JWT | Mendaftar lomba secara transaksional & terbitkan kode tiket |
| **Pendaftaran** | `GET` | `/api/pendaftaran/my` | Bearer JWT | Riwayat tiket milik pengguna yang sedang login |
| **Pendaftaran** | `GET` | `/api/pendaftaran/user/:userId` | Owner/Admin | Riwayat tiket berdasarkan ID pengguna |
| **Pendaftaran** | `GET` | `/api/pendaftaran/all` | Admin | Seluruh data peserta dari semua lomba |
| **Pendaftaran** | `GET` | `/api/pendaftaran/verify/:code` | Publik/Admin | Validasi kode tiket & detail lengkap peserta |
| **Pendaftaran** | `PUT` | `/api/pendaftaran/:id` | Admin | Mengubah biodata peserta terdaftar |
| **Pendaftaran** | `DELETE` | `/api/pendaftaran/:id` | Admin | Menghapus pendaftar & mengembalikan `+1` kuota lomba |
| **Azure VM** | `GET` | `/api/vm/status` | Admin UI | Membaca status `PowerState` VM Azure & kesiapan PostgreSQL |
| **Azure VM** | `POST` | `/api/vm/start` | Admin UI | Menghidupkan Azure VM `vm-database` |
| **Azure VM** | `POST` | `/api/vm/stop` | Admin UI | Mematikan (*deallocate*) Azure VM `vm-database` |

---

# BAB 5. ARSITEKTUR DEPLOYMENT & KONFIGURASI DEPLOYMENT

## 5.1 Arsitektur Deployment (Hybrid Multi-Cloud)

Proyek ini dideploy menggunakan pendekatan **Hybrid Multi-Cloud** yang memadukan keunggulan layanan **PaaS/Serverless (Vercel)** dan **IaaS (Microsoft Azure)** agar performa optimal, mendukung HTTPS otomatis, serta mudah dikelola:

```text
                           [ Pengguna / Browser ]
                                     |
                               HTTPS (TLS 1.3)
                                     v
           +---------------------------------------------------+
           |        VERCEL GLOBAL EDGE NETWORK (CDN)           |
           |    Project: myticket-portal-cloud (Frontend SPA)  |
           |    URL: https://myticket-portal-cloud.vercel.app  |
           +-------------------------+-------------------------+
                                     | Axios REST API (HTTPS + CORS)
                                     v
           +---------------------------------------------------+
           |       VERCEL SERVERLESS FUNCTIONS (Region sin1)   |
           |     Project: myticket-backend-api (Express.js)    |
           |     URL: https://myticket-backend-api.vercel.app  |
           +---------------+-----------------------+-----------+
                           |                       |
             TCP Port 5432 |                       | HTTPS (OAuth2 + ARM)
             (PostgreSQL)  |                       |
                           v                       v
   +-----------------------------------+   +---------------------------+
   |   MICROSOFT AZURE CLOUD (IaaS)    |   |   AZURE RESOURCE MANAGER  |
   |   Region: Indonesia Central       |   |  Service Principal RBAC:  |
   |   RG: rg-cloud-project            |   |  myticket-vm-control      |
   |   VM: vm-database (B2ats v2)      |<--|  Role: VM Contributor     |
   |   NSG: vm-database-nsg (22, 5432) |   |  (Start / Deallocate VM)  |
   |   IP Publik: 70.153.147.184       |   +---------------------------+
   |   Engine: PostgreSQL 16.15 Alpine |
   +-----------------------------------+
                           :
                           : (Mode Lokal / Development: Dual-Write & Failover)
                           v
   +-----------------------------------+
   |   DOCKER CONTAINER BACKUP (Lokal) |
   |   postgres:16-alpine (Port 5432)  |
   |   Sync CLI: npm run db:sync       |
   +-----------------------------------+
```

**Alasan Pemilihan Region `sin1` (Singapura) & `Indonesia Central`:**
- Region serverless backend (`sin1` Singapura) dipilih secara khusus karena merupakan region Vercel terdekat secara geografis dengan Microsoft Azure region **Indonesia Central (Jakarta)**, sehingga latensi kueri database (*round-trip time*) sangat rendah (~20–30 ms).

## 5.2 Rincian Konfigurasi Deployment yang Dilakukan

### A. Konfigurasi Microsoft Azure Virtual Machine (Database Server)
1. **Provisioning VM:**
   - **Subscription:** Azure for Students
   - **Resource Group:** `rg-cloud-project`
   - **Nama VM:** `vm-database`
   - **Sistem Operasi:** Linux
   - **Ukuran (*VM Size*):** `Standard B2ats v2` (2 vCPU, 1 GiB RAM)
   - **Lokasi Region:** `Indonesia Central`
   - **IP Publik Statis:** `70.153.147.184`
2. **Konfigurasi Firewall (Network Security Group — `vm-database-nsg`):**

| Nama Aturan | Prioritas | Arah | Protokol | Port Tujuan | Aksi | Fungsi |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| `SSH` | `300` | Inbound | TCP | `22` | Allow | Akses administrasi server Linux via SSH |
| `Port_Postgres_5432` | `310` | Inbound | Any | `5432` | Allow | Akses koneksi database PostgreSQL dari Backend Cloud & Lokal |

3. **Konfigurasi Database PostgreSQL 16:**
   - Database `lomba_db` dengan user `admin_cloud`, mendengarkan koneksi eksternal (`listen_addresses = '*'`), dan otentikasi `pg_hba.conf` untuk akses klien jarak jauh.

### B. Konfigurasi Azure RBAC Service Principal (Kontrol VM dari Web)
Untuk mengizinkan backend menghidupkan dan mematikan VM tanpa menyimpan kredensial akun utama pemilik Azure, dibuat Service Principal dengan prinsip *least privilege*:
```bash
az ad sp create-for-rbac \
  --name myticket-vm-control \
  --role "Virtual Machine Contributor" \
  --scopes "/subscriptions/<SUBSCRIPTION_ID>/resourceGroups/rg-cloud-project/providers/Microsoft.Compute/virtualMachines/vm-database"
```
- Kredensial yang dihasilkan (`AZURE_TENANT_ID`, `AZURE_CLIENT_ID`, `AZURE_CLIENT_SECRET`, `AZURE_SUBSCRIPTION_ID`, `AZURE_RESOURCE_GROUP`, `AZURE_VM_NAME`) disimpan sebagai **Encrypted Secrets** pada Environment Variables Vercel Backend.

### C. Konfigurasi Deployment Backend di Vercel (`myticket-backend-api`)
1. **Entrypoint Serverless (`backend/api/index.js`):** Mengekspor instance Express `app` langsung ke runtime Vercel Functions.
2. **Routing & Region (`backend/vercel.json`):**
   ```json
   {
     "version": 2,
     "regions": ["sin1"],
     "rewrites": [
       { "source": "/(.*)", "destination": "/api/index.js" }
     ]
   }
   ```
3. **Environment Variables Produksi (Vercel):**
   - `DB_HOST=70.153.147.184`, `DB_PORT=5432`, `DB_USER=admin_cloud`, `DB_PASSWORD=***`, `DB_NAME=lomba_db`
   - `BACKUP_DB_ENABLED=false` *(menonaktifkan pool localhost saat berjalan di cloud)*
   - `JWT_SECRET=***`, `JWT_EXPIRES_IN=7d`, `NODE_ENV=production`
   - `CLIENT_URL=https://myticket-portal-cloud.vercel.app`
   - `AZURE_TENANT_ID`, `AZURE_CLIENT_ID`, `AZURE_CLIENT_SECRET`, `AZURE_SUBSCRIPTION_ID`, `AZURE_RESOURCE_GROUP`, `AZURE_VM_NAME`
4. **Swagger UI Serverless-Friendly:** Aset CSS/JS Swagger UI dimuat melalui CDN `unpkg.com/swagger-ui-dist@5.18.2` agar tetap tampil sempurna di lingkungan *serverless* yang tidak melayani *static bundle* lokal Express.

### D. Konfigurasi Deployment Frontend di Vercel (`myticket-portal-cloud`)
1. **SPA Fallback Routing (`frontend/vercel.json`):** Mencegah error `404 Not Found` saat pengguna me-refresh halaman rute React Router (seperti `/admin-login`, `/admin`, `/my-registrations`):
   ```json
   {
     "rewrites": [
       { "source": "/((?!assets/).*)", "destination": "/index.html" }
     ]
   }
   ```
2. **Environment Variable Produksi (`frontend/.env.production` & Vercel Env):**
   ```env
   VITE_API_URL=https://myticket-backend-api.vercel.app/api
   ```

### E. Konfigurasi Kontainerisasi Docker & Cadangan Lokal
Proyek juga dilengkapi arsitektur kontainer penuh di folder `deployment/`:
- **`backend/Dockerfile`:** Berbasis `node:20-alpine`, menggunakan `npm ci --only=production`, mengekspos port `5000`.
- **`frontend/Dockerfile`:** Multi-stage build (Tahap 1 build Vite di `node:20-alpine`, Tahap 2 menyajikan berkas statis di `nginx:alpine` dengan `try_files $uri $uri/ /index.html`).
- **`deployment/docker-compose.yml`:** Mengorkestrasi 3 container (`cloud_postgres_db`, `cloud_backend_api`, `cloud_frontend_app`) dalam jaringan bridge `cloud_network` dengan *persistent volume* `pgdata` dan *healthcheck* `pg_isready`.
- **Script Operasional (`backend/package.json`):**
  - `npm run db:start` / `npm run db:stop` — Start & Deallocate Azure VM via Azure CLI.
  - `npm run docker:db:start` / `npm run docker:db:stop` — Start & Stop container database backup lokal.
  - `npm run db:sync` — Menyinkronkan seluruh data `users`, `lomba`, dan `pendaftaran` dari Azure ke Docker.

### F. Konfigurasi Pipeline CI/CD GitHub Actions
Rancangan pipeline disimpan pada `deployment/github-actions-ci-cd.yml` yang mencakup 3 tahapan (*jobs*):
1. **`ci-backend`:** Menjalankan `npm ci` dan validasi sintaks seluruh modul Express/Controller (`node -c`).
2. **`ci-frontend`:** Menjalankan `npm ci` dan menguji kompilasi produksi Vite (`npm run build`).
3. **`cd-vercel-deploy`:** Men-deploy otomatis ke produksi melalui Vercel CLI apabila `VERCEL_TOKEN` dikonfigurasi di GitHub Secrets. *(Catatan: File disimpan di folder `deployment/` karena token OAuth lokal belum memiliki scope `workflow`; untuk mengaktifkan otomatis di GitHub cukup memindahkan file ke `.github/workflows/ci-cd.yml`).*

---

# BAB 6. HASIL PENGUJIAN APLIKASI & TANGKAPAN LAYAR

## 6.1 Tabel Ringkasan Pengujian Fungsional & Cloud

Pengujian dilakukan langsung pada lingkungan produksi (`https://myticket-portal-cloud.vercel.app` dan `https://myticket-backend-api.vercel.app`) yang terhubung ke Azure PostgreSQL VM (`70.153.147.184`):

| ID Uji | Skenario Pengujian | Metode / Endpoint | Hasil yang Diharapkan | Status |
| :---: | :--- | :--- | :--- | :---: |
| **TC-01** | Koneksi Database & Health Check Live | `GET /api/health` | Status `200 OK`, `azure_primary.connected: true`, `database: lomba_db` | **LULUS** |
| **TC-02** | Memuat Katalog Tiket di Halaman Utama | `GET /api/lomba` di `/` | Kartu lomba tampil lengkap beserta sisa kuota, pencarian bekerja | **LULUS** |
| **TC-03** | Pop-up Detail Acara | Klik tombol **Detail** pada kartu | Modal detail terbuka dengan progress bar kuota & deskripsi lengkap | **LULUS** |
| **TC-04** | Registrasi & Login Pengguna | `POST /api/auth/register` & `/login` | Akun tersimpan dengan hash bcrypt, JWT token terbit, CORS valid | **LULUS** |
| **TC-05** | Pemesanan Tiket Transaksional | `POST /api/pendaftaran` | Kode unik `REG-XXXXXX` terbit, `available_quota` berkurang 1 | **LULUS** |
| **TC-06** | Proteksi 1 Akun = 1 Pendaftaran | Daftar ulang lomba sama & cek UI | Backend menolak (`409 Conflict`), kartu di beranda abu-abu **Terdaftar** + tombol **Cetak** | **LULUS** |
| **TC-07** | Cetak E-Ticket PDF (Peserta & Admin) | Klik tombol **Cetak / Cetak PDF** | File `E-Ticket-REG-XXXXXX.pdf` terunduh otomatis dengan biodata lengkap | **LULUS** |
| **TC-08** | Login Khusus Admin & Proteksi Role | `/admin-login` (Akun User vs Admin) | Akun biasa ditolak, akun `admin` masuk ke `/admin` | **LULUS** |
| **TC-09** | Kelola Lomba (Tambah, Edit, Nonaktifkan, Hapus) | `POST/PUT/DELETE /api/lomba` | Data tersimpan di Azure DB; lomba nonaktif hilang dari beranda peserta | **LULUS** |
| **TC-10** | Kelola Pendaftar (Edit & Hapus + Kembalikan Kuota) | `PUT/DELETE /api/pendaftaran/:id` | Biodata berubah; saat dihapus, `available_quota` bertambah `+1` | **LULUS** |
| **TC-11** | Cek Registrasi Hari-H (Valid & Tidak Valid) | `/admin/check-ticket` (`GET /verify/:code`) | Kode sah tampilkan pop-up hijau + tombol **Log In Valid**; kode palsu tampilkan pop-up error | **LULUS** |
| **TC-12** | Dokumentasi Interaktif Swagger UI | Buka `/api-docs` & klik *Try it out* | Seluruh 16+ endpoint tampil rapi & dapat dieksekusi langsung | **LULUS** |
| **TC-13** | Kontrol Daya Azure VM dari Web | `GET /api/vm/status`, `POST /start`, `/stop` | Status VM (`running`/`deallocated`) + `dbReady` terbaca akurat; pesan error `503` ramah saat DB mati | **LULUS** |
| **TC-14** | Failover & Sinkronisasi Docker (Lokal) | `npm run db:sync` & simulasi primary mati | Data tersalin dari Azure ke Docker; kueri beralih otomatis ke Docker tanpa crash | **LULUS** |

## 6.2 Lampiran Bukti Tangkapan Layar (Screenshot)

> *Petunjuk: Ambil tangkapan layar dari link produksi yang sudah aktif (`https://myticket-portal-cloud.vercel.app`, `https://myticket-backend-api.vercel.app/api-docs`, dan Portal Microsoft Azure), lalu sisipkan pada masing-masing bagian di bawah ini saat menyusun dokumen akhir.*

1. **Gambar 6.1 — Halaman Utama (Landing Page Hero & Daftar Tiket):**  
   `[Tempel Screenshot: https://myticket-portal-cloud.vercel.app]`  
   *Keterangan: Menampilkan Hero section, katalog tiket aktif dengan kuota real-time, fitur layanan, kontak, dan portal penyelenggara.*

2. **Gambar 6.2 — Pop-up Detail Acara & Kartu Status "Sudah Terdaftar":**  
   `[Tempel Screenshot: Modal detail acara & kartu abu-abu dengan tombol Terdaftar + Cetak]`  
   *Keterangan: Membuktikan fitur pop-up detail tanpa pindah halaman serta proteksi 1 akun 1 pendaftaran.*

3. **Gambar 6.3 — Halaman Login, Daftar Akun, & Formulir Pendaftaran 1 Layar:**  
   `[Tempel Screenshot: /login dan /register-lomba/1 dengan auto-fill nama/email & modal berhasil]`  
   *Keterangan: Menampilkan desain 1 layar tanpa scroll, auto-fill data peserta, pilihan jenis kelamin non-dropdown, dan pop-up kode konfirmasi.*

4. **Gambar 6.4 — Halaman Tiket Saya & Hasil Unduhan E-Ticket PDF:**  
   `[Tempel Screenshot: /my-registrations dan tampilan file E-Ticket-REG-XXXXXX.pdf yang dibuka]`  
   *Keterangan: Membuktikan penerbitan kode konfirmasi unik dan dokumen E-Ticket PDF resmi.*

5. **Gambar 6.5 — Halaman Login Admin dengan Kontrol Server Azure VM:**  
   `[Tempel Screenshot: https://myticket-portal-cloud.vercel.app/admin-login]`  
   *Keterangan: Menampilkan login khusus administrator beserta widget 1-tombol Hidupkan/Matikan Azure VM.*

6. **Gambar 6.6 — Dashboard Admin (Monitoring Cloud Live & Kartu Kelola Lomba):**  
   `[Tempel Screenshot: https://myticket-portal-cloud.vercel.app/admin]`  
   *Keterangan: Menampilkan panel monitoring real-time Azure DB (`70.153.147.184`), status VM, uptime server, dan kartu manajemen lomba.*

7. **Gambar 6.7 — Pop-up Tabel Pendaftar Lengkap (Aksi Cetak, Edit, Hapus):**  
   `[Tempel Screenshot: Modal tabel pendaftar pada salah satu lomba di Dashboard Admin]`  
   *Keterangan: Menampilkan biodata lengkap peserta beserta tombol cetak PDF, edit, dan hapus pendaftar.*

8. **Gambar 6.8 — Halaman Cek Registrasi Hari-H (Tiket Valid & Tidak Terdaftar):**  
   `[Tempel Screenshot: /admin/check-ticket menampilkan pop-up hijau detail peserta & tombol Log In Valid]`  
   *Keterangan: Membuktikan fungsi validasi cepat di meja registrasi ulang acara.*

9. **Gambar 6.9 — Dokumentasi Interaktif Backend (Swagger UI):**  
   `[Tempel Screenshot: https://myticket-backend-api.vercel.app/api-docs setelah Execute GET /api/health]`  
   *Keterangan: Membuktikan dokumentasi OpenAPI 3.0.3 dan respons JSON `200 OK` dari Azure PostgreSQL.*

10. **Gambar 6.10 — Bukti Infrastruktur Cloud (Portal Microsoft Azure & Dashboard Vercel):**  
    `[Tempel Screenshot: Overview VM vm-database di portal.azure.com, aturan NSG Port 5432, dan daftar project di Vercel]`  
    *Keterangan: Membuktikan provisioning nyata Virtual Machine di region Indonesia Central serta deployment produksi di Vercel.*

---

# BAB 7. PENUTUP

## 7.1 Kesimpulan
Proyek **MyTicket** telah berhasil dirancang, dibangun, diuji, dan dideploy secara publik dengan memanfaatkan konsep **Hybrid Multi-Cloud**:
1. Pemisahan lapisan Frontend (Vercel Edge CDN), Backend REST API (Vercel Serverless Functions `sin1`), dan Database PostgreSQL 16 (Microsoft Azure Linux VM Indonesia Central) menghasilkan aplikasi yang responsif, aman (HTTPS & JWT), dan mudah diakses dari mana saja.
2. Penggunaan **Database Transaction (`FOR UPDATE`)** dan *unique constraint* menjamin konsistensi kuota tiket serta mencegah pendaftaran ganda.
3. Integrasi **Azure Resource Manager REST API** menggunakan Service Principal RBAC memberikan solusi nyata untuk **Cloud Cost Optimization** (*FinOps*), memungkinkan pengelola menghidupkan dan mematikan VM database langsung dari antarmuka web.
4. Kelengkapan fitur produksi seperti **E-Ticket PDF**, **Cek Registrasi Hari-H**, **Monitoring Live**, **Swagger UI**, **Docker Backup Failover**, serta **rancangan CI/CD GitHub Actions** menjadikan proyek ini siap digunakan dalam skenario nyata.

## 7.2 Saran Pengembangan Lanjutan
1. Mengaktifkan *auto-deploy* penuh pada GitHub Actions dengan menautkan `VERCEL_TOKEN` di GitHub Secrets serta memindahkan berkas workflow ke `.github/workflows/ci-cd.yml`.
2. Mengintegrasikan layanan penyimpanan objek cloud seperti **Azure Blob Storage** atau **Vercel Blob** agar admin dapat mengunggah berkas gambar poster lomba secara langsung dari komputer selain melalui tautan URL.
3. Menambahkan *Azure Auto-Shutdown Schedule* harian serta notifikasi email konfirmasi tiket otomatis menggunakan layanan SMTP/transactional email.
