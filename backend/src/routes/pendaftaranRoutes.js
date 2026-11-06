const express = require('express');
const router = express.Router();
const pendaftaranController = require('../controllers/pendaftaranController');
const { verifyToken, requireAdmin } = require('../middleware/authMiddleware');

// Verifikasi kode pendaftaran (publik)
router.get('/verify/:code', pendaftaranController.getRegistrationByCode);

// Pendaftaran oleh user login
router.post('/', verifyToken, pendaftaranController.registerLomba);

// Riwayat pendaftaran milik user yang login
router.get('/my', verifyToken, pendaftaranController.getMyRegistrations);

// Seluruh data pendaftaran (Admin only)
router.get('/all', verifyToken, requireAdmin, pendaftaranController.getAllRegistrations);

module.exports = router;

