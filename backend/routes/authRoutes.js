// backend/routes/authRoutes.js
const express = require('express');
const router = express.Router();
// backend/routes/authRoutes.js (snippet)
// Must correctly link to the controller
const authController = require('../controllers/authController'); 
// ...

// backend/routes/authRoutes.js
// ... imports ...

router.post('/register', authController.register); // Correctly uses /register
router.post('/login', authController.login);       // Correctly uses /login

// ... exports ...    // POST /api/auth/login

module.exports = router;