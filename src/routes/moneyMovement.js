const express = require('express');
const router = express.Router();
const { getDb } = require('../db/database');
const { v4: uuidv4 } = require('uuid');
const { parsePagination, buildPage } = require('../middleware/pagination');
const { getCustomerAccountIds, assertAccountOwnership } = require('../middleware/customerAuth');

// ════════════════════════════════════════
//  PAYEES
// ════════════════════════════════════════

function formatPayee(row) {
  return {
    payeeId: row.payee_id,
    status: row.status,
    merchant: {
      displayName: row.display_name,
      name: row.name,
      address: row.address_line1 ? {
        line1: row.address_line1,
        city: row.address_city,
        state: row.address_state,
        postalCode: row.address_postal_code,
        country: row.address_country || 'US'
      } : undefined,
      phone: row.phone
    },
    links: { self: { href: `/fdx/v6/payees/${row.payee_id}` } }
  };
}

// Payees are global entities (not account-scoped), so no customer filtering needed
router.get('/payees', (req, res) => {
  const db = getDb();
  const { offset, limit } = parsePagination(req);
  const total = db.prepare('SELECT COUNT(*) as total FROM payees WHERE status != ?').get('DELETED').total;
  const rows = db.prepare('SELECT * FROM payees WHERE status != ? ORDER BY payee_id LIMIT ? OFFSET ?')
    .all('DELETED', limit, offset);
  const { page, links } = buildPage(total, offset, limit, '/fdx/v6/payees');
  res.json({ payees: rows.map(formatPayee), page, links });
});

router.post('/payees', (req, res) => {
  const db = getDb();
  const b = req.body;
  const id = `payee-${uuidv4().slice(0, 8)}`;
  const m = b.merchant || {};
  const a = m.address || {};
  db.prepare(`INSERT INTO payees (payee_id, status, display_name, name, address_line1, address_city, address_state, address_postal_code, address_country, phone)
    VALUES (?, 'ACTIVE', ?, ?, ?, ?, ?, ?, ?, ?)`).run(
    id, m.displayName, m.name, a.line1, a.city, a.state, a.postalCode, a.country || 'US', m.phone
  );
  const row = db.prepare('SELECT * FROM payees WHERE payee_id = ?').get(id);
  res.status(201).json(formatPayee(row));
});

router.get('/payees/:payeeId', (req, res) => {
  const db = getDb();
  const row = db.prepare('SELECT * FROM payees WHERE payee_id = ?').get(req.params.payeeId);
  if (!row) return res.status(404).json({ code: '704', message: 'Payee not found' });
  res.json(formatPayee(row));
});

router.patch('/payees/:payeeId', (req, res) => {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM payees WHERE payee_id = ?').get(req.params.payeeId);
  if (!existing) return res.status(404).json({ code: '704', message: 'Payee not found' });
  const m = req.body.merchant || {};
  const a = m.address || {};
  db.prepare(`UPDATE payees SET display_name = COALESCE(?, display_name), name = COALESCE(?, name),
    address_line1 = COALESCE(?, address_line1), address_city = COALESCE(?, address_city),
    address_state = COALESCE(?, address_state), address_postal_code = COALESCE(?, address_postal_code),
    phone = COALESCE(?, phone), updated_at = datetime('now') WHERE payee_id = ?`).run(
    m.displayName, m.name, a.line1, a.city, a.state, a.postalCode, m.phone, req.params.payeeId
  );
  const row = db.prepare('SELECT * FROM payees WHERE payee_id = ?').get(req.params.payeeId);
  res.json(formatPayee(row));
});

router.delete('/payees/:payeeId', (req, res) => {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM payees WHERE payee_id = ?').get(req.params.payeeId);
  if (!existing) return res.status(404).json({ code: '704', message: 'Payee not found' });
  db.prepare("UPDATE payees SET status = 'DELETED', updated_at = datetime('now') WHERE payee_id = ?").run(req.params.payeeId);
  const row = db.prepare('SELECT * FROM payees WHERE payee_id = ?').get(req.params.payeeId);
  res.json(formatPayee(row));
});

// ════════════════════════════════════════
//  PAYMENTS — scoped by from_account_id
// ════════════════════════════════════════

function formatPayment(row) {
  return {
    paymentId: row.payment_id,
    fromAccountId: row.from_account_id,
    toPayeeId: row.to_payee_id,
    amount: row.amount,
    currency: { currencyCode: row.currency_code || 'USD' },
    description: row.description,
    status: row.status,
    dueDate: row.due_date,
    scheduledTimestamp: row.scheduled_timestamp,
    processedTimestamp: row.processed_timestamp,
    cancelledTimestamp: row.cancelled_timestamp,
    failedTimestamp: row.failed_timestamp,
    links: { self: { href: `/fdx/v6/payments/${row.payment_id}` } }
  };
}

router.get('/payments', (req, res) => {
  const db = getDb();
  const { offset, limit } = parsePagination(req);
  const allowedIds = getCustomerAccountIds(req.customerId);

  let where = '1=1';
  const params = [];

  if (allowedIds) {
    where += ` AND from_account_id IN (${allowedIds.map(() => '?').join(',')})`;
    params.push(...allowedIds);
  }

  const total = db.prepare(`SELECT COUNT(*) as total FROM payments WHERE ${where}`).get(...params).total;
  const rows = db.prepare(`SELECT * FROM payments WHERE ${where} ORDER BY due_date DESC LIMIT ? OFFSET ?`)
    .all(...params, limit, offset);
  const { page, links } = buildPage(total, offset, limit, '/fdx/v6/payments');
  res.json({ payments: rows.map(formatPayment), page, links });
});

router.post('/payments', (req, res) => {
  const db = getDb();
  const b = req.body;

  // Verify the source account belongs to this customer
  if (!assertAccountOwnership(req.customerId, b.fromAccountId)) {
    return res.status(403).json({ code: '403', message: 'Source account not owned by customer' });
  }

  const id = `pay-${uuidv4().slice(0, 8)}`;
  db.prepare(`INSERT INTO payments (payment_id, from_account_id, to_payee_id, amount, currency_code, description, status, due_date, scheduled_timestamp)
    VALUES (?, ?, ?, ?, ?, ?, 'SCHEDULED', ?, datetime('now'))`).run(
    id, b.fromAccountId, b.toPayeeId, b.amount, b.currencyCode || 'USD', b.description, b.dueDate
  );
  const row = db.prepare('SELECT * FROM payments WHERE payment_id = ?').get(id);
  res.status(201).json(formatPayment(row));
});

router.get('/payments/:paymentId', (req, res) => {
  const db = getDb();
  const row = db.prepare('SELECT * FROM payments WHERE payment_id = ?').get(req.params.paymentId);
  if (!row) return res.status(404).json({ code: '705', message: 'Payment not found' });

  if (!assertAccountOwnership(req.customerId, row.from_account_id)) {
    return res.status(404).json({ code: '705', message: 'Payment not found' });
  }

  res.json(formatPayment(row));
});

router.patch('/payments/:paymentId', (req, res) => {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM payments WHERE payment_id = ?').get(req.params.paymentId);
  if (!existing) return res.status(404).json({ code: '705', message: 'Payment not found' });

  if (!assertAccountOwnership(req.customerId, existing.from_account_id)) {
    return res.status(404).json({ code: '705', message: 'Payment not found' });
  }

  const b = req.body;

  // If changing the source account, verify ownership of the new account
  if (b.fromAccountId && !assertAccountOwnership(req.customerId, b.fromAccountId)) {
    return res.status(403).json({ code: '403', message: 'Source account not owned by customer' });
  }

  db.prepare(`UPDATE payments SET from_account_id = COALESCE(?, from_account_id), to_payee_id = COALESCE(?, to_payee_id),
    amount = COALESCE(?, amount), description = COALESCE(?, description), due_date = COALESCE(?, due_date),
    updated_at = datetime('now') WHERE payment_id = ?`).run(
    b.fromAccountId, b.toPayeeId, b.amount, b.description, b.dueDate, req.params.paymentId
  );
  const row = db.prepare('SELECT * FROM payments WHERE payment_id = ?').get(req.params.paymentId);
  res.json(formatPayment(row));
});

router.delete('/payments/:paymentId', (req, res) => {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM payments WHERE payment_id = ?').get(req.params.paymentId);
  if (!existing) return res.status(404).json({ code: '705', message: 'Payment not found' });

  if (!assertAccountOwnership(req.customerId, existing.from_account_id)) {
    return res.status(404).json({ code: '705', message: 'Payment not found' });
  }

  db.prepare("UPDATE payments SET status = 'CANCELLED', cancelled_timestamp = datetime('now'), updated_at = datetime('now') WHERE payment_id = ?")
    .run(req.params.paymentId);
  const row = db.prepare('SELECT * FROM payments WHERE payment_id = ?').get(req.params.paymentId);
  res.json(formatPayment(row));
});

// ════════════════════════════════════════
//  RECURRING PAYMENTS — scoped by from_account_id
// ════════════════════════════════════════

function formatRecurringPayment(row) {
  return {
    recurringPaymentId: row.recurring_payment_id,
    fromAccountId: row.from_account_id,
    toPayeeId: row.to_payee_id,
    amount: row.amount,
    currency: { currencyCode: row.currency_code || 'USD' },
    description: row.description,
    status: row.status,
    frequency: row.frequency,
    duration: {
      type: row.duration_type,
      numberOfTimes: row.number_of_times,
      endDate: row.end_date
    },
    nextPaymentDate: row.next_payment_date,
    links: { self: { href: `/fdx/v6/recurring-payments/${row.recurring_payment_id}` } }
  };
}

router.get('/recurring-payments', (req, res) => {
  const db = getDb();
  const { offset, limit } = parsePagination(req);
  const allowedIds = getCustomerAccountIds(req.customerId);

  let where = '1=1';
  const params = [];

  if (allowedIds) {
    where += ` AND from_account_id IN (${allowedIds.map(() => '?').join(',')})`;
    params.push(...allowedIds);
  }

  const total = db.prepare(`SELECT COUNT(*) as total FROM recurring_payments WHERE ${where}`).get(...params).total;
  const rows = db.prepare(`SELECT * FROM recurring_payments WHERE ${where} ORDER BY recurring_payment_id LIMIT ? OFFSET ?`)
    .all(...params, limit, offset);
  const { page, links } = buildPage(total, offset, limit, '/fdx/v6/recurring-payments');
  res.json({ recurringPayments: rows.map(formatRecurringPayment), page, links });
});

router.post('/recurring-payments', (req, res) => {
  const db = getDb();
  const b = req.body;

  if (!assertAccountOwnership(req.customerId, b.fromAccountId)) {
    return res.status(403).json({ code: '403', message: 'Source account not owned by customer' });
  }

  const id = `rpay-${uuidv4().slice(0, 8)}`;
  const dur = b.duration || {};
  db.prepare(`INSERT INTO recurring_payments (recurring_payment_id, from_account_id, to_payee_id, amount, currency_code, description, status, frequency, duration_type, number_of_times, end_date, next_payment_date)
    VALUES (?, ?, ?, ?, ?, ?, 'SCHEDULED', ?, ?, ?, ?, ?)`).run(
    id, b.fromAccountId, b.toPayeeId, b.amount, b.currencyCode || 'USD', b.description,
    b.frequency || 'MONTHLY', dur.type || 'NOEND', dur.numberOfTimes, dur.endDate, b.nextPaymentDate
  );
  const row = db.prepare('SELECT * FROM recurring_payments WHERE recurring_payment_id = ?').get(id);
  res.status(201).json(formatRecurringPayment(row));
});

router.get('/recurring-payments/:recurringPaymentId', (req, res) => {
  const db = getDb();
  const row = db.prepare('SELECT * FROM recurring_payments WHERE recurring_payment_id = ?').get(req.params.recurringPaymentId);
  if (!row) return res.status(404).json({ code: '706', message: 'Recurring payment not found' });

  if (!assertAccountOwnership(req.customerId, row.from_account_id)) {
    return res.status(404).json({ code: '706', message: 'Recurring payment not found' });
  }

  res.json(formatRecurringPayment(row));
});

router.patch('/recurring-payments/:recurringPaymentId', (req, res) => {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM recurring_payments WHERE recurring_payment_id = ?').get(req.params.recurringPaymentId);
  if (!existing) return res.status(404).json({ code: '706', message: 'Recurring payment not found' });

  if (!assertAccountOwnership(req.customerId, existing.from_account_id)) {
    return res.status(404).json({ code: '706', message: 'Recurring payment not found' });
  }

  const b = req.body;
  if (b.fromAccountId && !assertAccountOwnership(req.customerId, b.fromAccountId)) {
    return res.status(403).json({ code: '403', message: 'Source account not owned by customer' });
  }

  const dur = b.duration || {};
  db.prepare(`UPDATE recurring_payments SET from_account_id = COALESCE(?, from_account_id), to_payee_id = COALESCE(?, to_payee_id),
    amount = COALESCE(?, amount), description = COALESCE(?, description), frequency = COALESCE(?, frequency),
    duration_type = COALESCE(?, duration_type), number_of_times = COALESCE(?, number_of_times),
    end_date = COALESCE(?, end_date), next_payment_date = COALESCE(?, next_payment_date),
    updated_at = datetime('now') WHERE recurring_payment_id = ?`).run(
    b.fromAccountId, b.toPayeeId, b.amount, b.description, b.frequency,
    dur.type, dur.numberOfTimes, dur.endDate, b.nextPaymentDate, req.params.recurringPaymentId
  );
  const row = db.prepare('SELECT * FROM recurring_payments WHERE recurring_payment_id = ?').get(req.params.recurringPaymentId);
  res.json(formatRecurringPayment(row));
});

router.delete('/recurring-payments/:recurringPaymentId', (req, res) => {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM recurring_payments WHERE recurring_payment_id = ?').get(req.params.recurringPaymentId);
  if (!existing) return res.status(404).json({ code: '706', message: 'Recurring payment not found' });

  if (!assertAccountOwnership(req.customerId, existing.from_account_id)) {
    return res.status(404).json({ code: '706', message: 'Recurring payment not found' });
  }

  db.prepare("UPDATE recurring_payments SET status = 'CANCELLED', updated_at = datetime('now') WHERE recurring_payment_id = ?")
    .run(req.params.recurringPaymentId);
  const row = db.prepare('SELECT * FROM recurring_payments WHERE recurring_payment_id = ?').get(req.params.recurringPaymentId);
  res.json(formatRecurringPayment(row));
});

// GET /recurring-payments/:id/payments
router.get('/recurring-payments/:recurringPaymentId/payments', (req, res) => {
  const db = getDb();
  const rp = db.prepare('SELECT * FROM recurring_payments WHERE recurring_payment_id = ?').get(req.params.recurringPaymentId);
  if (!rp) return res.status(404).json({ code: '706', message: 'Recurring payment not found' });

  if (!assertAccountOwnership(req.customerId, rp.from_account_id)) {
    return res.status(404).json({ code: '706', message: 'Recurring payment not found' });
  }

  // Return payments linked to same payee/account
  const rows = db.prepare('SELECT * FROM payments WHERE from_account_id = ? AND to_payee_id = ? ORDER BY due_date DESC')
    .all(rp.from_account_id, rp.to_payee_id);
  res.json({ payments: rows.map(formatPayment), page: { total: rows.length }, links: {} });
});

// ════════════════════════════════════════
//  TRANSFERS — scoped by from/to account
// ════════════════════════════════════════

function formatTransfer(row) {
  return {
    transferId: row.transfer_id,
    fromAccountId: row.from_account_id,
    toAccountId: row.to_account_id,
    amount: row.amount,
    currency: { currencyCode: row.currency_code || 'USD' },
    memo: row.memo,
    status: row.status,
    transferDate: row.transfer_date,
    scheduledTimestamp: row.scheduled_timestamp,
    processedTimestamp: row.processed_timestamp,
    cancelledTimestamp: row.cancelled_timestamp,
    links: { self: { href: `/fdx/v6/transfers/${row.transfer_id}` } }
  };
}

router.get('/transfers', (req, res) => {
  const db = getDb();
  const { offset, limit } = parsePagination(req);
  const allowedIds = getCustomerAccountIds(req.customerId);

  let where = '1=1';
  const params = [];

  // Customer scoping: transfers where FROM or TO is one of the customer's accounts
  if (allowedIds) {
    const placeholders = allowedIds.map(() => '?').join(',');
    where += ` AND (from_account_id IN (${placeholders}) OR to_account_id IN (${placeholders}))`;
    params.push(...allowedIds, ...allowedIds);
  }

  if (req.query.searchFromAccountIds) {
    const ids = req.query.searchFromAccountIds.split(',');
    where += ` AND from_account_id IN (${ids.map(() => '?').join(',')})`;
    params.push(...ids);
  }
  if (req.query.searchToAccountIds) {
    const ids = req.query.searchToAccountIds.split(',');
    where += ` AND to_account_id IN (${ids.map(() => '?').join(',')})`;
    params.push(...ids);
  }
  if (req.query.searchStartTransferDate) {
    where += ' AND transfer_date >= ?';
    params.push(req.query.searchStartTransferDate);
  }
  if (req.query.searchEndTransferDate) {
    where += ' AND transfer_date <= ?';
    params.push(req.query.searchEndTransferDate);
  }

  const total = db.prepare(`SELECT COUNT(*) as total FROM transfers WHERE ${where}`).get(...params).total;
  const rows = db.prepare(`SELECT * FROM transfers WHERE ${where} ORDER BY transfer_date DESC LIMIT ? OFFSET ?`)
    .all(...params, limit, offset);
  const { page, links } = buildPage(total, offset, limit, '/fdx/v6/transfers');
  res.json({ transfers: rows.map(formatTransfer), page, links });
});

router.post('/transfers', (req, res) => {
  const db = getDb();
  const b = req.body;

  // Verify both accounts belong to this customer
  if (!assertAccountOwnership(req.customerId, b.fromAccountId)) {
    return res.status(403).json({ code: '403', message: 'Source account not owned by customer' });
  }
  if (!assertAccountOwnership(req.customerId, b.toAccountId)) {
    return res.status(403).json({ code: '403', message: 'Destination account not owned by customer' });
  }

  const id = `xfer-${uuidv4().slice(0, 8)}`;
  db.prepare(`INSERT INTO transfers (transfer_id, from_account_id, to_account_id, amount, currency_code, memo, status, transfer_date, scheduled_timestamp)
    VALUES (?, ?, ?, ?, ?, ?, 'SCHEDULED', ?, datetime('now'))`).run(
    id, b.fromAccountId, b.toAccountId, b.amount, b.currencyCode || 'USD', b.memo, b.transferDate
  );
  const row = db.prepare('SELECT * FROM transfers WHERE transfer_id = ?').get(id);
  res.status(201).json(formatTransfer(row));
});

router.get('/transfers/:transferId', (req, res) => {
  const db = getDb();
  const row = db.prepare('SELECT * FROM transfers WHERE transfer_id = ?').get(req.params.transferId);
  if (!row) return res.status(404).json({ code: '707', message: 'Transfer not found' });

  // Customer must own either the from or to account
  const ownsFrom = assertAccountOwnership(req.customerId, row.from_account_id);
  const ownsTo = assertAccountOwnership(req.customerId, row.to_account_id);
  if (req.customerId && !ownsFrom && !ownsTo) {
    return res.status(404).json({ code: '707', message: 'Transfer not found' });
  }

  res.json(formatTransfer(row));
});

router.patch('/transfers/:transferId', (req, res) => {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM transfers WHERE transfer_id = ?').get(req.params.transferId);
  if (!existing) return res.status(404).json({ code: '707', message: 'Transfer not found' });

  if (!assertAccountOwnership(req.customerId, existing.from_account_id)) {
    return res.status(404).json({ code: '707', message: 'Transfer not found' });
  }

  const b = req.body;
  if (b.fromAccountId && !assertAccountOwnership(req.customerId, b.fromAccountId)) {
    return res.status(403).json({ code: '403', message: 'Source account not owned by customer' });
  }
  if (b.toAccountId && !assertAccountOwnership(req.customerId, b.toAccountId)) {
    return res.status(403).json({ code: '403', message: 'Destination account not owned by customer' });
  }

  db.prepare(`UPDATE transfers SET from_account_id = COALESCE(?, from_account_id), to_account_id = COALESCE(?, to_account_id),
    amount = COALESCE(?, amount), memo = COALESCE(?, memo), transfer_date = COALESCE(?, transfer_date),
    updated_at = datetime('now') WHERE transfer_id = ?`).run(
    b.fromAccountId, b.toAccountId, b.amount, b.memo, b.transferDate, req.params.transferId
  );
  const row = db.prepare('SELECT * FROM transfers WHERE transfer_id = ?').get(req.params.transferId);
  res.json(formatTransfer(row));
});

router.delete('/transfers/:transferId', (req, res) => {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM transfers WHERE transfer_id = ?').get(req.params.transferId);
  if (!existing) return res.status(404).json({ code: '707', message: 'Transfer not found' });

  if (!assertAccountOwnership(req.customerId, existing.from_account_id)) {
    return res.status(404).json({ code: '707', message: 'Transfer not found' });
  }

  db.prepare("UPDATE transfers SET status = 'CANCELLED', cancelled_timestamp = datetime('now'), updated_at = datetime('now') WHERE transfer_id = ?")
    .run(req.params.transferId);
  const row = db.prepare('SELECT * FROM transfers WHERE transfer_id = ?').get(req.params.transferId);
  res.json(formatTransfer(row));
});

module.exports = router;
