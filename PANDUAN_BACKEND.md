# 📖 Panduan Simpel Backend, Azure Database & Docker Backup

Panduan mudah dan praktis untuk mengelola database utama di Azure, database cadangan di Docker, dan menjalankan server backend.

---

## 🌟 Arsitektur Database: Primary (Azure) + Backup (Docker)
Sistem ini menggunakan konsep **High Availability (Tahan Banting)**:
1. **Database Utama:** Microsoft Azure Cloud VM (`70.153.147.184:5432`). Setiap data pendaftaran atau lomba baru akan masuk ke sini lebih dulu.
2. **Database Cadangan (Docker):** Berjalan di Docker laptop (`localhost:5432`). Data yang masuk ke Azure otomatis disinkronkan ke Docker!
3. **Fitur Auto-Failover:** Jika Azure tiba-tiba error, mati, atau kuota habis, backend **otomatis beralih ke database Docker** tanpa membuat website down atau error!

---

## 1. Login ke Azure (Cukup 1 Kali Saja)

Sebelum bisa menyalakan atau mematikan VM Azure lewat terminal, kamu perlu login sekali ke Azure:

1. Buka terminal (PowerShell / Command Prompt).
2. Ketik:
   ```bash
   az login
   ```
3. Browser akan otomatis terbuka, pilih akun Azure kamu (`ihtiartiar081@gmail.com`).
4. Setelah berhasil, tutup browsernya. Sesi login ini sudah tersimpan permanen di laptopmu, jadi besok-besok **tidak perlu login lagi**.

> 💡 **Kalau Mau Dipakai Teman Satu Tim:**  
> Minta temanmu ketik `az login` di laptopnya. Tapi pastikan akun Azure temanmu sudah kamu beri izin dulu di web portal Azure (Buka Resource Group `rg-cloud-project` -> Kontrol Akses (IAM) -> Tambahkan peran: *Virtual Machine Contributor*).

---

## 2. Cara Menyalakan & Mematikan Database

Buka terminal dan masuk ke folder `backend`:
```bash
cd backend
```

### A. Database Azure (Utama)
- **Menyalakan VM Azure:**
  ```bash
  npm run db:start
  ```
- **Mematikan VM Azure (hemat kuota):**
  ```bash
  npm run db:stop
  ```

### B. Database Docker (Cadangan / Backup)
- **Menyalakan Database Docker:**
  ```bash
  npm run docker:db:start
  ```
- **Mematikan Database Docker:**
  ```bash
  npm run docker:db:stop
  ```

### C. Menyinkronkan Data dari Azure ke Docker
Kapan pun kamu ingin menyalin data terbaru dari Azure ke Docker:
```bash
npm run db:sync
```
*(Perintah ini akan menyalin seluruh akun users, lomba, dan pendaftaran dari Azure ke Docker).*

---

## 3. Cara Menjalankan Backend

1. Di terminal, pastikan kamu ada di folder `backend`:
   ```bash
   cd backend
   ```
2. Jalankan server backend:
   ```bash
   npm run dev
   ```
3. Kalau berhasil, di terminal akan muncul tulisan:
   ```
   [Backend] Server running on port 5000 in development mode
   [Backend] Database Target: 70.153.147.184:5432/lomba_db
   ```

---

## 4. Cara Cek Status Kedua Database
Buka browser kamu lalu buka link ini:  
👉 **http://localhost:5000/api/health**

Kalau kedua database aktif, responsnya akan menampilkan:
```json
{
  "status": "OK",
  "active_database": "azure (primary)",
  "azure_primary": {
    "connected": true,
    "host": "70.153.147.184"
  },
  "docker_backup": {
    "connected": true,
    "host": "localhost"
  }
}
```
Artinya sistem Anda berjalan sempurna dengan **perlindungan ganda (Azure + Docker)**!

---

## 5. Akun Siap Pakai (Untuk Login di Web)

| Akun | Username | Password | Fungsinya |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin` | `admin123` | Untuk buat lomba baru, hapus lomba, dan lihat seluruh pendaftar. |
| **Peserta** | `peserta` | `user123` | Akun biasa untuk coba daftar lomba dan mendapatkan tiket. |
