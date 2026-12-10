
const fs = require("fs");
const path = require("path");
const db = require("./db");

try {
  // Read and execute the database schema
  const schemaPath = path.join(__dirname, "schema.sql");
  const schema = fs.readFileSync(schemaPath, "utf8");

  db.exec(schema);

  console.log("Database tables created successfully.");

  // Demo clients
  const insertClient = db.prepare(`
    INSERT OR IGNORE INTO clients
    (client_id, name, status)
    VALUES (?, ?, ?)
  `);

  const clients = [
    ["CL-1001", "Ahmed Khan", "ACTIVE"],
    ["CL-1002", "Usman Ali", "ACTIVE"],
    ["CL-1003", "Sara Ahmed", "ACTIVE"]
  ];

  for (const client of clients) {
    insertClient.run(...client);
  }

  // Demo dealers
  const insertDealer = db.prepare(`
    INSERT OR IGNORE INTO dealers
    (dealer_id, name, phone, status)
    VALUES (?, ?, ?, ?)
  `);

  const dealers = [
    ["DLR-001", "Muhammad Hassan", "+923001234567", "ACTIVE"],
    ["DLR-002", "Ali Raza", "+923009876543", "ACTIVE"]
  ];

  for (const dealer of dealers) {
    insertDealer.run(...dealer);
  }

  // Demo authorisations
  const insertAuthorisation = db.prepare(`
    INSERT INTO authorisations
    (client_id, dealer_id, status, valid_from, valid_to)
    SELECT ?, ?, ?, ?, ?
    WHERE NOT EXISTS (
      SELECT 1 FROM authorisations
      WHERE client_id = ? AND dealer_id = ?
    )
  `);

  insertAuthorisation.run(
    "CL-1001", "DLR-001", "ACTIVE",
    "2025-01-01T00:00:00.000Z", null,
    "CL-1001", "DLR-001"
  );

  insertAuthorisation.run(
    "CL-1002", "DLR-002", "ACTIVE",
    "2025-01-01T00:00:00.000Z", null,
    "CL-1002", "DLR-002"
  );

  console.log("Demo clients, dealers and authorisations inserted.");

  // Verify tables
  const tables = db.prepare(`
    SELECT name FROM sqlite_master
    WHERE type = 'table'
    ORDER BY name
  `).all();

  console.log("Available tables:", tables.map(t => t.name));

} catch (error) {
  console.error("Database initialization failed:", error);
  process.exitCode = 1;
} finally {
  db.close();
}
