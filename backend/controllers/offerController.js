// backend/controllers/offerController.js
const db = require('../config/db');
const { handleDbError } = require('./userController');

// ** C - Create Offer **
exports.createOffer = async (req, res) => {
    const { PropertyID, AgentID, DiscountAmount, DiscountPercentage, StartDate, EndDate, Terms, Description } = req.body;
    try {
        const query = 'INSERT INTO Offers (PropertyID, AgentID, DiscountAmount, DiscountPercentage, StartDate, EndDate, Terms, Description) VALUES (?, ?, ?, ?, ?, ?, ?, ?)';
        const [result] = await db.execute(query, [PropertyID, AgentID || null, DiscountAmount || null, DiscountPercentage || null, StartDate, EndDate, Terms, Description]);
        res.status(201).json({ OfferID: result.insertId, message: 'Offer created successfully.' });
    } catch (error) {
        handleDbError(res, error);
    }
};

// ** R - Read All Offers (with Property Address and Agent Name) **
exports.getOffers = async (req, res) => {
    try {
        const query = `
            SELECT 
                o.*, 
                p.Address AS PropertyAddress, p.Price AS PropertyPrice,
                u.Name AS AgentName
            FROM Offers o
            JOIN Properties p ON o.PropertyID = p.PropertyID
            LEFT JOIN Agents a ON o.AgentID = a.AgentID  /* Use LEFT JOIN as AgentID is nullable */
            LEFT JOIN Users u ON a.UserID = u.UserID
        `;
        const [offers] = await db.query(query);
        res.status(200).json(offers);
    } catch (error) {
        handleDbError(res, error);
    }
};

// ** R - Read Single Offer **
exports.getOfferById = async (req, res) => {
    const { id } = req.params;
    try {
        const query = `
            SELECT 
                o.*, 
                p.Address AS PropertyAddress, p.Price AS PropertyPrice,
                u.Name AS AgentName
            FROM Offers o
            JOIN Properties p ON o.PropertyID = p.PropertyID
            LEFT JOIN Agents a ON o.AgentID = a.AgentID
            LEFT JOIN Users u ON a.UserID = u.UserID
            WHERE o.OfferID = ?
        `;
        const [offer] = await db.query(query, [id]);
        if (offer.length === 0) {
            return res.status(404).json({ error: 'Offer not found.' });
        }
        res.status(200).json(offer[0]);
    } catch (error) {
        handleDbError(res, error);
    }
};

// ** U - Update Offer **
exports.updateOffer = async (req, res) => {
    const { id } = req.params;
    const { PropertyID, AgentID, DiscountAmount, DiscountPercentage, StartDate, EndDate, Terms, Description } = req.body;
    try {
        const query = 'UPDATE Offers SET PropertyID=?, AgentID=?, DiscountAmount=?, DiscountPercentage=?, StartDate=?, EndDate=?, Terms=?, Description=? WHERE OfferID = ?';
        const [result] = await db.execute(query, [PropertyID, AgentID || null, DiscountAmount || null, DiscountPercentage || null, StartDate, EndDate, Terms, Description, id]);
        
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Offer not found or no changes made.' });
        }
        res.status(200).json({ message: `Offer ID ${id} updated successfully.` });
    } catch (error) {
        handleDbError(res, error);
    }
};

// ** D - Delete Offer **
exports.deleteOffer = async (req, res) => {
    const { id } = req.params;
    try {
        const [result] = await db.execute('DELETE FROM Offers WHERE OfferID = ?', [id]);
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Offer not found.' });
        }
        res.status(200).json({ message: `Offer ID ${id} deleted successfully.` });
    } catch (error) {
        // Error 1451: Cannot delete if linked to Bookings
        if (error.errno === 1451) {
            return res.status(400).json({ error: 'Cannot delete offer. It is linked to existing Bookings.' });
        }
        handleDbError(res, error);
    }
};