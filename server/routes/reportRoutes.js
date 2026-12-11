const express = require("express");
const router = express.Router();
const db = require("../database/db");

// Build safe date conditions for report queries.
function getDateRange(query) {
  const { from, to } = query;

  if (from && Number.isNaN(Date.parse(from))) {
    throw new Error("Invalid start date.");
  }

  if (to && Number.isNaN(Date.parse(to))) {
    throw new Error("Invalid end date.");
  }

  if (from && to && new Date(from) > new Date(to)) {
    throw new Error("Start date cannot be after end date.");
  }

  const conditions = [];
  const params = [];

  if (from) {
    conditions.push("o.order_timestamp >= ?");
    params.push(`${from}T00:00:00.000Z`);
  }

  if (to) {
    conditions.push("o.order_timestamp <= ?");
    params.push(`${to}T23:59:59.999Z`);
  }

  return {
    sql: conditions.length ? `AND ${conditions.join(" AND ")}` : "",
    params,
  };
}

// GET /api/reports/summary
router.get("/summary", (req, res) => {
  try {
    const range = getDateRange(req.query);

    const summary = db.prepare(`
      SELECT
        COUNT(DISTINCT o.order_id) AS total_orders,
        COUNT(DISTINCT CASE WHEN cr.result = 'COMPLIANT' THEN o.order_id END) AS compliant,
        COUNT(DISTINCT CASE WHEN cr.result = 'NON_COMPLIANT' THEN o.order_id END) AS non_compliant,
        COUNT(DISTINCT CASE WHEN cr.result = 'NOT_APPLICABLE' THEN o.order_id END) AS not_applicable
      FROM orders o
      LEFT JOIN compliance_records cr ON cr.order_id = o.order_id
      WHERE 1 = 1 ${range.sql}
    `).get(...range.params);

    const total = summary.total_orders || 0;
    const assessed = summary.compliant + summary.non_compliant;

    res.json({
      ...summary,
      assessed_orders: assessed,
      compliance_rate: assessed
        ? Number(((summary.compliant / assessed) * 100).toFixed(2))
        : 0,
      non_compliance_rate: assessed
        ? Number(((summary.non_compliant / assessed) * 100).toFixed(2))
        : 0,
    });
  } catch (error) {
    res.status(400).json({
      message: error.message || "Failed to generate report summary.",
    });
  }
});

// GET /api/reports/dealers
router.get("/dealers", (req, res) => {
  try {
    const range = getDateRange(req.query);

    const dealers = db.prepare(`
      SELECT
        d.dealer_id,
        d.name AS dealer_name,
        d.status,
        COUNT(DISTINCT o.order_id) AS total_orders,
        COUNT(DISTINCT CASE
          WHEN cr.result = 'COMPLIANT' THEN o.order_id
        END) AS compliant_orders,
        COUNT(DISTINCT CASE
          WHEN cr.result = 'NON_COMPLIANT' THEN o.order_id
        END) AS violations
      FROM dealers d
      LEFT JOIN orders o
        ON o.dealer_id = d.dealer_id ${range.sql}
      LEFT JOIN compliance_records cr
        ON cr.order_id = o.order_id
      GROUP BY d.dealer_id, d.name, d.status
      ORDER BY violations DESC, total_orders DESC
    `).all(...range.params);

    res.json(dealers);
  } catch (error) {
    res.status(400).json({
      message: error.message || "Failed to generate dealer report.",
    });
  }
});

// GET /api/reports/clients
router.get("/clients", (req, res) => {
  try {
    const range = getDateRange(req.query);

    const clients = db.prepare(`
      SELECT
        c.client_id,
        c.name AS client_name,
        COUNT(DISTINCT o.order_id) AS total_orders,
        COUNT(DISTINCT CASE
          WHEN cr.result = 'COMPLIANT' THEN o.order_id
        END) AS compliant_orders,
        COUNT(DISTINCT CASE
          WHEN cr.result = 'NON_COMPLIANT' THEN o.order_id
        END) AS violations,
        COUNT(DISTINCT CASE
          WHEN o.origin = 'CLIENT' THEN o.order_id
        END) AS client_originated_orders,
        COUNT(DISTINCT CASE
          WHEN o.origin = 'DEALER' THEN o.order_id
        END) AS dealer_originated_orders
      FROM clients c
      LEFT JOIN orders o
        ON o.client_id = c.client_id ${range.sql}
      LEFT JOIN compliance_records cr
        ON cr.order_id = o.order_id
      GROUP BY c.client_id, c.name
      ORDER BY total_orders DESC
    `).all(...range.params);

    res.json(clients);
  } catch (error) {
    res.status(400).json({
      message: error.message || "Failed to generate client report.",
    });
  }
});

// GET /api/reports/violations
router.get("/violations", (req, res) => {
  try {
    const range = getDateRange(req.query);

    const violations = db.prepare(`
      SELECT
        o.order_id,
        o.client_id,
        c.name AS client_name,
        o.dealer_id,
        d.name AS dealer_name,
        o.origin,
        o.order_type,
        o.symbol,
        o.quantity,
        o.order_timestamp,
        cr.reason,
        cr.checked_at
      FROM compliance_records cr
      INNER JOIN orders o ON o.order_id = cr.order_id
      INNER JOIN clients c ON c.client_id = o.client_id
      LEFT JOIN dealers d ON d.dealer_id = o.dealer_id
      WHERE cr.result = 'NON_COMPLIANT' ${range.sql}
      ORDER BY o.order_timestamp DESC
      LIMIT 200
    `).all(...range.params);

    res.json(violations);
  } catch (error) {
    res.status(400).json({
      message: error.message || "Failed to generate violations report.",
    });
  }
});

module.exports = router;