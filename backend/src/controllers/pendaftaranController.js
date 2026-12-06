const crypto = require('crypto');
const db = require('../config/db');

// Fungsi pembantu generate kode konfirmasi unik (maksimal 10 karakter: REG- + 6 karakter hex)
const generateConfirmationCode = () => {
  return 'REG-' + crypto.randomBytes(3).toString('hex').toUpperCase();
};

// Daftar Lomba (User yang sedang login)
const registerLomba = async (req, res, next) => {
  const client = await db.pool.connect();
  try {
    const userId = req.user?.id || req.body.user_id;
    if (!userId) {
      return res.status(401).json({ message: 'User tidak teridentifikasi. Silakan login terlebih dahulu.' });
    }

    const {
      name,
      lomba_id,
      email,
      phone,
      gender,
      id_number,
      birth_info,
      address,
      institution,
    } = req.body;

    // Validasi input
    if (!lomba_id || !email || !phone || !gender || !id_number || !birth_info || !address || !institution) {
      return res.status(400).json({ message: 'Semua kolom formulir pendaftaran wajib diisi.' });
    }

    await client.query('BEGIN');

    // Jika user memperbarui nama lengkap di form, sinkronkan ke profil users
    if (name && name.trim()) {
      await client.query('UPDATE users SET name = $1 WHERE id = $2', [name.trim(), userId]);
    }

    // 1. Cek apakah lomba ada dan ambil kuota dengan kunci baris (FOR UPDATE)
    const lombaRes = await client.query('SELECT * FROM lomba WHERE id = $1 FOR UPDATE', [lomba_id]);
    if (lombaRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Lomba tidak ditemukan.' });
    }

    const lomba = lombaRes.rows[0];

    // Cek apakah lomba sedang aktif
    if (lomba.is_active === false) {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Maaf, pendaftaran untuk acara ini sedang dinonaktifkan.' });
    }

    // 2. Cek apakah kuota masih tersedia
    if (lomba.available_quota <= 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Maaf, kuota untuk lomba ini sudah habis!' });
    }

    // 3. Cek apakah user sudah pernah mendaftar di lomba ini
    const existingReg = await client.query(
      'SELECT id FROM pendaftaran WHERE user_id = $1 AND lomba_id = $2',
      [userId, lomba_id]
    );
    if (existingReg.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(409).json({ message: 'Anda sudah pernah mendaftar pada lomba ini.' });
    }

    // 4. Generate kode konfirmasi unik (maksimal 10 karakter)
    let confirmationCode = generateConfirmationCode();
    let isCodeUnique = false;
    let attempts = 0;
    while (!isCodeUnique && attempts < 10) {
      const codeCheck = await client.query('SELECT id FROM pendaftaran WHERE confirmation_code = $1', [confirmationCode]);
      if (codeCheck.rows.length === 0) {
        isCodeUnique = true;
      } else {
        confirmationCode = generateConfirmationCode();
        attempts++;
      }
    }

    // 5. Simpan pendaftaran
    const insertQuery = `
      INSERT INTO pendaftaran (
        user_id, lomba_id, confirmation_code, email, phone, gender,
        id_number, birth_info, address, institution
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING *
    `;
    const regResult = await client.query(insertQuery, [
      userId,
      lomba_id,
      confirmationCode,
      email.trim(),
      phone.trim(),
      gender.trim(),
      id_number.trim(),
      birth_info.trim(),
      address.trim(),
      institution.trim(),
    ]);

    // 6. Kurangi available_quota lomba sebanyak 1
    await client.query(
      'UPDATE lomba SET available_quota = available_quota - 1 WHERE id = $1',
      [lomba_id]
    );

    await client.query('COMMIT');

    // Replikasi otomatis ke Docker Backup jika transaksi berhasil di Azure
    if (!client.isBackup && db.replicateRegistrationToBackup) {
      db.replicateRegistrationToBackup(regResult.rows[0], lomba_id).catch(() => {});
    }

    res.status(201).json({
      success: true,
      message: 'Pendaftaran lomba berhasil!',
      data: {
        registration: regResult.rows[0],
        lombaTitle: lomba.title,
      },
    });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
};

// Ambil riwayat pendaftaran user login (disertai nama peserta untuk cetak PDF)
const getMyRegistrations = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const query = `
      SELECT 
        p.*,
        u.name AS user_name,
        u.username AS user_username,
        l.title AS lomba_title,
        l.thumbnail_url AS lomba_thumbnail,
        l.event_date AS lomba_event_date
      FROM pendaftaran p
      JOIN users u ON p.user_id = u.id
      JOIN lomba l ON p.lomba_id = l.id
      WHERE p.user_id = $1
      ORDER BY p.created_at DESC
    `;
    const result = await db.query(query, [userId]);

    res.json({
      success: true,
      data: result.rows,
    });
  } catch (err) {
    next(err);
  }
};

// Ambil riwayat pendaftaran berdasarkan userId param
const getRegistrationsByUserId = async (req, res, next) => {
  try {
    const targetUserId = req.params.userId;
    if (req.user.role !== 'admin' && String(req.user.id) !== String(targetUserId)) {
      return res.status(403).json({ message: 'Akses ditolak: Anda tidak memiliki akses ke riwayat user ini.' });
    }

    const query = `
      SELECT 
        p.*,
        u.name AS user_name,
        u.username AS user_username,
        l.title AS lomba_title,
        l.thumbnail_url AS lomba_thumbnail,
        l.event_date AS lomba_event_date
      FROM pendaftaran p
      JOIN users u ON p.user_id = u.id
      JOIN lomba l ON p.lomba_id = l.id
      WHERE p.user_id = $1
      ORDER BY p.created_at DESC
    `;
    const result = await db.query(query, [targetUserId]);

    res.json({
      success: true,
      data: result.rows,
    });
  } catch (err) {
    next(err);
  }
};

// Ambil seluruh data pendaftaran (Hanya Admin)
const getAllRegistrations = async (req, res, next) => {
  try {
    const query = `
      SELECT 
        p.*,
        u.name AS user_name,
        u.username AS user_username,
        l.title AS lomba_title,
        l.event_date AS lomba_event_date
      FROM pendaftaran p
      JOIN users u ON p.user_id = u.id
      JOIN lomba l ON p.lomba_id = l.id
      ORDER BY p.created_at DESC
    `;
    const result = await db.query(query);

    res.json({
      success: true,
      data: result.rows,
    });
  } catch (err) {
    next(err);
  }
};

// Cek pendaftaran berdasarkan Kode Konfirmasi (Detail Lengkap untuk Cek Registrasi Admin)
const getRegistrationByCode = async (req, res, next) => {
  try {
    const { code } = req.params;
    const cleanCode = (code || '').trim().toUpperCase();
    const query = `
      SELECT 
        p.*,
        u.name AS user_name,
        u.username AS user_username,
        l.title AS lomba_title,
        l.event_date AS lomba_event_date,
        l.thumbnail_url AS lomba_thumbnail
      FROM pendaftaran p
      JOIN users u ON p.user_id = u.id
      JOIN lomba l ON p.lomba_id = l.id
      WHERE UPPER(p.confirmation_code) = $1
    `;
    const result = await db.query(query, [cleanCode]);

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Kode tiket tidak terdaftar dalam sistem.' });
    }

    res.json({
      success: true,
      data: result.rows[0],
    });
  } catch (err) {
    next(err);
  }
};

// Edit data pendaftaran peserta (Hanya Admin)
const updateRegistration = async (req, res, next) => {
  try {
    const { id } = req.params;
    const {
      user_name,
      email,
      phone,
      gender,
      id_number,
      birth_info,
      institution,
      address,
    } = req.body;

    const existingRes = await db.query('SELECT * FROM pendaftaran WHERE id = $1', [id]);
    if (existingRes.rows.length === 0) {
      return res.status(404).json({ message: 'Data pendaftaran tidak ditemukan.' });
    }
    const existing = existingRes.rows[0];

    // Jika nama peserta ikut diubah, perbarui juga tabel users
    if (user_name && user_name.trim()) {
      await db.query('UPDATE users SET name = $1 WHERE id = $2', [user_name.trim(), existing.user_id]);
    }

    const updated = await db.query(
      `UPDATE pendaftaran
       SET email = $1, phone = $2, gender = $3, id_number = $4,
           birth_info = $5, institution = $6, address = $7
       WHERE id = $8
       RETURNING *`,
      [
        email?.trim() ?? existing.email,
        phone?.trim() ?? existing.phone,
        gender?.trim() ?? existing.gender,
        id_number?.trim() ?? existing.id_number,
        birth_info?.trim() ?? existing.birth_info,
        institution?.trim() ?? existing.institution,
        address?.trim() ?? existing.address,
        id,
      ]
    );

    res.json({
      success: true,
      message: 'Data pendaftar berhasil diperbarui!',
      data: updated.rows[0],
    });
  } catch (err) {
    next(err);
  }
};

// Hapus data pendaftaran peserta & kembalikan +1 available_quota lomba (Hanya Admin)
const deleteRegistration = async (req, res, next) => {
  const client = await db.pool.connect();
  try {
    const { id } = req.params;

    await client.query('BEGIN');

    const regRes = await client.query('SELECT * FROM pendaftaran WHERE id = $1 FOR UPDATE', [id]);
    if (regRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Data pendaftaran tidak ditemukan.' });
    }

    const registration = regRes.rows[0];

    await client.query('DELETE FROM pendaftaran WHERE id = $1', [id]);
    await client.query(
      'UPDATE lomba SET available_quota = LEAST(total_quota, available_quota + 1) WHERE id = $1',
      [registration.lomba_id]
    );

    await client.query('COMMIT');

    // Sinkronkan penghapusan ke Docker Backup jika berjalan di Azure Primary
    if (!client.isBackup && db.backupPool) {
      db.backupPool
        .query('DELETE FROM pendaftaran WHERE confirmation_code = $1', [registration.confirmation_code])
        .then(() =>
          db.backupPool.query(
            'UPDATE lomba SET available_quota = LEAST(total_quota, available_quota + 1) WHERE id = $1',
            [registration.lomba_id]
          )
        )
        .catch(() => {});
    }

    res.json({
      success: true,
      message: 'Pendaftaran berhasil dihapus dan kuota dikembalikan.',
    });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
};

module.exports = {
  registerLomba,
  getMyRegistrations,
  getRegistrationsByUserId,
  getAllRegistrations,
  getRegistrationByCode,
  updateRegistration,
  deleteRegistration,
};
