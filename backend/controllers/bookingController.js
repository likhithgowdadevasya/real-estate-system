// backend/controllers/bookingController.js
const db = require('../config/db');
const { handleDbError } = require('./userController');

// ============================================================================
// 1. CANCEL BOOKING (NO CHANGES)
// ============================================================================
const cancelBooking = async (req, res) => {
    const { id } = req.params;
    const { userId } = req.body;

    let connection;

    try {
        connection = await db.getConnection();
        await connection.beginTransaction();

        const [rows] = await connection.query(
            `SELECT BookingID, UserID, PropertyID, BookingDate, Status 
             FROM Bookings WHERE BookingID = ?`,
            [id]
        );

        if (rows.length === 0) {
            await connection.rollback();
            return res.status(404).json({ error: 'Booking not found.' });
        }

        const booking = rows[0];
        const bookingDate = new Date(booking.BookingDate);
        const now = new Date();
        const limit = 2 * 24 * 60 * 60 * 1000;

        if (booking.UserID !== userId) {
            await connection.rollback();
            return res.status(403).json({ error: 'Unauthorized cancellation.' });
        }

        if (booking.Status === 'Cancelled') {
            await connection.rollback();
            return res.status(400).json({ error: 'Booking already cancelled.' });
        }

        if (now - bookingDate > limit) {
            await connection.rollback();
            return res.status(400).json({
                error: 'Allowed cancellation period (48 hours) has expired.'
            });
        }

        await connection.execute(
            `UPDATE Bookings SET Status = "Cancelled" WHERE BookingID = ?`,
            [id]
        );

        await connection.execute(
            `UPDATE Properties SET Status = "Available" WHERE PropertyID = ?`,
            [booking.PropertyID]
        );

        await connection.commit();

        res.status(200).json({
            message: `Booking ID ${id} cancelled. Property marked Available.`
        });

    } catch (error) {
        if (connection) await connection.rollback();
        return handleDbError(res, error);
    } finally {
        if (connection) connection.release();
    }
};

// ============================================================================
// 2. CREATE BOOKING (UPDATED TO USE STORED PROCEDURE)
// ============================================================================
const createBooking = async (req, res) => {
    const { UserID, PropertyID, AgentID, OfferID, BookingDate, Status, PaymentDetails, Duration } = req.body;

    let connection;

    try {
        connection = await db.getConnection();
        await connection.beginTransaction();

        // CALL STORED PROCEDURE
        const [rows] = await connection.query(
            `CALL sp_CreateBooking(?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                UserID,
                PropertyID,
                AgentID,
                OfferID || null,
                BookingDate,
                Status,
                PaymentDetails,
                Duration
            ]
        );

        const bookingId = rows[0][0].BookingID;

        // ⭐ IMPORTANT: Mark property as BOOKED
        await connection.execute(
            `UPDATE Properties SET Status = 'Booked' WHERE PropertyID = ?`,
            [PropertyID]
        );

        await connection.commit();

        return res.status(201).json({
            BookingID: bookingId,
            message: `Booking created. Property ${PropertyID} marked as Booked.`
        });

    } catch (error) {
        if (connection) await connection.rollback();

        if (error.sqlState === "45000") {
            return res.status(409).json({ error: error.message });
        }

        return handleDbError(res, error);
    } finally {
        if (connection) connection.release();
    }
};

// ============================================================================
// 3. GET BOOKINGS BY USER  (NO CHANGES)
// ============================================================================
const getBookingsByUser = async (req, res) => {
    const { userId } = req.params;

    try {
        const query = `
            SELECT b.*, 
                u_buyer.Name AS UserName,
                p.Address AS PropertyAddress,
                u_agent.Name AS AgentName,
                o.Description AS OfferDescription
            FROM Bookings b
            JOIN Users u_buyer ON b.UserID = u_buyer.UserID
            JOIN Properties p ON b.PropertyID = p.PropertyID
            JOIN Agents a ON b.AgentID = a.AgentID
            JOIN Users u_agent ON a.UserID = u_agent.UserID
            LEFT JOIN Offers o ON b.OfferID = o.OfferID
            WHERE b.UserID = ?
            ORDER BY b.BookingDate DESC
        `;
        const [rows] = await db.query(query, [userId]);
        res.status(200).json(rows);

    } catch (error) {
        return handleDbError(res, error);
    }
};

// ============================================================================
// 4. GET BOOKINGS BY AGENT (NO CHANGES)
// ============================================================================
const getBookingsByAgent = async (req, res) => {
    const { agentId } = req.params;

    try {
        const query = `
            SELECT b.*, 
                u_buyer.Name AS UserName,
                p.Address AS PropertyAddress,
                u_agent.Name AS AgentName,
                o.Description AS OfferDescription
            FROM Bookings b
            JOIN Users u_buyer ON b.UserID = u_buyer.UserID
            JOIN Properties p ON b.PropertyID = p.PropertyID
            JOIN Agents a ON p.AgentID = a.AgentID
            JOIN Users u_agent ON a.UserID = u_agent.UserID
            LEFT JOIN Offers o ON b.OfferID = o.OfferID
            WHERE a.AgentID = ? 
            ORDER BY b.BookingDate DESC
        `;
        const [rows] = await db.query(query, [agentId]);
        res.status(200).json(rows);

    } catch (error) {
        return handleDbError(res, error);
    }
};

// ============================================================================
// 5. GET SINGLE BOOKING BY ID (NO CHANGES)
// ============================================================================
const getBookingById = async (req, res) => {
    const { id } = req.params;

    try {
        const query = `
            SELECT b.*, 
                u_buyer.Name AS UserName,
                p.Address AS PropertyAddress,
                u_agent.Name AS AgentName,
                o.Description AS OfferDescription
            FROM Bookings b
            JOIN Users u_buyer ON b.UserID = u_buyer.UserID
            JOIN Properties p ON b.PropertyID = p.PropertyID
            JOIN Agents a ON b.AgentID = a.AgentID
            JOIN Users u_agent ON a.UserID = u_agent.UserID
            LEFT JOIN Offers o ON b.OfferID = o.OfferID
            WHERE b.BookingID = ?
        `;
        const [rows] = await db.query(query, [id]);

        if (rows.length === 0)
            return res.status(404).json({ error: 'Booking not found.' });

        res.status(200).json(rows[0]);

    } catch (error) {
        return handleDbError(res, error);
    }
};

// ============================================================================
// 6. UPDATE BOOKING (NO CHANGES)
// ============================================================================
const updateBooking = async (req, res) => {
    const { id } = req.params;
    const {
        UserID, PropertyID, AgentID, OfferID, BookingDate,
        Status, PaymentDetails, Duration, paymentDoneByAgent
    } = req.body;

    if (paymentDoneByAgent === true) {
        try {
            const query =
                `UPDATE Bookings SET Status='Completed', PaymentDetails='Paid' 
                 WHERE BookingID = ? AND AgentID = ?`;

            const [result] = await db.execute(query, [id, AgentID]);

            if (result.affectedRows === 0)
                return res.status(404).json({ error: 'Booking not found or agent not allowed.' });

            return res.status(200)
                .json({ message: `Booking ${id} marked Completed (Paid).` });

        } catch (error) {
            return handleDbError(res, error);
        }
    }

    try {
        const query = `
            UPDATE Bookings 
            SET UserID=?, PropertyID=?, AgentID=?, OfferID=?, BookingDate=?, 
                Status=?, PaymentDetails=?, Duration=?
            WHERE BookingID = ?
        `;
        const [result] = await db.execute(query, [
            UserID, PropertyID, AgentID, OfferID || null,
            BookingDate, Status, PaymentDetails, Duration, id
        ]);

        if (result.affectedRows === 0)
            return res.status(404).json({ error: 'Booking not found.' });

        res.status(200).json({ message: `Booking ${id} updated.` });

    } catch (error) {
        return handleDbError(res, error);
    }
};

// ============================================================================
// 7. DELETE BOOKING (NO CHANGES)
// ============================================================================
const deleteBooking = async (req, res) => {
    const { id } = req.params;

    try {
        const [result] = await db.execute(
            `DELETE FROM Bookings WHERE BookingID = ?`,
            [id]
        );

        if (result.affectedRows === 0)
            return res.status(404).json({ error: 'Booking not found.' });

        res.status(200).json({ message: `Booking ${id} deleted.` });

    } catch (error) {
        return handleDbError(res, error);
    }
};

// ============================================================================
// 8. GET ALL BOOKINGS (NO CHANGES)
// ============================================================================
const getBookings = async (req, res) => {
    try {
        const [rows] = await db.query(`SELECT * FROM BookingHistoryView`);
        res.status(200).json(rows);
    } catch (error) {
        return handleDbError(res, error);
    }
};

// ============================================================================
// EXPORT
// ============================================================================
module.exports = {
    cancelBooking,
    createBooking,
    getBookings,
    getBookingsByUser,
    getBookingsByAgent,
    getBookingById,
    updateBooking,
    deleteBooking,
    
};
