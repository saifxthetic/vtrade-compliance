
const express = require("express");
const router = express.Router();
const db = require("../database/db");

// Record an action in the audit log
function writeAuditLog(action, entityType, entityId, details) {
  db.prepare(`
    INSERT INTO audit_logs (
      action,
      entity_type,
      entity_id,
      details,
      created_at
    )
    VALUES (?, ?, ?, ?, ?)
  `).run(
    action,
    entityType,
    String(entityId),
    JSON.stringify(details),
    new Date().toISOString()
  );
}

// GET: Retrieve all client-dealer authorisations
router.get("/", (req, res) => {
  try {
    const authorisations = db.prepare(`
      SELECT
        a.id,
        a.client_id,
        c.name AS client_name,
        a.dealer_id,
        d.name AS dealer_name,
        d.phone AS dealer_phone,
        a.status,
        a.valid_from,
        a.valid_to
      FROM authorisations a
      INNER JOIN clients c
        ON c.client_id = a.client_id
      INNER JOIN dealers d
        ON d.dealer_id = a.dealer_id
      ORDER BY a.id DESC
    `).all();

    res.json(authorisations);
  } catch (error) {
    console.error("Authorisations fetch error:", error);

    res.status(500).json({
      message: "Failed to fetch authorisations.",
      error: error.message
    });
  }
});

// POST: Create a new authorisation
router.post("/", (req, res) => {
  try {
    const {
      client_id,
      dealer_id,
      valid_from,
      valid_to
    } = req.body;

    if (!client_id || !dealer_id || !valid_from) {
      return res.status(400).json({
        message: "Client, dealer and valid-from date are required."
      });
    }

    const client = db.prepare(`
      SELECT client_id
      FROM clients
      WHERE client_id = ?
    `).get(client_id);

    if (!client) {
      return res.status(404).json({
        message: "Client not found."
      });
    }

    const dealer = db.prepare(`
      SELECT dealer_id
      FROM dealers
      WHERE dealer_id = ?
    `).get(dealer_id);

    if (!dealer) {
      return res.status(404).json({
        message: "Dealer not found."
      });
    }

    const fromDate = new Date(valid_from);

    if (Number.isNaN(fromDate.getTime())) {
      return res.status(400).json({
        message: "Invalid valid-from date."
      });
    }

    let toDate = null;

    if (valid_to) {
      const parsedToDate = new Date(valid_to);

      if (
        Number.isNaN(parsedToDate.getTime()) ||
        parsedToDate < fromDate
      ) {
        return res.status(400).json({
          message: "Valid-to date must be valid and on or after valid-from."
        });
      }

      toDate = parsedToDate.toISOString();
    }

    const result = db.prepare(`
      INSERT INTO authorisations (
        client_id,
        dealer_id,
        status,
        valid_from,
        valid_to
      )
      VALUES (?, ?, 'ACTIVE', ?, ?)
    `).run(
      client_id,
      dealer_id,
      fromDate.toISOString(),
      toDate
    );

    const created = db.prepare(`
      SELECT
        a.id,
        a.client_id,
        c.name AS client_name,
        a.dealer_id,
        d.name AS dealer_name,
        a.status,
        a.valid_from,
        a.valid_to
      FROM authorisations a
      JOIN clients c
        ON c.client_id = a.client_id
      JOIN dealers d
        ON d.dealer_id = a.dealer_id
      WHERE a.id = ?
    `).get(result.lastInsertRowid);

    writeAuditLog(
      "AUTHORISATION_CREATED",
      "AUTHORISATION",
      result.lastInsertRowid,
      {
        client_id,
        dealer_id,
        valid_from: fromDate.toISOString(),
        valid_to: toDate
      }
    );

    res.status(201).json({
      message: "Authorisation created successfully.",
      authorisation: created
    });

  } catch (error) {
    console.error("Authorisation creation error:", error);

    res.status(500).json({
      message: "Failed to create authorisation.",
      error: error.message
    });
  }
});

// PATCH: Update authorisation status or validity dates
router.patch("/:id", (req, res) => {
  try {
    const id = Number(req.params.id);

    const {
      status,
      valid_from,
      valid_to
    } = req.body;

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        message: "Invalid authorisation ID."
      });
    }

    const existing = db.prepare(`
      SELECT *
      FROM authorisations
      WHERE id = ?
    `).get(id);

    if (!existing) {
      return res.status(404).json({
        message: "Authorisation not found."
      });
    }

    const newStatus = status ?? existing.status;

    if (!["ACTIVE", "INACTIVE"].includes(newStatus)) {
      return res.status(400).json({
        message: "Status must be ACTIVE or INACTIVE."
      });
    }

    const fromDate = valid_from
      ? new Date(valid_from)
      : new Date(existing.valid_from);

    const toDate = valid_to === undefined
      ? (
          existing.valid_to
            ? new Date(existing.valid_to)
            : null
        )
      : (
          valid_to
            ? new Date(valid_to)
            : null
        );

    if (Number.isNaN(fromDate.getTime())) {
      return res.status(400).json({
        message: "Invalid valid-from date."
      });
    }

    if (
      toDate &&
      (
        Number.isNaN(toDate.getTime()) ||
        toDate < fromDate
      )
    ) {
      return res.status(400).json({
        message: "Valid-to date must be on or after valid-from."
      });
    }

    db.prepare(`
      UPDATE authorisations
      SET
        status = ?,
        valid_from = ?,
        valid_to = ?
      WHERE id = ?
    `).run(
      newStatus,
      fromDate.toISOString(),
      toDate ? toDate.toISOString() : null,
      id
    );

    const updated = db.prepare(`
      SELECT
        a.id,
        a.client_id,
        c.name AS client_name,
        a.dealer_id,
        d.name AS dealer_name,
        a.status,
        a.valid_from,
        a.valid_to
      FROM authorisations a
      JOIN clients c
        ON c.client_id = a.client_id
      JOIN dealers d
        ON d.dealer_id = a.dealer_id
      WHERE a.id = ?
    `).get(id);

    writeAuditLog(
      "AUTHORISATION_UPDATED",
      "AUTHORISATION",
      id,
      {
        previous_status: existing.status,
        new_status: newStatus,
        previous_valid_from: existing.valid_from,
        previous_valid_to: existing.valid_to,
        valid_from: fromDate.toISOString(),
        valid_to: toDate ? toDate.toISOString() : null
      }
    );

    res.json({
      message: "Authorisation updated successfully.",
      authorisation: updated
    });

  } catch (error) {
    console.error("Authorisation update error:", error);

    res.status(500).json({
      message: "Failed to update authorisation.",
      error: error.message
    });
  }
});

module.exports = router;
