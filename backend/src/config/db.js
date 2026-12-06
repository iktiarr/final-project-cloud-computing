const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
require('dotenv').config();

const { Pool } = require('pg');

// 1. Primary Pool: Microsoft Azure Cloud VM
const primaryPool = new Pool({
  host: process.env.DB_HOST || '70.153.147.184',
  port: parseInt(process.env.DB_PORT || '5432', 10),
  user: process.env.DB_USER || 'admin_cloud',
  password: process.env.DB_PASSWORD || 'password_lomba123',
  database: process.env.DB_NAME || 'lomba_db',
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000, // 5 detik timeout agar cepat failover jika Azure down
});

primaryPool.on('error', (err) => {
  console.error('[Azure DB Primary] Idle client error:', err.message);
});

// 2. Backup Pool: Local Docker PostgreSQL (otomatis nonaktif di cloud serverless seperti Vercel)
const isBackupEnabled =
  !process.env.VERCEL &&
  process.env.BACKUP_DB_ENABLED !== 'false';
let backupPool = null;

if (isBackupEnabled) {
  backupPool = new Pool({
    host: process.env.BACKUP_DB_HOST || 'localhost',
    port: parseInt(process.env.BACKUP_DB_PORT || '5432', 10),
    user: process.env.BACKUP_DB_USER || 'admin_cloud',
    password: process.env.BACKUP_DB_PASSWORD || 'password_lomba123',
    database: process.env.BACKUP_DB_NAME || 'lomba_db',
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 3000,
  });

  backupPool.on('error', (err) => {
    console.error('[Docker DB Backup] Idle client error:', err.message);
  });
}

// Helper deteksi operasi tulis
const isWriteOperation = (text) => {
  if (typeof text !== 'string') return false;
  return /^\s*(INSERT|UPDATE|DELETE|CREATE|ALTER|DROP|TRUNCATE)/i.test(text);
};

// Cerdas Query: Primary Azure -> Dual-write / Replikasi ke Docker -> Auto-failover
const query = async (text, params) => {
  const isWrite = isWriteOperation(text);

  try {
    // Jalankan ke Primary (Azure) terlebih dahulu
    const result = await primaryPool.query(text, params);

    // Jika ini operasi tulis (INSERT/UPDATE/DELETE), replikasi juga ke Docker Backup
    if (isWrite && backupPool) {
      backupPool.query(text, params).catch((backupErr) => {
        console.warn('[Dual-Write Warning] Gagal sinkron ke Docker Backup:', backupErr.message);
      });
    }

    return result;
  } catch (primaryErr) {
    // Jika Azure gagal / down dan Docker Backup aktif, lakukan failover otomatis
    if (backupPool) {
      console.warn(`[Failover Aktif] Azure gagal (${primaryErr.message}), mengalihkan query ke Local Docker Backup...`);
      return await backupPool.query(text, params);
    }
    throw primaryErr;
  }
};

// Cerdas Connect: Untuk transaksi DB (BEGIN ... COMMIT)
const connect = async () => {
  try {
    const client = await primaryPool.connect();
    client.isBackup = false;
    return client;
  } catch (primaryErr) {
    if (backupPool) {
      console.warn(`[Failover Transaksi] Azure down (${primaryErr.message}), transaksi dialihkan ke Local Docker Backup!`);
      const client = await backupPool.connect();
      client.isBackup = true;
      return client;
    }
    throw primaryErr;
  }
};

// Helper Replikasi Transaksi Pendaftaran ke Docker Backup
const replicateRegistrationToBackup = async (registrationData, lombaId) => {
  if (!backupPool) return;
  try {
    const insertQuery = `
      INSERT INTO pendaftaran (
        user_id, lomba_id, confirmation_code, email, phone, gender,
        id_number, birth_info, address, institution
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      ON CONFLICT (confirmation_code) DO NOTHING
    `;
    await backupPool.query(insertQuery, [
      registrationData.user_id,
      lombaId,
      registrationData.confirmation_code,
      registrationData.email,
      registrationData.phone,
      registrationData.gender,
      registrationData.id_number,
      registrationData.birth_info,
      registrationData.address,
      registrationData.institution,
    ]);
    await backupPool.query('UPDATE lomba SET available_quota = available_quota - 1 WHERE id = $1', [lombaId]);
    console.log(`[Backup Sync] Pendaftaran tiket ${registrationData.confirmation_code} berhasil direplikasi ke Docker!`);
  } catch (err) {
    console.warn('[Backup Sync Warning] Gagal mereplikasi pendaftaran ke Docker:', err.message);
  }
};

// Cek status kesehatan kedua database
const checkHealth = async () => {
  const result = {
    azure_primary: { connected: false },
    docker_backup: { connected: false },
    active_database: 'none',
  };

  try {
    const res = await primaryPool.query('SELECT NOW() as now, current_database() as database');
    result.azure_primary = {
      connected: true,
      host: process.env.DB_HOST || '70.153.147.184',
      database: res.rows[0].database,
      server_time: res.rows[0].now,
    };
    result.active_database = 'azure (primary)';
  } catch (err) {
    result.azure_primary = {
      connected: false,
      host: process.env.DB_HOST || '70.153.147.184',
      error: err.message,
    };
  }

  if (backupPool) {
    try {
      const res = await backupPool.query('SELECT NOW() as now, current_database() as database');
      result.docker_backup = {
        connected: true,
        host: process.env.BACKUP_DB_HOST || 'localhost',
        database: res.rows[0].database,
        server_time: res.rows[0].now,
      };
      if (!result.azure_primary.connected) {
        result.active_database = 'docker_backup (failover aktif)';
      }
    } catch (err) {
      result.docker_backup = {
        connected: false,
        host: process.env.BACKUP_DB_HOST || 'localhost',
        error: err.message,
      };
    }
  }

  return result;
};

// Objek pool wrapper untuk kompatibilitas ke pendaftaranController
const poolWrapper = {
  connect,
  query,
  end: async () => {
    await primaryPool.end();
    if (backupPool) await backupPool.end();
  },
};

module.exports = {
  query,
  pool: poolWrapper,
  primaryPool,
  backupPool,
  replicateRegistrationToBackup,
  checkHealth,
};
