// backend/controllers/agentController.js
const db = require('../config/db');
const { handleDbError } = require('./userController');

// ------------------------------------------------------------
// UPDATE AGENT PROFILE
// ------------------------------------------------------------
exports.updateAgentProfile = async (req, res) => {
    const { userId } = req.params;
    const { LicenseNumber, CommissionRate } = req.body;

    const rate = parseFloat(CommissionRate);

    try {
        const [agentRows] = await db.query(
            'SELECT AgentID FROM Agents WHERE UserID = ?', 
            [userId]
        );

        if (agentRows.length === 0) {
            return res.status(404).json({ error: 'Agent profile not found for this user.' });
        }

        const agentId = agentRows[0].AgentID;

        const query = `UPDATE Agents SET LicenseNumber = ?, CommissionRate = ? WHERE AgentID = ?`;
        const [result] = await db.execute(query, [LicenseNumber, rate, agentId]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Agent profile not updated.' });
        }

        res.status(200).json({ message: 'Agent profile updated successfully.', AgentID: agentId });

    } catch (error) {
        console.error('--- DEBUG: Agent Profile Update Failed ---');
        console.error(error);
        handleDbError(res, error);
    }
};

// ------------------------------------------------------------
// CREATE AGENT
// ------------------------------------------------------------
exports.createAgent = async (req, res) => {
    const { UserID, LicenseNumber, CommissionRate } = req.body;

    try {
        const query = `
            INSERT INTO Agents (UserID, LicenseNumber, CommissionRate)
            VALUES (?, ?, ?)
        `;
        const [result] = await db.execute(query, [UserID, LicenseNumber, CommissionRate]);

        res.status(201).json({
            AgentID: result.insertId,
            message: 'Agent created successfully.'
        });

    } catch (error) {
        handleDbError(res, error);
    }
};

// ------------------------------------------------------------
// GET ALL AGENTS (NOW WITH CONTACT NUMBER)
// ------------------------------------------------------------
exports.getAgents = async (req, res) => {
    try {
        const query = `
            SELECT 
                a.AgentID, 
                a.LicenseNumber, 
                a.CommissionRate,
                u.UserID, 
                u.Name, 
                u.Email,
                u.ContactNumber
            FROM Agents a
            JOIN Users u ON a.UserID = u.UserID
        `;

        const [agents] = await db.query(query);
        res.status(200).json(agents);

    } catch (error) {
        handleDbError(res, error);
    }
};

// ------------------------------------------------------------
// GET AGENT BY ID
// ------------------------------------------------------------
exports.getAgentById = async (req, res) => {
    const { id } = req.params;

    try {
        const query = `
            SELECT 
                a.AgentID, 
                a.LicenseNumber, 
                a.CommissionRate,
                u.UserID, 
                u.Name, 
                u.Email,
                u.ContactNumber     
            FROM Agents a
            JOIN Users u ON a.UserID = u.UserID
            WHERE a.AgentID = ?
        `;

        const [agent] = await db.query(query, [id]);
        if (agent.length === 0) {
            return res.status(404).json({ error: 'Agent not found.' });
        }

        res.status(200).json(agent[0]);

    } catch (error) {
        handleDbError(res, error);
    }
};

// ------------------------------------------------------------
// UPDATE AGENT
// ------------------------------------------------------------
exports.updateAgent = async (req, res) => {
    const { id } = req.params;
    const { LicenseNumber, CommissionRate } = req.body;

    try {
        const query = `
            UPDATE Agents 
            SET LicenseNumber = ?, CommissionRate = ?
            WHERE AgentID = ?
        `;

        const [result] = await db.execute(query, [
            LicenseNumber,
            CommissionRate,
            id
        ]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Agent not found or no changes made.' });
        }

        res.status(200).json({ message: `Agent ID ${id} updated successfully.` });

    } catch (error) {
        handleDbError(res, error);
    }
};

// ------------------------------------------------------------
// DELETE AGENT
// ------------------------------------------------------------
exports.deleteAgent = async (req, res) => {
    const { id } = req.params;

    try {
        const [result] = await db.execute(
            'DELETE FROM Agents WHERE AgentID = ?', 
            [id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Agent not found.' });
        }

        res.status(200).json({ message: `Agent ID ${id} deleted successfully.` });

    } catch (error) {

        if (error.errno === 1451) {
            return res.status(400).json({
                error: 'Cannot delete agent. They are linked to existing Properties or Bookings.'
            });
        }

        handleDbError(res, error);
    }
};

// ------------------------------------------------------------
// GET AGENT BY USER ID
// ------------------------------------------------------------
exports.getAgentByUserId = async (req, res) => {
    const { userId } = req.params;

    try {
        const query = `
            SELECT 
                a.*, 
                u.Name, 
                u.Email,
                u.ContactNumber
            FROM Agents a
            JOIN Users u ON a.UserID = u.UserID
            WHERE a.UserID = ?
        `;

        const [agent] = await db.query(query, [userId]);

        if (agent.length === 0) {
            return res.status(404).json({ error: 'Agent profile not found.' });
        }

        res.status(200).json(agent[0]);

    } catch (error) {
        handleDbError(res, error);
    }
};

// ------------------------------------------------------------
// AGENT PERFORMANCE
// ------------------------------------------------------------
exports.getAgentPerformance = async (req, res) => {
    try {
        const query = `
            SELECT 
                a.AgentID,
                u.Name AS AgentName,
                u.ContactNumber,
                a.CommissionRate,
                COUNT(b.BookingID) AS TotalBookings,
                COALESCE(SUM(p.Price), 0) AS TotalSalesValue
            FROM Agents a
            JOIN Users u ON a.UserID = u.UserID
            LEFT JOIN Bookings b ON a.AgentID = b.AgentID
            LEFT JOIN Properties p ON b.PropertyID = p.PropertyID
            GROUP BY a.AgentID, u.Name, u.ContactNumber, a.CommissionRate
            ORDER BY TotalBookings DESC
        `;

        const [performance] = await db.query(query);
        res.status(200).json(performance);

    } catch (error) {
        handleDbError(res, error);
    }
};


// ------------------------------------------------------------
// ⭐ NEW — GET TOP AGENTS USING SUBQUERY
// ------------------------------------------------------------
exports.getTopAgents = async (req, res) => {
    try {
        const query = `
            SELECT 
                a.AgentID, 
                u.Name,
                COUNT(b.BookingID) AS TotalBookings,
                COALESCE(SUM(p.Price), 0) AS TotalSalesValue
            FROM Agents a
            JOIN Users u ON a.UserID = u.UserID
            JOIN Bookings b ON b.AgentID = a.AgentID
            LEFT JOIN Properties p ON b.PropertyID = p.PropertyID
            GROUP BY a.AgentID, u.Name
            HAVING TotalBookings = (
                SELECT MAX(cnt)
                FROM (
                    SELECT COUNT(*) AS cnt
                    FROM Bookings
                    GROUP BY AgentID
                ) AS x
            )
        `;

        const [rows] = await db.query(query);
        res.status(200).json(rows);

    } catch (error) {
        console.error("Top Agent Subquery Error:", error);
        handleDbError(res, error);
    }
};

