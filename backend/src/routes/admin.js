const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const adminOnly = require('../middleware/admin');
const adminController = require('../controllers/adminController');

router.use(authMiddleware);
router.use(adminOnly);

router.get('/users', adminController.getUsers);
router.post('/create-user', adminController.createUser);
router.post('/document-types', adminController.createDocType);
router.put('/document-types/:id', adminController.updateDocType);
router.delete('/document-types/:id', adminController.deleteDocType);

module.exports = router;
