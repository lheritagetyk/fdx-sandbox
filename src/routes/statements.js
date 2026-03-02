const express = require('express');
const router = express.Router();
const { getDb } = require('../db/database');
const { parsePagination, buildPage } = require('../middleware/pagination');
const { assertAccountOwnership } = require('../middleware/customerAuth');

function formatStatement(row) {
  return {
    statementId: row.statement_id,
    accountId: row.account_id,
    statementDate: row.statement_date,
    description: row.description,
    status: row.status,
    startDate: row.start_date,
    endDate: row.end_date,
    openingBalance: row.opening_balance,
    closingBalance: row.closing_balance,
    links: {
      self: { href: `/fdx/v6/accounts/${row.account_id}/statements/${row.statement_id}` }
    }
  };
}

// GET /accounts/:accountId/statements
router.get('/:accountId/statements', (req, res) => {
  const db = getDb();
  const { accountId } = req.params;
  const { offset, limit } = parsePagination(req);

  if (!assertAccountOwnership(req.customerId, accountId)) {
    return res.status(404).json({ code: '701', message: 'Account not found' });
  }

  const acct = db.prepare('SELECT account_id FROM accounts WHERE account_id = ?').get(accountId);
  if (!acct) return res.status(404).json({ code: '701', message: 'Account not found' });

  const total = db.prepare('SELECT COUNT(*) as total FROM statements WHERE account_id = ?').get(accountId).total;
  const rows = db.prepare('SELECT * FROM statements WHERE account_id = ? ORDER BY statement_date DESC LIMIT ? OFFSET ?')
    .all(accountId, limit, offset);

  const baseUrl = `/fdx/v6/accounts/${accountId}/statements`;
  const { page, links } = buildPage(total, offset, limit, baseUrl);

  res.json({
    statements: rows.map(formatStatement),
    page,
    links
  });
});

// GET /accounts/:accountId/statements/:statementId
router.get('/:accountId/statements/:statementId', (req, res) => {
  const db = getDb();

  if (!assertAccountOwnership(req.customerId, req.params.accountId)) {
    return res.status(404).json({ code: '701', message: 'Account not found' });
  }

  const row = db.prepare('SELECT * FROM statements WHERE statement_id = ? AND account_id = ?')
    .get(req.params.statementId, req.params.accountId);
  if (!row) return res.status(404).json({ code: '703', message: 'Statement not found' });

  res.json(formatStatement(row));
});

module.exports = router;
