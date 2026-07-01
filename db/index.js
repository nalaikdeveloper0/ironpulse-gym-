const fs = require("fs");
const path = require("path");
const bcrypt = require("bcryptjs");

const SCHEMA_PATH = path.join(__dirname, "schema.sql");

let driver = null;
let pgPool = null;
let localDb = null;

function now() {
  return new Date().toISOString();
}

function adaptSchemaForPostgres(sql) {
  return sql
    .replace(/INTEGER PRIMARY KEY AUTOINCREMENT/gi, "SERIAL PRIMARY KEY")
    .replace(/AUTOINCREMENT/gi, "");
}

async function initPostgres() {
  const { Pool } = require("pg");
  pgPool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.NODE_ENV === "production" ? { rejectUnauthorized: false } : false,
  });
  driver = "postgres";

  const schema = adaptSchemaForPostgres(fs.readFileSync(SCHEMA_PATH, "utf8"));
  const statements = schema.split(";").map((s) => s.trim()).filter(Boolean);

  for (const statement of statements) {
    await pgPool.query(statement);
  }
}

function initLocal() {
  localDb = require("./json-store");
  driver = "json";
}

async function initDb() {
  if (process.env.DATABASE_URL) {
    await initPostgres();
  } else {
    initLocal();
    console.log("Using local JSON database (data/store.json). Set DATABASE_URL for PostgreSQL in production.");
  }

  await seedClasses();
  await seedAdmin();
}

async function query(sql, params = []) {
  if (driver === "postgres") {
    let pgSql = sql;
    let index = 0;
    pgSql = pgSql.replace(/\?/g, () => {
      index += 1;
      return `$${index}`;
    });
    const result = await pgPool.query(pgSql, params);
    return result.rows;
  }
  return localDb.query(sql, params);
}

async function seedClasses() {
  const existing = await query("SELECT COUNT(*) AS count FROM classes");
  const count = Number(existing[0].count);
  if (count > 0) return;

  const classes = [
    ["HIIT Burn", "Sarah Chen", "Monday", "6:00 AM", 18],
    ["Power Yoga", "Marcus Lee", "Monday", "12:00 PM", 22],
    ["Spin Cycle", "Jade Rivera", "Tuesday", "5:30 PM", 20],
    ["Boxing Fundamentals", "Tom Briggs", "Wednesday", "7:00 AM", 14],
    ["CrossFit WOD", "Elena Ortiz", "Thursday", "6:30 PM", 16],
    ["Recovery Stretch", "Marcus Lee", "Friday", "8:00 AM", 25],
    ["Weekend Bootcamp", "Sarah Chen", "Saturday", "9:00 AM", 30],
  ];

  for (const [name, instructor, day, time, spots] of classes) {
    await query(
      "INSERT INTO classes (name, instructor, day, time, spots) VALUES (?, ?, ?, ?, ?)",
      [name, instructor, day, time, spots]
    );
  }
}

async function seedAdmin() {
  const email = process.env.ADMIN_EMAIL || "admin@ironpulsegym.com";
  const password = process.env.ADMIN_PASSWORD || "ChangeThisStrongPassword123!";
  const existing = await query("SELECT id FROM admins WHERE email = ?", [email]);
  const hash = await bcrypt.hash(password, 12);

  if (existing.length === 0) {
    await query(
      "INSERT INTO admins (email, password_hash, created_at) VALUES (?, ?, ?)",
      [email, hash, now()]
    );
    console.log(`Admin account ready: ${email}`);
  } else {
    await query("UPDATE admins SET password_hash = ? WHERE email = ?", [hash, email]);
  }
}

module.exports = { initDb, query, now, driver: () => driver };
