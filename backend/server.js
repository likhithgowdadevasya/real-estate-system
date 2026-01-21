// backend/server.js
const express = require('express');
const cors = require('cors');
require('dotenv').config();
require('./config/initDb');

const app = express();
const PORT = process.env.PORT || 5000;
const fs = require('fs'); // fs is unused in this snippet, but kept if needed elsewhere

// --- Middleware ---
app.use(cors()); // Enable Cross-Origin Resource Sharing
app.use(express.json()); // Body parser middleware for JSON

// --- Routes ---
app.get('/', (req, res) => {
    res.send('Real Estate Property Management API is running...');
});

// Primary Entity Routes
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/agents', require('./routes/agentRoutes'));
app.use('/api/properties', require('./routes/propertyRoutes'));
app.use('/api/offers', require('./routes/offerRoutes'));
app.use('/api/bookings', require('./routes/bookingRoutes.js'));

// Additional Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));


// --- Server Start ---
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});