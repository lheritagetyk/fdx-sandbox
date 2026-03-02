# FDX Sandbox Bank API

A sandbox implementation of a fake bank exposing [FDX (Financial Data Exchange) v6.5](https://financialdataexchange.org/) APIs. Designed for development and testing of fintech integrations, API gateways (e.g., Tyk), and open banking workflows.

Supports two modes: **open mode** (all endpoints accessible, no auth) for local development, and **secured mode** with per-customer data isolation designed to work behind an API gateway (e.g., Tyk) with Keycloak for identity.

## Quick Start

```bash
# Install dependencies
npm install

# Seed the database with fake bank data
npm run seed

# Start the server (open mode — no auth)
npm start

# Start the server (secured mode — requires X-Customer-Id header)
FDX_AUTH=true npm start
```

The server starts on **http://localhost:2323** with the API base path at `/fdx/v6`.

### Docker

```bash
docker compose up --build
```

## Security & Customer Data Isolation

The sandbox includes a built-in customer authentication and data isolation layer designed to integrate with **Tyk Gateway** and **Keycloak**.

### Architecture

```
Client App          Tyk Gateway              Keycloak              FDX Sandbox
    │                   │                       │                      │
    │ 1. OIDC Login     │                       │                      │
    │──────────────────►│──────────────────────►│                      │
    │ 2. JWT            │                       │                      │
    │◄──────────────────│◄──────────────────────│                      │
    │                   │                       │                      │
    │ 3. API Request    │                       │                      │
    │  Bearer: <JWT>    │                       │                      │
    │──────────────────►│ 4. Validate JWT       │                      │
    │                   │──────────────────────►│                      │
    │                   │ 5. OK                 │                      │
    │                   │◄──────────────────────│                      │
    │                   │                       │                      │
    │                   │ 6. X-Customer-Id: cust-001                   │
    │                   │─────────────────────────────────────────────►│
    │                   │ 7. Only that customer's data                 │
    │◄──────────────────│◄─────────────────────────────────────────────│
```

### Two Operating Modes

| Mode | How to Start | Behavior |
|------|-------------|----------|
| **Open** (default) | `npm start` | No auth required. `X-Customer-Id` header is optional — if provided, scopes data; if absent, returns everything. |
| **Secured** | `FDX_AUTH=true npm start` | `X-Customer-Id` header is **required** on all data endpoints. Returns 401 without it, 403 for unknown customers. |

Meta/health endpoints (`/availability`, `/capability`, `/certification-metrics`) are always accessible without authentication in both modes.

### The `X-Customer-Id` Header

This header identifies the authenticated customer. In production, **Tyk Gateway** sets this header after validating the Keycloak JWT — it should never come directly from the client.

Tyk should be configured to:
1. Validate the JWT against Keycloak's JWKS endpoint
2. **Strip** any `X-Customer-Id` header from incoming client requests (prevent spoofing)
3. **Inject** `X-Customer-Id` from the JWT's `customer_id` claim (or `sub`)

### Data Isolation Rules

When a customer is authenticated, the following scoping rules are enforced:

| Resource | Scoping Rule |
|----------|-------------|
| **Accounts** | Only accounts linked via `customer_accounts` table (includes joint accounts) |
| **Transactions** | Only for accounts the customer owns |
| **Statements** | Only for accounts the customer owns |
| **Payment Networks** | Only for accounts the customer owns |
| **Customers** | Can only view own customer record; `/customers/current` returns self |
| **Payments** | Only payments where `from_account_id` belongs to the customer |
| **Recurring Payments** | Only where `from_account_id` belongs to the customer |
| **Transfers** | Only where `from_account_id` or `to_account_id` belongs to the customer |
| **Reward Programs** | Programs are visible; memberships filtered to the customer |
| **Payees** | Shared/global — all customers can view all payees |

Joint accounts (e.g., Jane and John share a checking account) are accessible by both linked customers.

### Write Operation Protection

For create/update operations, the sandbox verifies account ownership:
- **POST /payments** — `fromAccountId` must belong to the customer
- **POST /transfers** — both `fromAccountId` and `toAccountId` must belong to the customer
- **PATCH** operations — cannot change account references to accounts the customer doesn't own

### Error Responses

| Status | When |
|--------|------|
| `401` | `FDX_AUTH=true` and no `X-Customer-Id` header provided |
| `403` | Unknown customer ID, or accessing another customer's record |
| `404` | Accessing an account/resource that doesn't belong to the customer |

### Example: Testing with curl

```bash
# Start in secured mode
FDX_AUTH=true npm start

# As Jane Doe (cust-001) — see only her accounts
curl -s -H "X-Customer-Id: cust-001" http://localhost:2323/fdx/v6/accounts

# Jane's checking transactions
curl -s -H "X-Customer-Id: cust-001" http://localhost:2323/fdx/v6/accounts/acct-checking-001/transactions

# Jane's customer profile
curl -s -H "X-Customer-Id: cust-001" http://localhost:2323/fdx/v6/customers/current

# Jane tries David's brokerage → 404 Account not found
curl -s -H "X-Customer-Id: cust-001" http://localhost:2323/fdx/v6/accounts/acct-invest-001

# Jane tries John's customer record → 403 Access denied
curl -s -H "X-Customer-Id: cust-001" http://localhost:2323/fdx/v6/customers/cust-002

# No header at all → 401 Missing X-Customer-Id header
curl -s http://localhost:2323/fdx/v6/accounts

# Invalid customer → 403 Unknown customer
curl -s -H "X-Customer-Id: fake-999" http://localhost:2323/fdx/v6/accounts
```

### Keycloak Setup (Reference)

When setting up Keycloak for this sandbox:
1. Create a realm (e.g., `fdx-bank`)
2. Add each customer as a user, with a custom `customer_id` attribute mapped to a JWT claim
3. Configure an OIDC client for the consuming application
4. The JWT `customer_id` claim should map to the sandbox's customer IDs (`cust-001` through `cust-005`)

## API Base URL

```
http://localhost:2323/fdx/v6
```

Hit `http://localhost:2323/` for a full index of all available endpoints.

## Endpoints

### Meta / Health

| Method | Path | Description |
|--------|------|-------------|
| GET | `/fdx/v6/availability` | API health status |
| GET | `/fdx/v6/capability` | Supported operations list |
| GET | `/fdx/v6/certification-metrics` | Performance metrics |

### Accounts

| Method | Path | Description |
|--------|------|-------------|
| GET | `/fdx/v6/accounts` | List all accounts |
| GET | `/fdx/v6/accounts/:accountId` | Get account details |
| GET | `/fdx/v6/accounts/:accountId/contact` | Get account contact info |
| GET | `/fdx/v6/accounts/:accountId/transactions` | List account transactions |
| GET | `/fdx/v6/accounts/:accountId/statements` | List account statements |
| GET | `/fdx/v6/accounts/:accountId/statements/:statementId` | Get a specific statement |
| GET | `/fdx/v6/accounts/:accountId/payment-networks` | List payment networks (ACH/wire) |
| GET | `/fdx/v6/accounts/:accountId/payment-networks/:id` | Get payment network detail |

### Customers

| Method | Path | Description |
|--------|------|-------------|
| GET | `/fdx/v6/customers` | List all customers |
| GET | `/fdx/v6/customers/current` | Get current customer (sandbox default) |
| GET | `/fdx/v6/customers/:customerId` | Get customer with linked accounts |

### Payees

| Method | Path | Description |
|--------|------|-------------|
| GET | `/fdx/v6/payees` | List payees |
| POST | `/fdx/v6/payees` | Create a payee |
| GET | `/fdx/v6/payees/:payeeId` | Get payee details |
| PATCH | `/fdx/v6/payees/:payeeId` | Update a payee |
| DELETE | `/fdx/v6/payees/:payeeId` | Delete a payee |

### Payments

| Method | Path | Description |
|--------|------|-------------|
| GET | `/fdx/v6/payments` | List payments |
| POST | `/fdx/v6/payments` | Schedule a payment |
| GET | `/fdx/v6/payments/:paymentId` | Get payment details |
| PATCH | `/fdx/v6/payments/:paymentId` | Update a payment |
| DELETE | `/fdx/v6/payments/:paymentId` | Cancel a payment |

### Recurring Payments

| Method | Path | Description |
|--------|------|-------------|
| GET | `/fdx/v6/recurring-payments` | List recurring payments |
| POST | `/fdx/v6/recurring-payments` | Create recurring payment |
| GET | `/fdx/v6/recurring-payments/:id` | Get recurring payment |
| PATCH | `/fdx/v6/recurring-payments/:id` | Update recurring payment |
| DELETE | `/fdx/v6/recurring-payments/:id` | Cancel recurring payment |
| GET | `/fdx/v6/recurring-payments/:id/payments` | List associated payments |

### Transfers

| Method | Path | Description |
|--------|------|-------------|
| GET | `/fdx/v6/transfers` | List transfers |
| POST | `/fdx/v6/transfers` | Create a transfer |
| GET | `/fdx/v6/transfers/:transferId` | Get transfer details |
| PATCH | `/fdx/v6/transfers/:transferId` | Update a transfer |
| DELETE | `/fdx/v6/transfers/:transferId` | Cancel a transfer |

### Reward Programs

| Method | Path | Description |
|--------|------|-------------|
| GET | `/fdx/v6/reward-programs` | List reward programs |
| GET | `/fdx/v6/reward-programs/:id` | Get program details |
| GET | `/fdx/v6/reward-programs/:id/categories` | Get reward categories |

### Notifications

| Method | Path | Description |
|--------|------|-------------|
| POST | `/fdx/v6/notification-subscriptions` | Create subscription |
| GET | `/fdx/v6/notification-subscriptions/:id` | Get subscription |
| DELETE | `/fdx/v6/notification-subscriptions/:id` | Delete subscription |
| POST | `/fdx/v6/notifications` | Publish a notification |
| GET | `/fdx/v6/notifications` | List notifications |

## Query Parameters

Most list endpoints support:

| Parameter | Description |
|-----------|-------------|
| `offset` | Pagination offset (default: 0) |
| `limit` | Results per page (default: 25, max: 100) |
| `resultType` | `lightweight` or `full` (accounts only) |
| `accountIds` | Comma-separated filter (accounts only) |
| `startDate` / `endDate` | Date range filter (transactions) |

## Seed Data

The database is pre-populated with realistic fake bank data:

| Entity | Count | Details |
|--------|-------|---------|
| Customers | 5 | 4 consumers + 1 business (Johnson Hardware LLC) |
| Accounts | 11 | 4 checking, 2 savings, 1 CD, 2 loans, 1 credit card, 1 brokerage |
| Transactions | 41 | Direct deposits, POS debits, bills, ATM, checks, transfers, interest |
| Statements | 7 | Monthly statements across accounts |
| Payment Networks | 5 | ACH and wire routing for checking accounts |
| Payees | 4 | Electric co, Comcast, State Farm, BuildRight |
| Payments | 3 | Scheduled and processed |
| Recurring Payments | 2 | Monthly electric and internet |
| Transfers | 2 | Checking to savings |
| Holdings | 5 | AAPL, VOO, MSFT, AGG, and cash sweep |
| Reward Programs | 1 | Cashback rewards with GOLD tier membership |

### Customer-Account Mapping

| Customer | Accounts |
|----------|----------|
| Jane Doe (cust-001) | Checking, Savings, Joint on John's Checking |
| John Smith (cust-002) | Checking, Mortgage, Credit Card |
| Robert Johnson (cust-003) | Business Checking, SBA Loan |
| Maria Garcia (cust-004) | Checking, Savings |
| David Williams (cust-005) | Brokerage, CD |

## FDX Headers

All responses include the `x-fapi-interaction-id` header for request tracing. You can pass your own value in the request or one will be generated automatically.

## Example Requests

```bash
# List accounts
curl http://localhost:2323/fdx/v6/accounts

# Get Jane's checking transactions for a date range
curl "http://localhost:2323/fdx/v6/accounts/acct-checking-001/transactions?startDate=2025-10-01&endDate=2025-10-10"

# Get a customer with their linked accounts
curl http://localhost:2323/fdx/v6/customers/cust-002

# Get investment account with holdings
curl http://localhost:2323/fdx/v6/accounts/acct-invest-001

# Schedule a payment
curl -X POST http://localhost:2323/fdx/v6/payments \
  -H "Content-Type: application/json" \
  -d '{"fromAccountId":"acct-checking-001","toPayeeId":"payee-001","amount":99.50,"description":"Test payment","dueDate":"2025-12-01"}'

# Create a transfer
curl -X POST http://localhost:2323/fdx/v6/transfers \
  -H "Content-Type: application/json" \
  -d '{"fromAccountId":"acct-checking-001","toAccountId":"acct-savings-001","amount":200,"memo":"Savings","transferDate":"2025-11-01"}'

# Cancel a payment
curl -X DELETE http://localhost:2323/fdx/v6/payments/pay-001
```

## Project Structure

```
fdx-sandbox/
├── src/
│   ├── server.js              # Express app entry point
│   ├── db/
│   │   ├── database.js        # SQLite schema and connection
│   │   └── seed.js            # Fake bank data seeder
│   ├── middleware/
│   │   ├── customerAuth.js    # Customer auth & data isolation
│   │   ├── fdxHeaders.js      # x-fapi-interaction-id handling
│   │   └── pagination.js      # Pagination helpers
│   └── routes/
│       ├── accounts.js        # Account endpoints (customer-scoped)
│       ├── customers.js       # Customer endpoints (customer-scoped)
│       ├── transactions.js    # Transaction endpoints (customer-scoped)
│       ├── statements.js      # Statement endpoints (customer-scoped)
│       ├── moneyMovement.js   # Payees, payments, recurring, transfers (customer-scoped)
│       ├── notifications.js   # Notification subscriptions & events
│       ├── rewards.js         # Reward program endpoints (customer-scoped)
│       └── meta.js            # Availability, capability, metrics (public)
├── data/                      # SQLite database (auto-created)
├── Dockerfile
├── docker-compose.yml
└── package.json
```

## Tech Stack

- **Runtime:** Node.js + Express
- **Database:** SQLite via better-sqlite3 (file-based, zero config)
- **Auth:** Built-in customer data isolation via `X-Customer-Id` header, designed for Tyk Gateway + Keycloak

## Re-seeding

To reset the database to its original state:

```bash
npm run seed
```

This clears all data and re-inserts the default fake bank records.
