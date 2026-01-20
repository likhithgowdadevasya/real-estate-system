// backend/config/db.js
const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_DATABASE,
    waitForConnections: true,
    connectionLimit: 10, // Max number of concurrent connections
    queueLimit: 0
});
pool.getConnection()
    .then(connection => {
        console.log("Database connection successful!");
        connection.release(); // Release the test connection immediately
    })
    .catch(err => {
        // This will now print the crucial error message (like access denied or refused connection)
        console.error("🚨 FATAL DATABASE ERROR: Could not connect to MySQL.");
        console.error(err.message);
        // We will NOT exit the process here, letting Node proceed and fail gracefully later.
        // If the error is CRITICAL (like access denied), the server will fail on the first query.
    });
module.exports = pool;