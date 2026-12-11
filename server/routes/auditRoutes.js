const express = require("express");
const router = express.Router();
const db = require("../database/db");

// GET /api/audit-logs
// Retrieve audit activity with optional filters and pagination.
router.get("/", (req, res) => {
  try {
    const {
      search = "",
      action = "",
      entity_type = "",
      from = "",
      to = "",
      page = "1",
      limit = "50",
    } = req.query;

    const pageNumber = Math.max(1, Number.parseInt(page, 10) || 1);
    const pageSize = Math.min(
      200,
      Math.max(1, Number.parseInt(limit, 10) || 50)
    );

    const conditions = [];
    const params = [];

    if (action) {
      conditions.push("action = ?");
      params.push(action);
    }

    if (entity_type) {
      conditions.push("entity_type = ?");
      params.push(entity_type);
    }

    if (from) {
      if (Number.isNaN(Date.parse(from))) {
        return res.status(400).json({ message: "Invalid start date." });
      }
      conditions.push("created_at >= ?");
      params.push(`${from}T00:00:00.000Z`);
    }

    if (to) {
      if (Number.isNaN(Date.parse(to))) {
        return res.status(400).json({ message: "Invalid end date." });
      }
      conditions.push("created_at <= ?");
      params.push(`${to}T23:59:59.999Z`);
    }

    if (from && to && new Date(from) > new Date(to)) {
      return res.status(400).json({
        message: "Start date cannot be after end date.",
      });
    }

    if (search.trim()) {
      conditions.push(`
        (
          action LIKE ?
          OR entity_type LIKE ?
          OR entity_id LIKE ?
          OR details LIKE ?
        )
      `);

      const term = `%${search.trim()}%`;
      params.push(term, term, term, term);
    }

    const whereClause = conditions.length
      ? `WHERE ${conditions.join(" AND ")}`
      : "";

    const count = db.prepare(`
      SELECT COUNT(*) AS total
      FROM audit_logs
      ${whereClause}
    `).get(...params).total;

    const logs = db.prepare(`
      SELECT
        id,
        action,
        entity_type,
        entity_id,
        details,
        created_at
      FROM audit_logs
      ${whereClause}
      ORDER BY created_at DESC, id DESC
      LIMIT ? OFFSET ?
    `).all(...params, pageSize, (pageNumber - 1) * pageSize);

    res.json({
      logs,
      pagination: {
        page: pageNumber,
        limit: pageSize,
        total: count,
        totalPages: Math.ceil(count / pageSize),
      },
    });
  } catch (error) {
    console.error("Audit log retrieval error:", error);
    res.status(500).json({
      message: "Failed to retrieve audit logs.",
      error: error.message,
    });
  }
});

// GET /api/audit-logs/summary
router.get("/summary", (req, res) => {
  try {
    const summary = db.prepare(`
      SELECT
        COUNT(*) AS total_events,
        COUNT(DISTINCT entity_type) AS entity_types,
        COUNT(DISTINCT action) AS action_types,
        MAX(created_at) AS latest_event
      FROM audit_logs
    `).get();

    const recent = db.prepare(`
      SELECT COUNT(*) AS recent_events
      FROM audit_logs
      WHERE created_at >= ?
    `).get(
      new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
    );

    res.json({
      ...summary,
      recent_events: recent.recent_events,
    });
  } catch (error) {
    console.error("Audit summary error:", error);
    res.status(500).json({
      message: "Failed to retrieve audit summary.",
      error: error.message,
    });
  }
});

module.exports = router;