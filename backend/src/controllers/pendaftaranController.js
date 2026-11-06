const crypto = require('crypto');
const db = require('../config/db');

// Fungsi pembantu generate kode konfirmasi unik (10 karakter alfanumerik)
const generateConfirmationCode = () => {
  return 'REG-' + crypto.randomBytes(3).toString('hex').toUpperCase();
};

// Daftar Lomba (User yang sedang login)
const registerLomba = async (req, res, next) => {
  const client = await db.pool.connect();
  try {
    const userId = req.user.id;
    const {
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

    // 1. Cek apakah lomba ada dan ambil kuota dengan kunci baris (FOR UPDATE)
    const lombaRes = await client.query('SELECT * FROM lomba WHERE id = $1 FOR UPDATE', [lomba_id]);
    if (lombaRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Lomba tidak ditemukan.' });
    }

    const lomba = lombaRes.rows[0];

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

    // 4. Generate kode konfirmasi unik
    let confirmationCode = generateConfirmationCode();
    let isCodeUnique = false;
    while (!isCodeUnique) {
      const codeCheck = await client.query('SELECT id FROM pendaftaran WHERE confirmation_code = $1', [confirmationCode]);
      if (codeCheck.rows.length === 0) {
        isCodeUnique = true;
      } else {
        confirmationCode = generateConfirmationCode();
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

    // 6. Kurangi available_quota lomba
    await client.query(
      'UPDATE lomba SET available_quota = available_quota - 1 WHERE id = $1',
      [lomba_id]
    );

    await client.query('COMMIT');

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

// Ambil riwayat pendaftaran user login
const getMyRegistrations = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const query = `
      SELECT 
        p.*,
        l.title AS lomba_title,
        l.thumbnail_url AS lomba_thumbnail,
        l.event_date AS lomba_event_date
      FROM pendaftaran p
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

// Cek pendaftaran berdasarkan Kode Konfirmasi (Publik / Verifikasi)
const getRegistrationByCode = async (req, res, next) => {
  try {
    const { code } = req.params;
    const query = `
      SELECT 
        p.confirmation_code,
        p.email,
        p.institution,
        p.created_at,
        u.name AS user_name,
        l.title AS lomba_title,
        l.event_date AS lomba_event_date
      FROM pendaftaran p
      JOIN users u ON p.user_id = u.id
      JOIN lomba l ON p.lomba_id = l.id
      WHERE p.confirmation_code = $1
    `;
    const result = await db.query(query, [code.toUpperCase()]);

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Bukti pendaftaran tidak ditemukan.' });
    }

    res.json({
      success: true,
      data: result.rows[0],
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  registerLomba,
  getMyRegistrations,
  getAllRegistrations,
  getRegistrationByCode,
};

