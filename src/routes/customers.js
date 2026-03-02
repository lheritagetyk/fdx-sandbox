const express = require('express');
const router = express.Router();
const { getDb } = require('../db/database');
const { parsePagination, buildPage } = require('../middleware/pagination');

function formatCustomer(row) {
  const customer = {
    customerId: row.customer_id,
    type: row.type,
    name: {
      first: row.name_first,
      middle: row.name_middle,
      last: row.name_last,
      prefix: row.name_prefix,
      suffix: row.name_suffix
    },
    dateOfBirth: row.date_of_birth,
    taxId: row.tax_id,
    taxIdType: row.tax_id_type,
    customerStartDate: row.customer_start_date,
    lastActivityDate: row.last_activity_date
  };

  if (row.type === 'BUSINESS') {
    customer.businessCustomer = { legalName: row.business_name };
  }

  customer.contactInformation = {
    emails: row.email ? [{ address: row.email, type: 'HOME' }] : [],
    telephones: [],
    addresses: []
  };

  if (row.phone_primary) {
    customer.contactInformation.telephones.push({ number: row.phone_primary, type: 'HOME' });
  }
  if (row.phone_mobile) {
    customer.contactInformation.telephones.push({ number: row.phone_mobile, type: 'MOBILE' });
  }
  if (row.address_line1) {
    customer.contactInformation.addresses.push({
      line1: row.address_line1,
      line2: row.address_line2,
      city: row.address_city,
      state: row.address_state,
      postalCode: row.address_postal_code,
      country: row.address_country || 'US',
      type: 'HOME'
    });
  }

  customer.links = {
    self: { href: `/fdx/v6/customers/${row.customer_id}` }
  };

  return customer;
}

function addAccountsToCustomer(customer, customerId) {
  const db = getDb();
  const accounts = db.prepare(`
    SELECT ca.account_id, ca.relationship, a.account_type, a.nickname, a.status
    FROM customer_accounts ca
    JOIN accounts a ON a.account_id = ca.account_id
    WHERE ca.customer_id = ?
  `).all(customerId);

  customer.accounts = accounts.map(a => ({
    accountId: a.account_id,
    relationship: a.relationship,
    accountType: a.account_type,
    nickname: a.nickname,
    status: a.status,
    links: {
      account: { href: `/fdx/v6/accounts/${a.account_id}` }
    }
  }));
}

// GET /customers
router.get('/', (req, res) => {
  const db = getDb();
  const { offset, limit } = parsePagination(req);

  // When authenticated, only return the authenticated customer
  if (req.customerId) {
    const row = db.prepare('SELECT * FROM customers WHERE customer_id = ?').get(req.customerId);
    if (!row) return res.status(404).json({ code: '702', message: 'Customer not found' });
    const { page, links } = buildPage(1, 0, limit, '/fdx/v6/customers');
    return res.json({ customers: [formatCustomer(row)], page, links });
  }

  const total = db.prepare('SELECT COUNT(*) as total FROM customers').get().total;
  const rows = db.prepare('SELECT * FROM customers ORDER BY customer_id LIMIT ? OFFSET ?').all(limit, offset);

  const { page, links } = buildPage(total, offset, limit, '/fdx/v6/customers');

  res.json({
    customers: rows.map(formatCustomer),
    page,
    links
  });
});

// GET /customers/current - returns the authenticated customer
router.get('/current', (req, res) => {
  const db = getDb();

  // When authenticated, return the authenticated customer
  const targetId = req.customerId;
  let row;
  if (targetId) {
    row = db.prepare('SELECT * FROM customers WHERE customer_id = ?').get(targetId);
  } else {
    // Open mode fallback: return first customer
    row = db.prepare('SELECT * FROM customers ORDER BY customer_id LIMIT 1').get();
  }
  if (!row) return res.status(404).json({ code: '702', message: 'No current customer' });

  const customer = formatCustomer(row);
  addAccountsToCustomer(customer, row.customer_id);

  res.json(customer);
});

// GET /customers/:customerId
router.get('/:customerId', (req, res) => {
  const db = getDb();

  // When authenticated, can only access own customer record
  if (req.customerId && req.params.customerId !== req.customerId) {
    return res.status(403).json({ code: '403', message: 'Access denied to this customer record' });
  }

  const row = db.prepare('SELECT * FROM customers WHERE customer_id = ?').get(req.params.customerId);
  if (!row) return res.status(404).json({ code: '702', message: 'Customer not found' });

  const customer = formatCustomer(row);
  addAccountsToCustomer(customer, row.customer_id);

  res.json(customer);
});

module.exports = router;
