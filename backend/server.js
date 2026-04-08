import express from "express";
import cors from "cors";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import multer from "multer";
import fs from "fs";
import path from "path";
import csv from "csv-parser";
import pool from "./db.js";

dotenv.config({ path: "backend/.env" });

const app = express();
const PORT = Number(process.env.PORT || 3000);

// Setup multer for file uploads
const uploadDir = "backend/uploads";
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + "-" + file.originalname);
  },
});

const upload = multer({ storage });

app.use(cors({ origin: process.env.FRONTEND_ORIGIN || "http://localhost:8080" }));
app.use(express.json());

const initSchema = async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
      username VARCHAR(120) NOT NULL,
      email VARCHAR(255) NOT NULL UNIQUE,
      password_hash VARCHAR(255) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  const [columns] = await pool.query(
    `
      SELECT COLUMN_NAME
      FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'users'
        AND COLUMN_NAME = 'username'
      LIMIT 1
    `
  );

  if (columns.length === 0) {
    await pool.query("ALTER TABLE users ADD COLUMN username VARCHAR(120) NULL");
  }

  // Create farm_data table
  await pool.query(`
    CREATE TABLE IF NOT EXISTS farm_data (
      id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      timestamp DATETIME NOT NULL,
      air_temperature_C DECIMAL(10, 2),
      soil_temperature_C DECIMAL(10, 2),
      relative_humidity_pct DECIMAL(10, 2),
      soil_moisture_pct DECIMAL(10, 2),
      soil_pH DECIMAL(10, 2),
      soil_EC_dS_m DECIMAL(10, 4),
      nitrate_ppm DECIMAL(10, 2),
      phosphorus_ppm DECIMAL(10, 2),
      potassium_ppm DECIMAL(10, 2),
      leaf_wetness_pct DECIMAL(10, 2),
      solar_radiation_W_m2 DECIMAL(10, 2),
      wind_speed_m_s DECIMAL(10, 2),
      rainfall_mm DECIMAL(10, 2),
      irrigation_event INT DEFAULT 0,
      fertilizer_event INT DEFAULT 0,
      pesticide_level_ppm DECIMAL(10, 4),
      disease_risk_score DECIMAL(10, 4),
      disease_observed INT DEFAULT 0,
      growth_stage_emergence INT DEFAULT 0,
      growth_stage_grand_growth INT DEFAULT 0,
      growth_stage_maturity INT DEFAULT 0,
      growth_stage_tillering INT DEFAULT 0,
      recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id),
      INDEX idx_user_id (user_id),
      INDEX idx_recorded_at (recorded_at)
    )
  `);
};

app.get("/api/health", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ ok: true, message: "API and MySQL connected" });
  } catch (error) {
    res.status(500).json({ ok: false, message: "MySQL connection failed" });
  }
});

app.get("/api/users", async (req, res) => {
  try {
    const { email, username } = req.query;
    let sql = "SELECT id, username, email, created_at FROM users";
    const conditions = [];
    const params = [];

    if (typeof email === "string" && email.trim()) {
      conditions.push("email = ?");
      params.push(email.trim().toLowerCase());
    }

    if (typeof username === "string" && username.trim()) {
      conditions.push("username = ?");
      params.push(username.trim());
    }

    if (conditions.length > 0) {
      sql += ` WHERE ${conditions.join(" AND ")}`;
    }

    sql += " ORDER BY id DESC";

    const [rows] = await pool.query(sql, params);

    return res.json({ ok: true, users: rows });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ ok: false, message: "Failed to fetch users." });
  }
});

app.get("/api/users/:id", async (req, res) => {
  try {
    const userId = Number(req.params.id);

    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(400).json({ ok: false, message: "Invalid user id." });
    }

    const [rows] = await pool.query(
      "SELECT id, username, email, created_at FROM users WHERE id = ? LIMIT 1",
      [userId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ ok: false, message: "User not found." });
    }

    return res.json({ ok: true, user: rows[0] });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ ok: false, message: "Failed to fetch user." });
  }
});

app.post("/api/auth/signup", async (req, res) => {
  try {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({ ok: false, message: "Username, email and password are required." });
    }

    const normalizedUsername = String(username).trim();
    const normalizedEmail = String(email).trim().toLowerCase();

    if (normalizedUsername.length < 2) {
      return res.status(400).json({ ok: false, message: "Username must be at least 2 characters." });
    }

    const [existing] = await pool.query("SELECT id FROM users WHERE email = ? LIMIT 1", [normalizedEmail]);
    if (existing.length > 0) {
      return res.status(409).json({ ok: false, message: "Email already exists." });
    }

    const hashedPassword = await bcrypt.hash(String(password), 12);

    await pool.query("INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)", [
      normalizedUsername,
      normalizedEmail,
      hashedPassword,
    ]);

    return res.status(201).json({ ok: true, message: "Account created successfully." });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ ok: false, message: "Signup failed." });
  }
});

app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ ok: false, message: "Email and password are required." });
    }

    const normalizedEmail = String(email).trim().toLowerCase();

    const [rows] = await pool.query(
      "SELECT id, username, email, password_hash FROM users WHERE email = ? LIMIT 1",
      [normalizedEmail]
    );

    if (rows.length === 0) {
      return res.status(401).json({ ok: false, message: "Invalid email or password." });
    }

    const user = rows[0];
    const isMatch = await bcrypt.compare(String(password), user.password_hash);

    if (!isMatch) {
      return res.status(401).json({ ok: false, message: "Invalid email or password." });
    }

    return res.json({
      ok: true,
      message: "Login successful.",
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
      },
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ ok: false, message: "Login failed." });
  }
});

// ============ FARM DATA ENDPOINTS ============

// POST /api/farm-data - Save new farm data record
app.post("/api/farm-data", async (req, res) => {
  try {
    const {
      user_id,
      timestamp,
      air_temperature_C,
      soil_temperature_C,
      relative_humidity_pct,
      soil_moisture_pct,
      soil_pH,
      soil_EC_dS_m,
      nitrate_ppm,
      phosphorus_ppm,
      potassium_ppm,
      leaf_wetness_pct,
      solar_radiation_W_m2,
      wind_speed_m_s,
      rainfall_mm,
      irrigation_event,
      fertilizer_event,
      pesticide_level_ppm,
      disease_risk_score,
      disease_observed,
      growth_stage_emergence,
      growth_stage_grand_growth,
      growth_stage_maturity,
      growth_stage_tillering,
    } = req.body;

    if (!user_id) {
      return res.status(400).json({ ok: false, message: "user_id is required" });
    }

    if (!timestamp) {
      return res.status(400).json({ ok: false, message: "timestamp is required" });
    }

    console.log("Received farm data request for user_id:", user_id);

    // Check if user exists
    const [userExists] = await pool.query("SELECT id FROM users WHERE id = ? LIMIT 1", [user_id]);
    if (userExists.length === 0) {
      console.warn("User not found:", user_id);
      return res.status(400).json({ 
        ok: false, 
        message: "User not found. Please log in again." 
      });
    }

    const result = await pool.query(
      `INSERT INTO farm_data (
        user_id, timestamp,
        air_temperature_C, soil_temperature_C, relative_humidity_pct, soil_moisture_pct,
        soil_pH, soil_EC_dS_m, nitrate_ppm, phosphorus_ppm, potassium_ppm,
        leaf_wetness_pct, solar_radiation_W_m2, wind_speed_m_s, rainfall_mm,
        irrigation_event, fertilizer_event, pesticide_level_ppm, disease_risk_score, disease_observed,
        growth_stage_emergence, growth_stage_grand_growth, growth_stage_maturity, growth_stage_tillering
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        user_id,
        timestamp,
        air_temperature_C,
        soil_temperature_C,
        relative_humidity_pct,
        soil_moisture_pct,
        soil_pH,
        soil_EC_dS_m,
        nitrate_ppm,
        phosphorus_ppm,
        potassium_ppm,
        leaf_wetness_pct,
        solar_radiation_W_m2,
        wind_speed_m_s,
        rainfall_mm,
        irrigation_event || 0,
        fertilizer_event || 0,
        pesticide_level_ppm,
        disease_risk_score,
        disease_observed || 0,
        growth_stage_emergence || 0,
        growth_stage_grand_growth || 0,
        growth_stage_maturity || 0,
        growth_stage_tillering || 0,
      ]
    );

    console.log("Farm data saved. Insert ID:", result[0].insertId);
    return res.status(201).json({
      ok: true,
      message: "Record saved successfully",
      id: result[0].insertId,
    });
  } catch (error) {
    console.error("POST /api/farm-data error:", error);
    console.error("Error details:", {
      message: error?.message,
      code: error?.code,
      errno: error?.errno,
      sql: error?.sql
    });
    return res.status(500).json({ 
      ok: false, 
      message: "Failed to save farm data.",
      error: process.env.NODE_ENV === 'development' ? error?.message : undefined
    });
  }
});

// GET /api/farm-data - Get user's farm data records
app.get("/api/farm-data", async (req, res) => {
  try {
    const user_id = req.query.user_id;

    if (!user_id) {
      return res.status(400).json({ ok: false, message: "user_id is required" });
    }

    const [rows] = await pool.query(
      "SELECT * FROM farm_data WHERE user_id = ? ORDER BY recorded_at DESC LIMIT 100",
      [user_id]
    );

    return res.json({
      ok: true,
      message: "Records retrieved successfully",
      data: rows,
      count: rows.length,
    });
  } catch (error) {
    console.error("GET /api/farm-data error:", error);
    return res.status(500).json({ ok: false, message: "Failed to retrieve farm data" });
  }
});

// PUT /api/farm-data/:id - Update farm data record
app.put("/api/farm-data/:id", async (req, res) => {
  try {
    const recordId = Number(req.params.id);

    if (!Number.isInteger(recordId) || recordId <= 0) {
      return res.status(400).json({ ok: false, message: "Invalid record id" });
    }

    const {
      timestamp,
      air_temperature_C,
      soil_temperature_C,
      relative_humidity_pct,
      soil_moisture_pct,
      soil_pH,
      soil_EC_dS_m,
      nitrate_ppm,
      phosphorus_ppm,
      potassium_ppm,
      leaf_wetness_pct,
      solar_radiation_W_m2,
      wind_speed_m_s,
      rainfall_mm,
      irrigation_event,
      fertilizer_event,
      pesticide_level_ppm,
      disease_risk_score,
      disease_observed,
      growth_stage_emergence,
      growth_stage_grand_growth,
      growth_stage_maturity,
      growth_stage_tillering,
    } = req.body;

    await pool.query(
      `UPDATE farm_data SET
        timestamp = ?,
        air_temperature_C = ?, soil_temperature_C = ?, relative_humidity_pct = ?, soil_moisture_pct = ?,
        soil_pH = ?, soil_EC_dS_m = ?, nitrate_ppm = ?, phosphorus_ppm = ?, potassium_ppm = ?,
        leaf_wetness_pct = ?, solar_radiation_W_m2 = ?, wind_speed_m_s = ?, rainfall_mm = ?,
        irrigation_event = ?, fertilizer_event = ?, pesticide_level_ppm = ?, disease_risk_score = ?, disease_observed = ?,
        growth_stage_emergence = ?, growth_stage_grand_growth = ?, growth_stage_maturity = ?, growth_stage_tillering = ?
      WHERE id = ?`,
      [
        timestamp,
        air_temperature_C,
        soil_temperature_C,
        relative_humidity_pct,
        soil_moisture_pct,
        soil_pH,
        soil_EC_dS_m,
        nitrate_ppm,
        phosphorus_ppm,
        potassium_ppm,
        leaf_wetness_pct,
        solar_radiation_W_m2,
        wind_speed_m_s,
        rainfall_mm,
        irrigation_event || 0,
        fertilizer_event || 0,
        pesticide_level_ppm,
        disease_risk_score,
        disease_observed || 0,
        growth_stage_emergence || 0,
        growth_stage_grand_growth || 0,
        growth_stage_maturity || 0,
        growth_stage_tillering || 0,
        recordId,
      ]
    );

    return res.json({
      ok: true,
      message: "Record updated successfully",
    });
  } catch (error) {
    console.error("PUT /api/farm-data/:id error:", error);
    return res.status(500).json({ ok: false, message: "Failed to update farm data" });
  }
});

// POST /api/farm-data/check - Check if data exists  
app.post("/api/farm-data/check", async (req, res) => {
  try {
    const { user_id, timestamp } = req.body;

    if (!user_id) {
      return res.status(400).json({ ok: false, message: "user_id is required" });
    }

    if (!timestamp) {
      return res.status(400).json({ ok: false, message: "timestamp is required" });
    }

    const [existing] = await pool.query(
      `SELECT id FROM farm_data 
       WHERE user_id = ? AND timestamp = ?
       LIMIT 1`,
      [user_id, timestamp]
    );

    return res.json({
      ok: true,
      exists: existing.length > 0,
      id: existing.length > 0 ? existing[0].id : null,
    });
  } catch (error) {
    console.error("POST /api/farm-data/check error:", error);
    return res.status(500).json({ ok: false, message: "Failed to check farm data" });
  }
});

const start = async () => {
  try {
    await initSchema();
    app.listen(PORT, () => {
      console.log(`Auth API running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
};

start();
