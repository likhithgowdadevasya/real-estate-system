const express = require('express');
    const router = express.Router();
    const adminController = require('../controllers/adminController');
    

    // NOTE: In a real app, middleware would ensure only Admin role can access these
    router.post('/backup', adminController.handleBackup);
    router.post('/restore', adminController.handleRestore);
    router.get('/backups', adminController.listBackups);

    module.exports = router;