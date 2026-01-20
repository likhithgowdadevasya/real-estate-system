// backend/config/db.js
const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME, // ✅ FIXED
    port: process.env.DB_PORT,     // ✅ IMPORTANT
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    ssl: {
        rejectUnauthorized: false  // ✅ REQUIRED FOR RAILWAY
    }
});

// Test connection
(async () => {
    try {
        const connection = await pool.getConnection();
        console.log("✅ Database connection successful!");
        connection.release();
    } catch (err) {
        console.error("🚨 FATAL DATABASE ERROR: Could not connect to MySQL.");
        console.error(err.message);
    }
})();

module.exports = pool;
