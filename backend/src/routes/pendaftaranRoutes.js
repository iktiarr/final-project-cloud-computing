const express = require('express');
const router = express.Router();
const pendaftaranController = require('../controllers/pendaftaranController');
const { verifyToken, requireAdmin } = require('../middleware/authMiddleware');

// Verifikasi kode pendaftaran (publik / petugas registrasi ulang)
router.get('/verify/:code', pendaftaranController.getRegistrationByCode);

// Pendaftaran oleh user login
router.post('/', verifyToken, pendaftaranController.registerLomba);

// Riwayat pendaftaran milik user yang login
router.get('/my', verifyToken, pendaftaranController.getMyRegistrations);

// Riwayat pendaftaran berdasarkan userId (:userId)
router.get('/user/:userId', verifyToken, pendaftaranController.getRegistrationsByUserId);

// Seluruh data pendaftaran (Admin only)
router.get('/all', verifyToken, requireAdmin, pendaftaranController.getAllRegistrations);

// Edit & Hapus data pendaftaran peserta (Admin only)
router.put('/:id', verifyToken, requireAdmin, pendaftaranController.updateRegistration);
router.delete('/:id', verifyToken, requireAdmin, pendaftaranController.deleteRegistration);

module.exports = router;
