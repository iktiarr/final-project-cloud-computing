const db = require('../config/db');

// Pastikan kolom is_active tersedia (auto-ensure agar tidak error di DB baru)
let schemaChecked = false;
const ensureIsActiveColumn = async () => {
  if (schemaChecked) return;
  schemaChecked = true;
  try {
    await db.query('ALTER TABLE lomba ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE');
  } catch (err) {
    // Abaikan jika sudah ada
  }
};

// Ambil semua daftar lomba (Publik hanya melihat yang aktif, Admin melihat semua dengan ?include_inactive=true)
const getAllLomba = async (req, res, next) => {
  try {
    await ensureIsActiveColumn();
    const includeInactive = req.query.include_inactive === 'true';
    const sql = includeInactive
      ? 'SELECT id, title, description, thumbnail_url, event_date, total_quota, available_quota, COALESCE(is_active, true) AS is_active, created_at FROM lomba ORDER BY event_date ASC'
      : 'SELECT id, title, description, thumbnail_url, event_date, total_quota, available_quota, COALESCE(is_active, true) AS is_active, created_at FROM lomba WHERE COALESCE(is_active, true) = true ORDER BY event_date ASC';

    const result = await db.query(sql);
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
    await ensureIsActiveColumn();
    const { id } = req.params;
    const result = await db.query(
      'SELECT id, title, description, thumbnail_url, event_date, total_quota, available_quota, COALESCE(is_active, true) AS is_active, created_at FROM lomba WHERE id = $1',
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
    await ensureIsActiveColumn();
    const { title, description, thumbnail_url, event_date, total_quota, is_active } = req.body;

    if (!title || !event_date || total_quota === undefined) {
      return res.status(400).json({ message: 'Judul, tanggal acara, dan kuota wajib diisi.' });
    }

    const quota = parseInt(total_quota, 10);
    if (isNaN(quota) || quota <= 0) {
      return res.status(400).json({ message: 'Total kuota harus berupa angka positif.' });
    }

    const activeStatus = is_active !== undefined ? Boolean(is_active) : true;

    const result = await db.query(
      `INSERT INTO lomba (title, description, thumbnail_url, event_date, total_quota, available_quota, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [title, description || '', thumbnail_url || '', event_date, quota, quota, activeStatus]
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

// Update lomba (Hanya Admin - mendukung edit data & toggle aktif/tidak aktif)
const updateLomba = async (req, res, next) => {
  try {
    await ensureIsActiveColumn();
    const { id } = req.params;
    const { title, description, thumbnail_url, event_date, total_quota, available_quota, is_active } = req.body;

    const check = await db.query('SELECT * FROM lomba WHERE id = $1', [id]);
    if (check.rows.length === 0) {
      return res.status(404).json({ message: 'Lomba tidak ditemukan.' });
    }

    const existing = check.rows[0];

    // Jika total_quota diubah dan available_quota tidak dikirim eksplisit, sesuaikan selisihnya dengan aman
    let nextTotalQuota = existing.total_quota;
    let nextAvailableQuota = existing.available_quota;

    if (total_quota !== undefined) {
      const parsedTotal = parseInt(total_quota, 10);
      if (!isNaN(parsedTotal) && parsedTotal >= 0) {
        const registeredCount = existing.total_quota - existing.available_quota;
        nextTotalQuota = parsedTotal;
        nextAvailableQuota =
          available_quota !== undefined
            ? parseInt(available_quota, 10)
            : Math.max(0, parsedTotal - registeredCount);
      }
    } else if (available_quota !== undefined) {
      nextAvailableQuota = parseInt(available_quota, 10);
    }

    const nextActive = is_active !== undefined ? Boolean(is_active) : (existing.is_active ?? true);

    const result = await db.query(
      `UPDATE lomba 
       SET title = $1, description = $2, thumbnail_url = $3, event_date = $4, total_quota = $5, available_quota = $6, is_active = $7
       WHERE id = $8
       RETURNING *`,
      [
        title ?? existing.title,
        description ?? existing.description,
        thumbnail_url ?? existing.thumbnail_url,
        event_date ?? existing.event_date,
        nextTotalQuota,
        nextAvailableQuota,
        nextActive,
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
