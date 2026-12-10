
const Database = require("better-sqlite3");
const path = require("path");

const dbPath = path.join(__dirname, "vtrade.db");

const db = new Database(dbPath);

db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");
db.pragma("busy_timeout = 5000");

module.exports = db;
