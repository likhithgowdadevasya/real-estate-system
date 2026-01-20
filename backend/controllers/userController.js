// backend/controllers/userController.js

// ✅ Correct and reliable path from controllers/ to config/db.js
const db = require('../config/db');
// Helper function to handle database errors
const handleDbError = (res, error) => {
    console.error('Database Operation Failed:', error.message);
    // Use error.errno for specific MySQL errors (e.g., 1062 for duplicate entry)
    if (error.errno === 1062) {
        return res.status(409).json({ error: 'Email already exists.', details: error.message });
    }
    res.status(500).json({ error: 'Internal server error.', details: error.message });
};

// ** C - Create User **
exports.createUser = async (req, res) => {
    // Note: In a real app, hash the password using bcryptjs before inserting!
    const { Name, Role, ContactNumber, Email, Password } = req.body;
    try {
        const query = 'INSERT INTO Users (Name, Role, ContactNumber, Email, Password) VALUES (?, ?, ?, ?, ?)';
        const [result] = await db.execute(query, [Name, Role, ContactNumber, Email, Password]);
        res.status(201).json({ UserID: result.insertId, message: 'User created successfully.' });
    } catch (error) {
        handleDbError(res, error);
    }
};

// ** R - Read All Users **
exports.getUsers = async (req, res) => {
    try {
        // Exclude the Password field for security
        const [users] = await db.query('SELECT UserID, Name, Role, ContactNumber, Email FROM Users');
        res.status(200).json(users);
    } catch (error) {
        handleDbError(res, error);
    }
};

// ** R - Read Single User **
exports.getUserById = async (req, res) => {
    const { id } = req.params;
    try {
        const [user] = await db.query('SELECT UserID, Name, Role, ContactNumber, Email FROM Users WHERE UserID = ?', [id]);
        if (user.length === 0) {
            return res.status(404).json({ error: 'User not found.' });
        }
        res.status(200).json(user[0]);
    } catch (error) {
        handleDbError(res, error);
    }
};

// ** U - Update User **
exports.updateUser = async (req, res) => {
    const { id } = req.params;
    const { Name, Role, ContactNumber, Email } = req.body;
    // Note: Updating the password should be handled via a separate, secure route
    try {
        const query = 'UPDATE Users SET Name=?, Role=?, ContactNumber=?, Email=? WHERE UserID = ?';
        const [result] = await db.execute(query, [Name, Role, ContactNumber, Email, id]);
        
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'User not found or no changes made.' });
        }
        res.status(200).json({ message: `User ID ${id} updated successfully.` });
    } catch (error) {
        handleDbError(res, error);
    }
};

// ** D - Delete User **
exports.deleteUser = async (req, res) => {
    const { id } = req.params;
    try {
        const [result] = await db.execute('DELETE FROM Users WHERE UserID = ?', [id]);
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'User not found.' });
        }
        res.status(200).json({ message: `User ID ${id} deleted successfully.` });
    } catch (error) {
        // Error 1451: Cannot delete or update a parent row: a foreign key constraint fails
        if (error.errno === 1451) {
            return res.status(400).json({ error: 'Cannot delete user. This user is linked to existing Agents, Bookings, or other records.' });
        }
        handleDbError(res, error);
    }
};