// backend/routes/bookingRoutes.js
const express = require('express');
const router = express.Router();

const {
    cancelBooking,
    createBooking,
    getBookings,
    getBookingsByUser,
    getBookingsByAgent, // 🎯 NOTE: Ensure this is exported from bookingController.js
    getBookingById,
    updateBooking,
    deleteBooking
} = require('../controllers/bookingController');

// --- 1. Base CRUD Routes (No parameters) ---
router.get('/', getBookings); // GET /api/bookings
router.post('/', createBooking); // POST /api/bookings

// --- 2. Filtered/Specific Dynamic Routes (Must come before /:id) ---
// 🎯 ADDED: Route to fetch bookings by Agent ID
router.get('/agent/:agentId', getBookingsByAgent); // GET /api/bookings/agent/:agentId
router.get('/user/:userId', getBookingsByUser); // GET /api/bookings/user/:userId
router.post('/cancel/:id', cancelBooking); // POST /api/bookings/cancel/:id

// --- 3. Generic Dynamic ID Routes ---
router.get('/:id', getBookingById); // GET /api/bookings/:id
router.put('/:id', updateBooking); // PUT /api/bookings/:id
router.delete('/:id', deleteBooking); // DELETE /api/bookings/:id

module.exports = router;