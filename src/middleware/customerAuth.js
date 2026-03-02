const { getDb } = require('../db/database');

/**
 * Customer authentication middleware.
 *
 * When FDX_AUTH=true, requires the X-Customer-Id header (set by Tyk Gateway
 * after validating the Keycloak JWT). Returns 401 if missing, 403 if the
 * customer doesn't exist.
 *
 * When FDX_AUTH is not set, the header is optional — if present it scopes
 * data; if absent the API works in legacy open mode.
 */
function customerAuth(req, res, next) {
  const enforce = process.env.FDX_AUTH === 'true';
  const customerId = req.headers['x-customer-id'];

  if (!customerId) {
    if (enforce) {
      return res.status(401).json({
        code: '401',
        message: 'Missing X-Customer-Id header'
      });
    }
    // Open mode — no scoping
    req.customerId = null;
    return next();
  }

  const db = getDb();
  const customer = db.prepare('SELECT customer_id FROM customers WHERE customer_id = ?').get(customerId);

  if (!customer) {
    return res.status(403).json({
      code: '403',
      message: 'Unknown customer'
    });
  }

  req.customerId = customerId;
  next();
}

/**
 * Returns the list of account IDs the authenticated customer can access.
 * Returns null when no customer is authenticated (open mode).
 */
function getCustomerAccountIds(customerId) {
  if (!customerId) return null;
  const db = getDb();
  return db.prepare('SELECT account_id FROM customer_accounts WHERE customer_id = ?')
    .all(customerId)
    .map(r => r.account_id);
}

/**
 * Returns true if the given account belongs to the authenticated customer.
 * Always returns true in open mode (customerId is null).
 */
function assertAccountOwnership(customerId, accountId) {
  if (!customerId) return true;
  const db = getDb();
  const row = db.prepare(
    'SELECT 1 FROM customer_accounts WHERE customer_id = ? AND account_id = ?'
  ).get(customerId, accountId);
  return !!row;
}

module.exports = { customerAuth, getCustomerAccountIds, assertAccountOwnership };
