// backend/controllers/propertyController.js

const db = require('../config/db');
const handleDbError = require('./userController').handleDbError;

// -------------------------------------------------------------
// CREATE PROPERTY (WITH RTC + OFFER SUPPORT)
// -------------------------------------------------------------
exports.createProperty = async (req, res) => {
    const { 
        Address, City, Type, Status, Price, Area, AgentID, MainImageURL, RTC,
        DiscountAmount = 0,
        DiscountPercentage = 0,
        OfferStartDate,
        OfferEndDate,
        Terms,
        Description
    } = req.body;

    let connection;
    try {
        connection = await db.getConnection();
        await connection.beginTransaction();

        // INSERT PROPERTY (WITH RTC)
        const propertyQuery = `
            INSERT INTO Properties 
            (Address, City, Type, Status, Price, Area, AgentID, MainImageURL, RTC)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;

        const [propResult] = await connection.execute(propertyQuery, [
            Address, City, Type, Status,
            parseFloat(Price),
            Area,
            parseInt(AgentID),
            MainImageURL || null,
            RTC
        ]);

        const newPropertyID = propResult.insertId;

        // CHECK IF OFFER SHOULD BE INSERTED
        let offerId = null;
        const hasValidOffer =
            OfferStartDate && OfferEndDate &&
            (parseFloat(DiscountAmount) > 0 || parseFloat(DiscountPercentage) > 0);

        if (hasValidOffer) {
            const offerQuery = `
                INSERT INTO Offers
                (PropertyID, AgentID, DiscountAmount, DiscountPercentage, StartDate, EndDate, Terms, Description)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            `;

            const [offerResult] = await connection.execute(offerQuery, [
                newPropertyID,
                AgentID,
                DiscountAmount > 0 ? DiscountAmount : null,
                DiscountPercentage > 0 ? DiscountPercentage : null,
                OfferStartDate,
                OfferEndDate,
                Terms || null,
                Description || null
            ]);

            offerId = offerResult.insertId;
        }

        await connection.commit();

        res.status(201).json({
            message: "Property created successfully",
            PropertyID: newPropertyID,
            OfferID: offerId
        });
    }
    catch (error) {
        
        if (connection) await connection.rollback();

        // Duplicate RTC from UNIQUE constraint
        if (error.code === "ER_DUP_ENTRY" || error.errno === 1062) {
            return res.status(400).json({
                error: "RTC already exists. Please enter a unique RTC."
            });
        }

        // TRIGGER error
        if (error.sqlState === "45000") {
            return res.status(400).json({
                error: error.message
            });
        }

        console.error("Create Property Error:", error);
        return res.status(500).json({ error: "Server error while creating property" });
    }
    finally {
        if (connection) connection.release();
    }
};

// -------------------------------------------------------------
// GET ALL PROPERTIES
// -------------------------------------------------------------
// -------------------------------------------------------------
// GET ALL PROPERTIES (WITH BOOKING STATUS)
// -------------------------------------------------------------
exports.getProperties = async (req, res) => {
    try {

        const query = `
            SELECT 
                p.*,
                u.Name AS AgentName,
                u.ContactNumber AS AgentContact,

                o.OfferID,
                o.DiscountAmount,
                o.DiscountPercentage,

                fn_FinalPrice(
                    p.Price,
                    o.DiscountAmount,
                    o.DiscountPercentage
                ) AS FinalPrice,

                -- ⭐ Mark as Booked if ANY booking exists
                CASE 
                    WHEN EXISTS (
                        SELECT 1 
                        FROM Bookings bk 
                        WHERE bk.PropertyID = p.PropertyID
                    ) 
                    THEN 'Ongoing'
                    ELSE 'Available'
                END AS BookingStatus

            FROM Properties p
            JOIN Agents a ON p.AgentID = a.AgentID
            JOIN Users u ON a.UserID = u.UserID

            LEFT JOIN Offers o 
                ON p.PropertyID = o.PropertyID
                AND o.EndDate >= CURDATE()
        `;

        const [rows] = await db.query(query);
        res.status(200).json(rows);
    }
    catch (error) {
        console.error("GetProperties Error:", error);
        handleDbError(res, error);
    }
};



// -------------------------------------------------------------
// GET PROPERTY BY ID
// -------------------------------------------------------------
exports.getPropertyById = async (req, res) => {
    const { id } = req.params;

    try {
        const query = `
            SELECT p.*, u.Name AS AgentName,u.ContactNumber AS AgentContact
            FROM Properties p
            JOIN Agents a ON p.AgentID = a.AgentID
            JOIN Users u ON a.UserID = u.UserID
            WHERE PropertyID = ?
        `;
        const [rows] = await db.query(query, [id]);

        if (!rows.length) {
            return res.status(404).json({ error: "Property not found" });
        }

        res.status(200).json(rows[0]);
    }
    catch (error) {
        handleDbError(res, error);
    }
};

// -------------------------------------------------------------
// UPDATE PROPERTY (WITH RTC)
// -------------------------------------------------------------
exports.updateProperty = async (req, res) => {
    const { id } = req.params;

    const { 
        Address, City, Type, Status, Price, Area, AgentID, MainImageURL, RTC 
    } = req.body;

    try {
        const query = `
            UPDATE Properties
            SET Address=?, City=?, Type=?, Status=?, Price=?, Area=?, AgentID=?, MainImageURL=?, RTC=?
            WHERE PropertyID = ?
        `;

        await db.execute(query, [
            Address, City, Type, Status,
            parseFloat(Price),
            Area,
            AgentID,
            MainImageURL,
            RTC,
            id
        ]);

        res.status(200).json({ message: "Property updated successfully" });
    }
    catch (error) {

        // Duplicate RTC
        if (error.code === "ER_DUP_ENTRY" || error.errno === 1062) {
            return res.status(400).json({
                error: "Update failed. This RTC number already belongs to another property."
            });
        }

        // TRIGGER error
        if (error.sqlState === "45000") {
            return res.status(400).json({
                error: error.message
            });
        }

        console.error("Update Property Error:", error);
        handleDbError(res, error);
    }
};

// -------------------------------------------------------------
// DELETE PROPERTY
// -------------------------------------------------------------
exports.deleteProperty = async (req, res) => {
    const { id } = req.params;

    try {
        const [result] = await db.execute(
            "DELETE FROM Properties WHERE PropertyID = ?",
            [id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: "Property not found" });
        }

        res.status(200).json({ message: "Property deleted successfully" });
    }
    catch (error) {
        if (error.errno === 1451) {
            return res.status(400).json({
                error: "Cannot delete property. It is linked to existing offers or bookings."
            });
        }

        handleDbError(res, error);
    }
};
exports.getPropertiesWithStatus = async (req, res) => {
  try {
    const query = `
      SELECT 
        p.*,
        b.BookingID,
        b.Status AS BookingStatus,
        pay.payment_status AS PaymentStatus
      FROM Properties p
      LEFT JOIN Bookings b ON p.PropertyID = b.PropertyID
      LEFT JOIN Payments pay ON b.BookingID = pay.booking_id
    `;

    const [rows] = await db.query(query);
    res.status(200).json(rows);

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to fetch enriched properties." });
  }
};
