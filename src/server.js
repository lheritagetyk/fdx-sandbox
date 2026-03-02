const express = require('express');
const { initializeSchema } = require('./db/database');
const fdxHeaders = require('./middleware/fdxHeaders');
const { customerAuth } = require('./middleware/customerAuth');

const accountRoutes = require('./routes/accounts');
const customerRoutes = require('./routes/customers');
const transactionRoutes = require('./routes/transactions');
const statementRoutes = require('./routes/statements');
const moneyMovementRoutes = require('./routes/moneyMovement');
const notificationRoutes = require('./routes/notifications');
const rewardRoutes = require('./routes/rewards');
const metaRoutes = require('./routes/meta');

const app = express();
const PORT = process.env.PORT || 2323;
const BASE_PATH = '/fdx/v6';

// Middleware
app.use(express.json());
app.use(fdxHeaders);

// Initialize database
initializeSchema();

// ── FDX API Routes ──

// Meta / Health (no auth required)
app.use(BASE_PATH, metaRoutes);

// Customer auth middleware — applies to all data endpoints below.
// When FDX_AUTH=true, requires X-Customer-Id header (set by Tyk after
// Keycloak JWT validation). Otherwise the header is optional.
app.use(BASE_PATH, customerAuth);

// Core Data APIs
app.use(`${BASE_PATH}/accounts`, accountRoutes);
app.use(`${BASE_PATH}/customers`, customerRoutes);
app.use(`${BASE_PATH}/accounts`, transactionRoutes);   // /accounts/:id/transactions
app.use(`${BASE_PATH}/accounts`, statementRoutes);     // /accounts/:id/statements

// Money Movement APIs
app.use(BASE_PATH, moneyMovementRoutes);

// Notification APIs
app.use(BASE_PATH, notificationRoutes);

// Reward Program APIs
app.use(`${BASE_PATH}/reward-programs`, rewardRoutes);

// Root info endpoint
app.get('/', (req, res) => {
  res.json({
    name: 'FDX Sandbox Bank',
    description: 'FDX v6.5 API Sandbox Implementation',
    version: '6.5.0',
    basePath: BASE_PATH,
    endpoints: {
      availability: `${BASE_PATH}/availability`,
      capability: `${BASE_PATH}/capability`,
      accounts: `${BASE_PATH}/accounts`,
      customers: `${BASE_PATH}/customers`,
      payees: `${BASE_PATH}/payees`,
      payments: `${BASE_PATH}/payments`,
      recurringPayments: `${BASE_PATH}/recurring-payments`,
      transfers: `${BASE_PATH}/transfers`,
      rewardPrograms: `${BASE_PATH}/reward-programs`,
      notificationSubscriptions: `${BASE_PATH}/notification-subscriptions`,
      notifications: `${BASE_PATH}/notifications`,
      certificationMetrics: `${BASE_PATH}/certification-metrics`
    }
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    code: '404',
    message: `Endpoint not found: ${req.method} ${req.path}`
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({
    code: '500',
    message: 'Internal server error',
    debugMessage: err.message
  });
});

app.listen(PORT, () => {
  console.log(`
  ╔═══════════════════════════════════════════════╗
  ║         FDX Sandbox Bank API v6.5             ║
  ║                                               ║
  ║  Server running on http://localhost:${PORT}       ║
  ║  API Base Path: ${BASE_PATH}                    ║
  ║                                               ║
  ║  Endpoints:                                   ║
  ║    GET  /fdx/v6/availability                  ║
  ║    GET  /fdx/v6/capability                    ║
  ║    GET  /fdx/v6/accounts                      ║
  ║    GET  /fdx/v6/accounts/:id                  ║
  ║    GET  /fdx/v6/accounts/:id/contact          ║
  ║    GET  /fdx/v6/accounts/:id/transactions     ║
  ║    GET  /fdx/v6/accounts/:id/statements       ║
  ║    GET  /fdx/v6/accounts/:id/payment-networks ║
  ║    GET  /fdx/v6/customers                     ║
  ║    GET  /fdx/v6/customers/current             ║
  ║    GET  /fdx/v6/customers/:id                 ║
  ║    CRUD /fdx/v6/payees                        ║
  ║    CRUD /fdx/v6/payments                      ║
  ║    CRUD /fdx/v6/recurring-payments            ║
  ║    CRUD /fdx/v6/transfers                     ║
  ║    GET  /fdx/v6/reward-programs               ║
  ║    POST /fdx/v6/notification-subscriptions    ║
  ║    POST /fdx/v6/notifications                 ║
  ╚═══════════════════════════════════════════════╝
  `);
});

module.exports = app;
