import express from "express";
import cors from "cors";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import pool from "./db.js";

dotenv.config({ path: "backend/.env" });

const app = express();
const PORT = Number(process.env.PORT || 3000);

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
