const pool = require('./db');

async function initDb() {
  try {
    console.log("🔄 Initializing database...");

    /* =========================
       TABLES
    ========================== */

    await pool.query(`
      CREATE TABLE IF NOT EXISTS Users (
        UserID INT PRIMARY KEY AUTO_INCREMENT,
        Name VARCHAR(100) NOT NULL,
        Role ENUM('User', 'Agent', 'Admin') NOT NULL,
        ContactNumber VARCHAR(15) NOT NULL,
        Email VARCHAR(100) NOT NULL UNIQUE,
        Password VARCHAR(255) NOT NULL
      );
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS Agents (
        AgentID INT PRIMARY KEY AUTO_INCREMENT,
        UserID INT NOT NULL,
        LicenseNumber VARCHAR(50) NOT NULL UNIQUE,
        CommissionRate DECIMAL(5,2) NOT NULL,
        FOREIGN KEY (UserID) REFERENCES Users(UserID) ON DELETE CASCADE
      );
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS Properties (
        PropertyID INT PRIMARY KEY AUTO_INCREMENT,
        Address VARCHAR(255) NOT NULL,
        City VARCHAR(100) NOT NULL,
        Type VARCHAR(50) NOT NULL,
        Status VARCHAR(50) NOT NULL,
        Price DECIMAL(15,2) NOT NULL,
        Area VARCHAR(50) NOT NULL,
        RTC VARCHAR(100) NOT NULL UNIQUE,
        MainImageURL VARCHAR(500),
        AgentID INT NOT NULL,
        FOREIGN KEY (AgentID) REFERENCES Agents(AgentID) ON DELETE CASCADE
      );
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS Offers (
        OfferID INT PRIMARY KEY AUTO_INCREMENT,
        PropertyID INT NOT NULL,
        AgentID INT,
        DiscountAmount DECIMAL(15,2),
        DiscountPercentage DECIMAL(5,2),
        StartDate DATE NOT NULL,
        EndDate DATE NOT NULL,
        Terms TEXT,
        Description TEXT,
        FOREIGN KEY (PropertyID) REFERENCES Properties(PropertyID) ON DELETE CASCADE,
        FOREIGN KEY (AgentID) REFERENCES Agents(AgentID)
      );
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS Bookings (
        BookingID INT PRIMARY KEY AUTO_INCREMENT,
        UserID INT NOT NULL,
        PropertyID INT NOT NULL,
        AgentID INT NOT NULL,
        OfferID INT,
        BookingDate DATE NOT NULL,
        Status VARCHAR(50) NOT NULL,
        PaymentDetails TEXT NOT NULL,
        Duration INT NOT NULL,
        FOREIGN KEY (UserID) REFERENCES Users(UserID) ON DELETE CASCADE,
        FOREIGN KEY (PropertyID) REFERENCES Properties(PropertyID) ON DELETE CASCADE,
        FOREIGN KEY (AgentID) REFERENCES Agents(AgentID),
        FOREIGN KEY (OfferID) REFERENCES Offers(OfferID) ON DELETE CASCADE
      );
    `);

    /* =========================
       VIEW
    ========================== */

    await pool.query(`
      CREATE OR REPLACE VIEW BookingHistoryView AS
      SELECT 
        b.BookingID,
        b.BookingDate,
        b.Status,
        b.Duration,
        u.Name AS UserName,
        p.Address,
        p.City,
        p.Price,
        ua.Name AS AgentName,
        o.Description AS OfferDescription
      FROM Bookings b
      JOIN Users u ON b.UserID = u.UserID
      JOIN Properties p ON b.PropertyID = p.PropertyID
      JOIN Agents a ON b.AgentID = a.AgentID
      JOIN Users ua ON a.UserID = ua.UserID
      LEFT JOIN Offers o ON b.OfferID = o.OfferID;
    `);

    /* =========================
       FUNCTION
    ========================== */

    await pool.query(`
      CREATE FUNCTION IF NOT EXISTS fn_FinalPrice(
        price DECIMAL(10,2),
        discountAmount DECIMAL(10,2),
        discountPercent DECIMAL(10,2)
      )
      RETURNS DECIMAL(10,2)
      DETERMINISTIC
      RETURN
        CASE
          WHEN discountAmount IS NOT NULL AND discountAmount > 0
            THEN price - discountAmount
          WHEN discountPercent IS NOT NULL AND discountPercent > 0
            THEN price - (price * discountPercent / 100)
          ELSE price
        END;
    `);

    console.log("✅ Database initialized successfully!");
  } catch (err) {
    console.error("❌ DB Init failed:", err.message);
  }
}

initDb();
