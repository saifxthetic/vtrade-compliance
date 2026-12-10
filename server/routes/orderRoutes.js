
const express = require("express");
const router = express.Router();

const db = require("../database/db");
const { processOrder } = require("../services/complianceService");

// Get all orders
router.get("/", (req, res) => {
  try {
    const orders = db.prepare(`
      SELECT
        o.*,
        c.name AS client_name,
        d.name AS dealer_name,
        cr.result AS compliance_result,
        cr.reason AS compliance_reason
      FROM orders o
      LEFT JOIN clients c ON c.client_id = o.client_id
      LEFT JOIN dealers d ON d.dealer_id = o.dealer_id
      LEFT JOIN compliance_records cr ON cr.order_id = o.order_id
      ORDER BY o.order_timestamp DESC
    `).all();

    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Submit an order for compliance evaluation
router.post("/", (req, res) => {
  try {
    const {
      order_id,
      client_id,
      dealer_id,
      origin,
      order_type,
      symbol,
      quantity,
      price
    } = req.body;

    if (!order_id || !client_id || !origin || !order_type || !symbol) {
      return res.status(400).json({
        message: "Missing required order fields."
      });
    }

    if (!["CLIENT", "DEALER"].includes(origin)) {
      return res.status(400).json({ message: "Invalid order origin." });
    }

    if (!["BUY", "SELL"].includes(order_type)) {
      return res.status(400).json({ message: "Invalid order type." });
    }

    if (!Number.isInteger(Number(quantity)) || Number(quantity) <= 0) {
      return res.status(400).json({ message: "Quantity must be a positive integer." });
    }

    if (origin === "DEALER" && !dealer_id) {
      return res.status(400).json({
        message: "Dealer ID is required for dealer-placed orders."
      });
    }

    if (origin === "CLIENT" && dealer_id) {
      return res.status(400).json({
        message: "Client-placed orders must not include a dealer ID."
      });
    }

    if (price !== undefined && price !== null &&
        (!Number.isFinite(Number(price)) || Number(price) <= 0)) {
      return res.status(400).json({ message: "Price must be positive." });
    }

    const order = {
      order_id,
      client_id,
      dealer_id: origin === "DEALER" ? dealer_id : null,
      origin,
      order_type,
      symbol: symbol.toUpperCase(),
      quantity: Number(quantity),
      price: price == null ? null : Number(price),
      order_timestamp: new Date().toISOString()
    };

    const result = processOrder(order);

    req.app.get("io")?.emit("order:new", result);

    res.status(201).json({
      message: "Order processed successfully.",
      ...result
    });
  } catch (error) {
    if (error.code === "SQLITE_CONSTRAINT_PRIMARYKEY") {
      return res.status(409).json({ message: "Order ID already exists." });
    }

    res.status(500).json({ message: error.message });
  }
});

// Get a specific order
router.get("/:id", (req, res) => {
  try {
    const order = db.prepare(`
      SELECT
        o.*,
        c.name AS client_name,
        d.name AS dealer_name,
        cr.result AS compliance_result,
        cr.reason AS compliance_reason
      FROM orders o
      LEFT JOIN clients c ON c.client_id = o.client_id
      LEFT JOIN dealers d ON d.dealer_id = o.dealer_id
      LEFT JOIN compliance_records cr ON cr.order_id = o.order_id
      WHERE o.order_id = ?
    `).get(req.params.id);

    if (!order) {
      return res.status(404).json({ message: "Order not found." });
    }

    res.json(order);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
