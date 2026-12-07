const express = require('express');
const router = express.Router();
const { getStatus, startVm, stopVm } = require('../controllers/vmController');

// Kontrol VM Azure simpel (tanpa PIN)
router.get('/status', getStatus);
router.post('/start', startVm);
router.post('/stop', stopVm);

module.exports = router;
