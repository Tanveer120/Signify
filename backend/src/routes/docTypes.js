const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const docTypeController = require('../controllers/docTypeController');

router.use(authMiddleware);

router.get('/', docTypeController.getAll);

module.exports = router;
