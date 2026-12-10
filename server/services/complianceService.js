
const db = require("../database/db");

// Check whether an order complies with the demo authorisation rules
function evaluateOrder(order) {
  const client = db.prepare(`
    SELECT * FROM clients WHERE client_id = ?
  `).get(order.client_id);

  if (!client || client.status !== "ACTIVE") {
    return {
      result: "NON_COMPLIANT",
      reason: "Client does not exist or is inactive."
    };
  }

  // Client-originated orders do not require dealer authorisation
  if (order.origin === "CLIENT") {
    return {
      result: "NOT_APPLICABLE",
      reason: "Order placed directly by the client. Dealer authorisation check skipped."
    };
  }

  const dealer = db.prepare(`
    SELECT * FROM dealers WHERE dealer_id = ?
  `).get(order.dealer_id);

  if (!dealer || dealer.status !== "ACTIVE") {
    return {
      result: "NON_COMPLIANT",
      reason: "Dealer does not exist or is inactive."
    };
  }

  const authorisation = db.prepare(`
    SELECT * FROM authorisations
    WHERE client_id = ?
      AND dealer_id = ?
      AND status = 'ACTIVE'
      AND valid_from <= ?
      AND (valid_to IS NULL OR valid_to >= ?)
    LIMIT 1
  `).get(
    order.client_id,
    order.dealer_id,
    order.order_timestamp,
    order.order_timestamp
  );

  if (!authorisation) {
    return {
      result: "NON_COMPLIANT",
      reason: "Valid client authorisation not found."
    };
  }

  return {
    result: "COMPLIANT",
    reason: "Valid client authorisation verified."
  };
}

// Save order, compliance result and audit record
function processOrder(order) {
  const compliance = evaluateOrder(order);

  const transaction = db.transaction(() => {
    db.prepare(`
      INSERT INTO orders (
        order_id, client_id, dealer_id, origin,
        order_type, symbol, quantity, price, order_timestamp
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      order.order_id,
      order.client_id,
      order.dealer_id,
      order.origin,
      order.order_type,
      order.symbol,
      order.quantity,
      order.price,
      order.order_timestamp
    );

    db.prepare(`
      INSERT INTO compliance_records (
        order_id, result, reason, checked_at
      )
      VALUES (?, ?, ?, ?)
    `).run(
      order.order_id,
      compliance.result,
      compliance.reason,
      new Date().toISOString()
    );

    db.prepare(`
      INSERT INTO audit_logs (
        action, entity_type, entity_id, details, created_at
      )
      VALUES (?, ?, ?, ?, ?)
    `).run(
      "ORDER_COMPLIANCE_CHECK",
      "ORDER",
      order.order_id,
      JSON.stringify(compliance),
      new Date().toISOString()
    );
  });

  transaction();

  return {
    order,
    compliance
  };
}

module.exports = {
  evaluateOrder,
  processOrder
};
