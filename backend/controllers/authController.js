const db = require('../config/db');
const bcrypt = require('bcryptjs');

// Helper function to handle database errors (assuming it was defined elsewhere or is now here)
const handleDbError = (res, error) => {
    console.error('Database Operation Failed:', error.message);
    if (error.errno === 1062) {
        return res.status(409).json({ error: 'Email already exists.', details: error.message });
    }
    res.status(500).json({ error: 'Internal server error.', details: error.message });
};

// backend/controllers/authController.js (Replace existing exports.register)

// --- User Registration ---
exports.register = async (req, res) => {
    const { Name, Email, Password } = req.body;
    
    const Role = req.body.Role || 'User'; 
    const ContactNumber = req.body.ContactNumber || '0'; 

    if (!Email || !Password || !Name) {
        return res.status(400).json({ error: 'Name, Email, and Password are required.' });
    }
    
    let connection;
    try {
        connection = await db.getConnection();
        await connection.beginTransaction();

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(Password, salt);

        // 3. Insert New User
        const userQuery = 'INSERT INTO Users (Name, Role, ContactNumber, Email, Password) VALUES (?, ?, ?, ?, ?)';
        const [userResult] = await connection.execute(userQuery, [Name, Role, ContactNumber, Email, hashedPassword]);
        const newUserID = userResult.insertId;

        // 4. If the role is 'Agent', create a corresponding Agent record
        if (Role === 'Agent') {
            // 🎯 FIXED: Use a static PENDING placeholder for the license number
            const license = `PENDING-USER-${newUserID}`; 
            const commission = 0.00;
            
            const agentQuery = 'INSERT INTO Agents (UserID, LicenseNumber, CommissionRate) VALUES (?, ?, ?)';
            await connection.execute(agentQuery, [newUserID, license, commission]);
        }

        await connection.commit();

        res.status(201).json({ 
            UserID: newUserID, 
            message: 'Registration successful. Agent profile created with pending details.' 
        });

    } catch (error) {
        if (connection) {
            await connection.rollback();
        }
        handleDbError(res, error);

    } finally {
        if (connection) {
            connection.release();
        }
    }
};

// ... exports.login (remains the same) ...
// --- User Login (remains the same) ---
exports.login = async (req, res) => {
    const { Email, Password } = req.body;
    
    try {
        const [users] = await db.query('SELECT UserID, Name, Email, Password, Role FROM Users WHERE Email = ?', [Email]);
        if (users.length === 0) {
            return res.status(401).json({ error: 'Invalid Credentials.' });
        }
        const user = users[0];

        const isMatch = await bcrypt.compare(Password, user.Password);
        if (!isMatch) {
            return res.status(401).json({ error: 'Invalid Credentials.' });
        }

        res.json({
            UserID: user.UserID,
            Name: user.Name,
            Email: user.Email,
            Role: user.Role,
            message: 'Login successful.'
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Server error during login.' });
    }
};