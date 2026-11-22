# 📖 Panduan Simpel Frontend (Tampilan Web)

Panduan mudah untuk menjalankan tampilan web portal lomba di laptop kamu.

---

## 1. Pastikan Backend Sudah Nyala Dulu
Sebelum menjalankan frontend, pastikan server backend sudah jalan di `http://localhost:5000` (caranya ada di panduan backend).

---

## 2. Cara Menjalankan Frontend

1. Buka terminal baru (terminal backend biarkan tetap jalan).
2. Masuk ke folder `frontend`:
   ```bash
   cd frontend
   ```
3. Install dependensi (cukup 1 kali kalau baru download project):
   ```bash
   npm install
   ```
4. Jalankan websitenya:
   ```bash
   npm run dev
   ```
5. Buka browser dan buka link ini:  
   👉 **http://localhost:5173**

---

## 3. Cara Pakai Websitenya

### A. Sebagai Peserta (Mau Daftar Lomba):
1. Buka website di **http://localhost:5173**.
2. Klik tombol **Masuk** di pojok kanan atas.
3. Login pakai akun peserta:
   - Username: `peserta`
   - Password: `user123`  
   *(Atau klik "Daftar Akun" kalau mau buat akun baru).*
4. Pilih lomba yang ada di halaman depan, lalu klik tombol **Daftar**.
5. Isi formulir pendaftaran, lalu klik **Kirim Pendaftaran**.
6. Kamu akan otomatis mendapatkan **Kode Tiket Unik** (contoh: `REG-9C25B9`).
7. Bukti tiket pendaftaran bisa kamu cek di menu **Tiket Saya**.

---

### B. Sebagai Admin (Mau Kelola Lomba & Peserta):
1. Buka halaman login di **http://localhost:5173/login**.
2. Login pakai akun admin:
   - Username: `admin`
   - Password: `admin123`
3. Setelah login, tombol menu **Admin Panel** akan muncul di bagian atas. Klik tombol tersebut.
4. Di halaman Admin Panel kamu bisa:
   - **Tambah Lomba:** Klik tombol **+ Tambah Lomba Baru**, isi nama lomba, tanggal, kuota, lalu klik simpan.
   - **Hapus Lomba:** Klik ikon tempat sampah di samping lomba yang mau dihapus.
   - **Lihat Data Pendaftar:** Klik tab **Data Pendaftar** untuk melihat siapa saja yang sudah mendaftar dan nomor kontak mereka.
