-- 1. Buat Tabel Users
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    username VARCHAR(50) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role VARCHAR(20) DEFAULT 'user', -- 'admin' atau 'user'
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Buat Tabel Lomba / Acara
CREATE TABLE IF NOT EXISTS lomba (
    id SERIAL PRIMARY KEY,
    title VARCHAR(150) NOT NULL,
    description TEXT,
    thumbnail_url TEXT,
    event_date DATE NOT NULL,
    total_quota INT NOT NULL,
    available_quota INT NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. Buat Tabel Pendaftaran (Formulir Peserta)
CREATE TABLE IF NOT EXISTS pendaftaran (
    id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    lomba_id INT NOT NULL REFERENCES lomba(id) ON DELETE CASCADE,
    confirmation_code VARCHAR(10) UNIQUE NOT NULL,
    email VARCHAR(100) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    gender VARCHAR(15) NOT NULL,
    id_number VARCHAR(50) NOT NULL, -- NIK / NIM / No. Pelajar
    birth_info VARCHAR(100) NOT NULL, -- Tempat, Tanggal Lahir
    address TEXT NOT NULL,
    institution VARCHAR(150) NOT NULL, -- Nama Kampus / Sekolah
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Mencegah 1 akun mendaftar lebih dari 1 kali di lomba yang sama
    CONSTRAINT unique_user_per_lomba UNIQUE (user_id, lomba_id)
);

-- 4. Data Awal (Seed Data Sama Persis dengan Azure)
-- Password: 'admin123' untuk admin dan 'user123' untuk peserta
INSERT INTO users (name, username, password, role)
VALUES 
('Administrator', 'admin', '$2b$10$wEonwC0dnkGIlrG6cbgXXuVKgUkQ3DSGzXl0c3vNy/nO0q1Dyij5e', 'admin'),
('Peserta Lomba', 'peserta', '$2b$10$C1of5xYi6o9pyaOFFR1Lwe9nz.HxH61SRBi0MoIXDpAbQJZHk0slm', 'user')
ON CONFLICT (username) DO NOTHING;

-- Contoh Lomba A dan B
INSERT INTO lomba (title, description, thumbnail_url, event_date, total_quota, available_quota)
VALUES 
(
    'Lomba Web Cloud Architecture 2026',
    'Kompetisi merancang arsitektur cloud terdistribusi dengan Docker dan Load Balancer.',
    'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=600&auto=format&fit=crop&q=80',
    '2026-12-15',
    30,
    30
),
(
    'UI/UX Web Design Competition',
    'Kompetisi merancang antarmuka aplikasi Single Page Application yang interaktif dan responsif.',
    'https://images.unsplash.com/photo-1581291518857-4e27b48ff24e?w=600&auto=format&fit=crop&q=80',
    '2026-12-20',
    20,
    20
);
