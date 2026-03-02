const express = require('express');
const router = express.Router();
const { getDb } = require('../db/database');
const { parsePagination, buildPage } = require('../middleware/pagination');
const { assertAccountOwnership } = require('../middleware/customerAuth');

function formatTransaction(row) {
  const txn = {
    transactionId: row.transaction_id,
    accountId: row.account_id,
    transactionType: row.transaction_type,
    amount: row.amount,
    currency: { currencyCode: row.currency_code || 'USD' },
    description: row.description,
    memo: row.memo,
    transactionStatus: row.status,
    transactionDate: row.transaction_date,
    postedDate: row.posted_date,
    category: row.category,
    subCategory: row.sub_category
  };

  if (row.payee_name) {
    txn.transactionPayee = { name: row.payee_name };
  }
  if (row.check_number) {
    txn.checkNumber = row.check_number;
  }
  if (row.reference_id) {
    txn.referenceId = row.reference_id;
  }
  if (row.running_balance !== null && row.running_balance !== undefined) {
    txn.runningBalance = row.running_balance;
  }
  if (row.foreign_amount) {
    txn.foreignAmount = row.foreign_amount;
    txn.foreignCurrency = row.foreign_currency;
  }

  txn.links = {
    self: { href: `/fdx/v6/accounts/${row.account_id}/transactions` }
  };

  return txn;
}

// GET /accounts/:accountId/transactions
router.get('/:accountId/transactions', (req, res) => {
  const db = getDb();
  const { accountId } = req.params;
  const { offset, limit } = parsePagination(req);
  const { startDate, endDate, startTime, endTime } = req.query;

  // Verify account ownership
  if (!assertAccountOwnership(req.customerId, accountId)) {
    return res.status(404).json({ code: '701', message: 'Account not found' });
  }

  // Verify account exists
  const acct = db.prepare('SELECT account_id FROM accounts WHERE account_id = ?').get(accountId);
  if (!acct) return res.status(404).json({ code: '701', message: 'Account not found' });

  let where = 'WHERE account_id = ?';
  const params = [accountId];

  // Support both date and time filters
  const filterStart = startDate || (startTime ? startTime.slice(0, 10) : null);
  const filterEnd = endDate || (endTime ? endTime.slice(0, 10) : null);

  if (filterStart) {
    where += ' AND transaction_date >= ?';
    params.push(filterStart);
  }
  if (filterEnd) {
    where += ' AND transaction_date <= ?';
    params.push(filterEnd);
  }

  const total = db.prepare(`SELECT COUNT(*) as total FROM transactions ${where}`).get(...params).total;
  const rows = db.prepare(`SELECT * FROM transactions ${where} ORDER BY transaction_date DESC, transaction_id LIMIT ? OFFSET ?`)
    .all(...params, limit, offset);

  const baseUrl = `/fdx/v6/accounts/${accountId}/transactions`;
  const { page, links } = buildPage(total, offset, limit, baseUrl);

  res.json({
    transactions: rows.map(formatTransaction),
    page,
    links
  });
});

// GET /accounts/:accountId/transaction-images/:imageId
router.get('/:accountId/transaction-images/:imageId', (req, res) => {
  // Sandbox: return a placeholder
  res.status(404).json({ code: '703', message: 'Transaction image not available in sandbox' });
});

module.exports = router;
