# V Trade Compliance Intelligence

A prototype compliance-monitoring application demonstrating how
brokerage order activity can be reviewed against client--dealer
authorisation records.

> **Prototype notice:** This project currently uses a local SQLite
> database and demonstration data. It is not connected to Darson
> Securities' production systems, the Pakistan Stock Exchange (PSX), or
> a live order-management system. Its compliance outcomes reflect the
> prototype's implemented rules and are not certification of regulatory
> compliance.

## Features

-   **Overview dashboard:** monitored-order totals, compliance
    classifications, and active dealers.
-   **Order monitoring:** searchable and filterable order records with
    client, dealer, order, and compliance details.
-   **Dealer management:** dealer directory, status, order activity, and
    compliance history.
-   **Client authorisation management:** create, update, activate, and
    deactivate client--dealer authorisations, including validity dates.
-   **Compliance checks:** checks whether a dealer-originated order has
    an active authorisation valid at the order timestamp.
-   **Compliance reports:** summary statistics, dealer/client
    breakdowns, violations, date filters, and CSV exports.
-   **Audit logs:** records key events such as order processing and
    authorisation changes.
-   **System settings:** configurable prototype preferences.

## Prototype compliance logic

  -----------------------------------------------------------------------
  Scenario                            Dealer-authorisation result
  ----------------------------------- -----------------------------------
  Order originated directly by the    `NOT_APPLICABLE`
  client                              

  Dealer-originated order with        `COMPLIANT`
  matching active authorisation valid 
  at the order timestamp              

  Dealer-originated order without     `NON_COMPLIANT`
  valid authorisation                 
  -----------------------------------------------------------------------

`NOT_APPLICABLE` means the dealer-authorisation check was skipped
because the client placed the order directly. It does not mean the order
passed every possible compliance check.

The prototype checks authorisation records and validity dates. It does
not independently verify signed documents, client identity,
communication evidence, or other external evidence.

## Technology stack

-   **Frontend:** React, Vite, JavaScript, CSS, Lucide React, Recharts
-   **Backend:** Node.js, Express
-   **Database:** SQLite with `better-sqlite3`
-   **Realtime capability:** Socket.IO

## Project structure

``` text
VTrade-Compliance/
├── client/
│   └── src/
│       ├── components/
│       ├── pages/
│       └── services/
└── server/
    ├── database/
    │   ├── db.js
    │   ├── schema.sql
    │   └── init.js
    ├── routes/
    ├── services/
    └── server.js
```

## Getting started

### Prerequisites

-   Node.js and npm
-   Git
-   Postman (recommended for API testing)

### 1. Clone the repository

``` bash
git clone <YOUR_REPOSITORY_URL>
cd VTrade-Compliance
```

Replace the placeholder with your repository's Git URL.

### 2. Install backend dependencies

``` bash
cd server
npm install
```

### 3. Initialise the local database

From the `server` directory:

``` bash
node database/init.js
```

This initialises the prototype database and inserts demonstration
records. Run this only in a development/test environment, never against
a production database.

### 4. Start the backend

Still inside `server`:

``` bash
npm run dev
```

The backend is expected at `http://localhost:5000`.

### 5. Install frontend dependencies

Open a second terminal at the repository root:

``` bash
cd client
npm install
```

### 6. Start the frontend

``` bash
npm run dev
```

Open the local Vite URL shown in the terminal, typically
`http://localhost:5173`. Keep both development servers running.

## Main API endpoints

  Method    Endpoint                    Purpose
  --------- --------------------------- ------------------------------------------
  `GET`     `/api/health`               API health check
  `GET`     `/api/orders`               Retrieve orders
  `POST`    `/api/orders`               Submit an order for prototype processing
  `GET`     `/api/clients`              Retrieve clients
  `GET`     `/api/dealers`              Retrieve dealers
  `GET`     `/api/authorisations`       Retrieve authorisation records
  `POST`    `/api/authorisations`       Create an authorisation
  `PATCH`   `/api/authorisations/:id`   Update an authorisation
  `GET`     `/api/reports/summary`      Compliance summary
  `GET`     `/api/reports/dealers`      Dealer report
  `GET`     `/api/reports/clients`      Client report
  `GET`     `/api/reports/violations`   Violations report
  `GET`     `/api/audit-logs`           Retrieve audit events
  `GET`     `/api/settings`             Retrieve system settings
  `PATCH`   `/api/settings`             Update system settings
  `GET`     `/api/dashboard/stats`      Dashboard statistics

## Example: submit a demonstration order

``` http
POST http://localhost:5000/api/orders
Content-Type: application/json
```

``` json
{
  "order_id": "DEMO-ORDER-001",
  "client_id": "CL-1001",
  "dealer_id": null,
  "origin": "CLIENT",
  "order_type": "BUY",
  "symbol": "OGDC",
  "quantity": 100,
  "price": 250.50,
  "order_timestamp": "2026-12-11T10:00:00.000Z"
}
```

This is an illustrative request for a local demonstration database. Use
unique order IDs because `order_id` is unique.

## Limitations and future integration work

This is a functional prototype, not a production deployment. Before
real-world deployment or integration, the organisation's technical and
compliance teams must confirm:

-   The approved method for retrieving order data from the existing
    order-management system (such as an approved API, read-only database
    view/replica, message queue, or other interface).
-   Database schema, field definitions, order lifecycle, and
    execution/partial-fill handling.
-   Network connectivity, access controls, and any required VPN/ISP
    arrangements.
-   Authorisation evidence, identity verification, and the business
    rules for validity.
-   Whether checks should block orders before execution or flag them for
    review after submission.
-   Authentication, role-based access control, secure configuration,
    audit-log protection, monitoring, backups, and deployment controls.
-   Performance, reconciliation, idempotency, error handling, and
    operational support requirements.

## Security and publication checklist

Before making this repository public:

-   Ensure `.env` files, credentials, API keys, tokens, and database
    files are excluded from Git.
-   Check the current repository and its commit history for secrets or
    confidential information.
-   Use only synthetic demonstration data.
-   Obtain permission before publishing company-owned code, documents,
    branding, or internal information.

A `.gitignore` rule does not remove a file already committed. If a
secret has been committed, revoke or rotate it and clean the repository
history before publication.

## Project status

The prototype includes the main dashboard, order monitoring, dealer
management, client authorisation management, compliance reporting, audit
logs, and system settings. It has been exercised using local API and UI
test scenarios. Production integration, infrastructure alignment, and
organisation-specific compliance validation remain outstanding.

## Author

Developed as a software engineering prototype for demonstrating
brokerage order-compliance monitoring workflows.
