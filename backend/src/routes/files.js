const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const fileController = require('../controllers/fileController');

router.use(authMiddleware);

router.post('/upload', fileController.upload);
router.get('/status', fileController.checkStatus);
router.get('/download', fileController.download);

module.exports = router;
