const express = require('express');
const router = express.Router();
const lombaController = require('../controllers/lombaController');
const { verifyToken, requireAdmin } = require('../middleware/authMiddleware');

// Public routes
router.get('/', lombaController.getAllLomba);
router.get('/:id', lombaController.getLombaById);

// Admin-only routes
router.post('/', verifyToken, requireAdmin, lombaController.createLomba);
router.put('/:id', verifyToken, requireAdmin, lombaController.updateLomba);
router.delete('/:id', verifyToken, requireAdmin, lombaController.deleteLomba);

module.exports = router;

