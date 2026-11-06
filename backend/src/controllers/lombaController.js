const db = require('../config/db');

// Ambil semua daftar lomba
const getAllLomba = async (req, res, next) => {
  try {
    const result = await db.query(
      'SELECT id, title, description, thumbnail_url, event_date, total_quota, available_quota, created_at FROM lomba ORDER BY event_date ASC'
    );
    res.json({
      success: true,
      data: result.rows,
    });
  } catch (err) {
    next(err);
  }
};

// Ambil detail satu lomba berdasarkan ID
const getLombaById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await db.query(
      'SELECT id, title, description, thumbnail_url, event_date, total_quota, available_quota, created_at FROM lomba WHERE id = $1',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Lomba tidak ditemukan.' });
    }

    res.json({
      success: true,
      data: result.rows[0],
    });
  } catch (err) {
    next(err);
  }
};

// Buat lomba baru (Hanya Admin)
const createLomba = async (req, res, next) => {
  try {
    const { title, description, thumbnail_url, event_date, total_quota } = req.body;

    if (!title || !event_date || total_quota === undefined) {
      return res.status(400).json({ message: 'Judul, tanggal acara, dan kuota wajib diisi.' });
    }

    const quota = parseInt(total_quota, 10);
    if (isNaN(quota) || quota <= 0) {
      return res.status(400).json({ message: 'Total kuota harus berupa angka positif.' });
    }

    const result = await db.query(
      `INSERT INTO lomba (title, description, thumbnail_url, event_date, total_quota, available_quota)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [title, description || '', thumbnail_url || '', event_date, quota, quota]
    );

    res.status(201).json({
      success: true,
      message: 'Lomba berhasil ditambahkan!',
      data: result.rows[0],
    });
  } catch (err) {
    next(err);
  }
};

// Update lomba (Hanya Admin)
const updateLomba = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { title, description, thumbnail_url, event_date, total_quota, available_quota } = req.body;

    const check = await db.query('SELECT * FROM lomba WHERE id = $1', [id]);
    if (check.rows.length === 0) {
      return res.status(404).json({ message: 'Lomba tidak ditemukan.' });
    }

    const existing = check.rows[0];

    const result = await db.query(
      `UPDATE lomba 
       SET title = $1, description = $2, thumbnail_url = $3, event_date = $4, total_quota = $5, available_quota = $6
       WHERE id = $7
       RETURNING *`,
      [
        title ?? existing.title,
        description ?? existing.description,
        thumbnail_url ?? existing.thumbnail_url,
        event_date ?? existing.event_date,
        total_quota ?? existing.total_quota,
        available_quota ?? existing.available_quota,
        id,
      ]
    );

    res.json({
      success: true,
      message: 'Lomba berhasil diperbarui!',
      data: result.rows[0],
    });
  } catch (err) {
    next(err);
  }
};

// Hapus lomba (Hanya Admin)
const deleteLomba = async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await db.query('DELETE FROM lomba WHERE id = $1 RETURNING id', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Lomba tidak ditemukan.' });
    }

    res.json({
      success: true,
      message: 'Lomba berhasil dihapus!',
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getAllLomba,
  getLombaById,
  createLomba,
  updateLomba,
  deleteLomba,
};

