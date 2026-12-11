
const express = require("express");
const cors = require("cors");
const http = require("http");
const { Server } = require("socket.io");
require("dotenv").config();

const db = require("./database/db");

//ROUTE IMPORTS
const orderRoutes = require("./routes/orderRoutes");
const authorisationRoutes = require("./routes/authorisationRoutes");
const reportRoutes = require("./routes/reportRoutes");
const auditRoutes = require("./routes/auditRoutes");
const settingsRoutes = require("./routes/settingsRoutes");

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173",
    methods: ["GET", "POST"]
  }
});

app.set("io", io);

app.use(cors());
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "V Trade Compliance API is running"
  });
});

// ROUTE MOUNTING
app.use("/api/orders", orderRoutes);
app.use("/api/authorisations", authorisationRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/audit-logs", auditRoutes);
app.use("/api/settings", settingsRoutes);

app.get("/api/dashboard/stats", (req, res) => {
  try {
    const total = db.prepare(
      "SELECT COUNT(*) AS count FROM orders"
    ).get().count;

    const compliant = db.prepare(
      "SELECT COUNT(*) AS count FROM compliance_records WHERE result = 'COMPLIANT'"
    ).get().count;

    const nonCompliant = db.prepare(
      "SELECT COUNT(*) AS count FROM compliance_records WHERE result = 'NON_COMPLIANT'"
    ).get().count;

    const notApplicable = db.prepare(
      "SELECT COUNT(*) AS count FROM compliance_records WHERE result = 'NOT_APPLICABLE'"
    ).get().count;

    const activeDealers = db.prepare(
      "SELECT COUNT(*) AS count FROM dealers WHERE status = 'ACTIVE'"
    ).get().count;

    res.json({
      total,
      compliant,
      nonCompliant,
      notApplicable,
      activeDealers
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.get("/api/clients", (req, res) => {
  try {
    const clients = db.prepare(`
      SELECT client_id, name, status
      FROM clients
      ORDER BY name ASC
    `).all();

    res.json(clients);
  } catch (error) {
    console.error("Client fetch error:", error);
    res.status(500).json({
      message: "Failed to fetch clients",
      error: error.message
    });
  }
});

app.get("/api/dealers", (req, res) => {
  try {
    const dealers = db.prepare(`
      SELECT
        d.dealer_id,
        d.name,
        d.phone,
        d.status,
        COUNT(DISTINCT a.id) AS authorisation_count
      FROM dealers d
      LEFT JOIN authorisations a
        ON a.dealer_id = d.dealer_id
      GROUP BY
        d.dealer_id,
        d.name,
        d.phone,
        d.status
      ORDER BY d.name ASC
    `).all();

    res.json(dealers);
  } catch (error) {
    console.error("Dealer fetch error:", error);
    res.status(500).json({
      message: "Failed to fetch dealers",
      error: error.message
    });
  }
});
io.on("connection", (socket) => {
  console.log("Dashboard connected:", socket.id);
});

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`V Trade Compliance API running on port ${PORT}`);
});
