const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
require('dotenv').config();

const { Client } = require('pg');

async function syncDatabases() {
  console.log('========================================================');
  console.log('🔄 SINKRONISASI DATABASE: Azure Cloud VM -> Local Docker');
  console.log('========================================================\n');

  const azureClient = new Client({
    host: process.env.DB_HOST || '70.153.147.184',
    port: parseInt(process.env.DB_PORT || '5432', 10),
    user: process.env.DB_USER || 'admin_cloud',
    password: process.env.DB_PASSWORD || 'password_lomba123',
    database: process.env.DB_NAME || 'lomba_db',
    connectionTimeoutMillis: 8000,
  });

  const dockerClient = new Client({
    host: process.env.BACKUP_DB_HOST || 'localhost',
    port: parseInt(process.env.BACKUP_DB_PORT || '5432', 10),
    user: process.env.BACKUP_DB_USER || 'admin_cloud',
    password: process.env.BACKUP_DB_PASSWORD || 'password_lomba123',
    database: process.env.BACKUP_DB_NAME || 'lomba_db',
    connectionTimeoutMillis: 4000,
  });

  try {
    console.log('1. Menghubungkan ke Azure PostgreSQL (Source)...');
    await azureClient.connect();
    console.log('   ✅ Terhubung ke Azure!');

    console.log('2. Menghubungkan ke Local Docker PostgreSQL (Destination)...');
    await dockerClient.connect();
    console.log('   ✅ Terhubung ke Docker!');

    // 1. Sinkronisasi Users
    console.log('\n3. Menyinkronkan Tabel Users...');
    const usersRes = await azureClient.query('SELECT * FROM users ORDER BY id ASC');
    for (const u of usersRes.rows) {
      await dockerClient.query(
        `INSERT INTO users (id, name, username, password, role, created_at)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (id) DO UPDATE 
         SET name = EXCLUDED.name, username = EXCLUDED.username, password = EXCLUDED.password, role = EXCLUDED.role`,
        [u.id, u.name, u.username, u.password, u.role, u.created_at]
      );
    }
    await dockerClient.query("SELECT setval('users_id_seq', (SELECT COALESCE(MAX(id), 1) FROM users))");
    console.log(`   ✅ ${usersRes.rows.length} users berhasil disinkronkan.`);

    // 2. Sinkronisasi Lomba
    console.log('\n4. Menyinkronkan Tabel Lomba...');
    const lombaRes = await azureClient.query('SELECT * FROM lomba ORDER BY id ASC');
    for (const l of lombaRes.rows) {
      await dockerClient.query(
        `INSERT INTO lomba (id, title, description, thumbnail_url, event_date, total_quota, available_quota, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (id) DO UPDATE 
         SET title = EXCLUDED.title, description = EXCLUDED.description, thumbnail_url = EXCLUDED.thumbnail_url,
             event_date = EXCLUDED.event_date, total_quota = EXCLUDED.total_quota, available_quota = EXCLUDED.available_quota`,
        [l.id, l.title, l.description, l.thumbnail_url, l.event_date, l.total_quota, l.available_quota, l.created_at]
      );
    }
    await dockerClient.query("SELECT setval('lomba_id_seq', (SELECT COALESCE(MAX(id), 1) FROM lomba))");
    console.log(`   ✅ ${lombaRes.rows.length} lomba berhasil disinkronkan.`);

    // 3. Sinkronisasi Pendaftaran
    console.log('\n5. Menyinkronkan Tabel Pendaftaran (Tiket Peserta)...');
    const regRes = await azureClient.query('SELECT * FROM pendaftaran ORDER BY id ASC');
    for (const p of regRes.rows) {
      await dockerClient.query(
        `INSERT INTO pendaftaran (id, user_id, lomba_id, confirmation_code, email, phone, gender, id_number, birth_info, address, institution, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
         ON CONFLICT (confirmation_code) DO NOTHING`,
        [p.id, p.user_id, p.lomba_id, p.confirmation_code, p.email, p.phone, p.gender, p.id_number, p.birth_info, p.address, p.institution, p.created_at]
      );
    }
    if (regRes.rows.length > 0) {
      await dockerClient.query("SELECT setval('pendaftaran_id_seq', (SELECT COALESCE(MAX(id), 1) FROM pendaftaran))");
    }
    console.log(`   ✅ ${regRes.rows.length} pendaftaran berhasil disinkronkan.`);

    console.log('\n========================================================');
    console.log('🎉 SINKRONISASI SELESAI DENGAN SUKSES! Database Docker Siap Digunakan.');
    console.log('========================================================\n');

  } catch (err) {
    console.error('❌ Gagal menyinkronkan database:', err.message);
  } finally {
    await azureClient.end();
    await dockerClient.end();
  }
}

syncDatabases();
