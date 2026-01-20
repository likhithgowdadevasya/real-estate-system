// backend/routes/propertyRoutes.js
const express = require('express');
const router = express.Router();

const {
    createProperty,
    getProperties,
    getPropertyById,
    updateProperty,
    deleteProperty,
    getPropertiesWithStatus
} = require('../controllers/propertyController');

// PROPERTY ROUTES
router.post('/', createProperty);
router.get('/', getProperties);
router.get('/with-status', getPropertiesWithStatus);   // ✅ FIXED
router.get('/:id', getPropertyById);
router.put('/:id', updateProperty);
router.delete('/:id', deleteProperty);

module.exports = router;
