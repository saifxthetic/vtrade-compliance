
CREATE TABLE IF NOT EXISTS clients (
    client_id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'ACTIVE'
);

CREATE TABLE IF NOT EXISTS dealers (
    dealer_id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    phone TEXT,
    status TEXT NOT NULL DEFAULT 'ACTIVE'
);

CREATE TABLE IF NOT EXISTS authorisations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    client_id TEXT NOT NULL,
    dealer_id TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'ACTIVE',
    valid_from TEXT NOT NULL,
    valid_to TEXT,
    FOREIGN KEY (client_id) REFERENCES clients(client_id),
    FOREIGN KEY (dealer_id) REFERENCES dealers(dealer_id)
);

CREATE TABLE IF NOT EXISTS orders (
    order_id TEXT PRIMARY KEY,
    client_id TEXT NOT NULL,
    dealer_id TEXT,
    origin TEXT NOT NULL CHECK (origin IN ('CLIENT', 'DEALER')),
    order_type TEXT NOT NULL CHECK (order_type IN ('BUY', 'SELL')),
    symbol TEXT NOT NULL,
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    price REAL,
    order_timestamp TEXT NOT NULL,
    FOREIGN KEY (client_id) REFERENCES clients(client_id),
    FOREIGN KEY (dealer_id) REFERENCES dealers(dealer_id),
    CHECK (
        (origin = 'CLIENT' AND dealer_id IS NULL)
        OR
        (origin = 'DEALER' AND dealer_id IS NOT NULL)
    )
);

CREATE TABLE IF NOT EXISTS compliance_records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id TEXT NOT NULL,
    result TEXT NOT NULL,
    reason TEXT,
    checked_at TEXT NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(order_id)
);

CREATE TABLE IF NOT EXISTS executions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id TEXT NOT NULL,
    execution_id TEXT NOT NULL UNIQUE,
    executed_quantity INTEGER NOT NULL,
    execution_price REAL,
    executed_at TEXT NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(order_id)
);

CREATE TABLE IF NOT EXISTS audit_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    action TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_id TEXT,
    details TEXT,
    created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_authorisations_client_dealer
ON authorisations(client_id, dealer_id, status);

CREATE INDEX IF NOT EXISTS idx_orders_timestamp
ON orders(order_timestamp);

CREATE INDEX IF NOT EXISTS idx_orders_client
ON orders(client_id);
