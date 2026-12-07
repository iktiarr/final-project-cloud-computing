const express = require('express');
const router = express.Router();
const { vmAuth, getStatus, startVm } = require('../controllers/vmController');

// Kontrol VM Azure (tanpa ketergantungan database)
router.get('/status', vmAuth, getStatus);
router.post('/start', vmAuth, startVm);

module.exports = router;
