const express = require('express');
const router = express.Router();
const { vmAuth, getStatus, startVm, stopVm } = require('../controllers/vmController');

// Kontrol VM Azure (tanpa ketergantungan database)
router.get('/status', vmAuth, getStatus);
router.post('/start', vmAuth, startVm);
router.post('/stop', vmAuth, stopVm);

module.exports = router;
