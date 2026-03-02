const express = require('express');
const router = express.Router();
const { getDb } = require('../db/database');
const { parsePagination, buildPage } = require('../middleware/pagination');
const { getCustomerAccountIds, assertAccountOwnership } = require('../middleware/customerAuth');

// Helper: format account for FDX response
function formatAccount(row, resultType) {
  const base = {
    accountId: row.account_id,
    accountCategory: row.account_category,
    accountType: row.account_type,
    accountNumberDisplay: row.account_number_display,
    status: row.status,
    nickname: row.nickname,
    description: row.description,
    currency: { currencyCode: row.currency_code },
    balanceType: row.balance_type,
    lineOfBusiness: row.line_of_business,
    productName: row.product_name
  };

  if (resultType === 'lightweight') return base;

  // Full details based on account category
  if (row.account_category === 'DEPOSIT_ACCOUNT') {
    Object.assign(base, {
      currentBalance: row.current_balance,
      availableBalance: row.available_balance,
      openingDayBalance: row.opening_day_balance,
      annualPercentageYield: row.annual_percentage_yield,
      interestYtd: row.interest_ytd,
      interestRate: row.interest_rate,
      openedDate: row.opened_date
    });
    if (row.account_type === 'CD') {
      base.maturityDate = row.maturity_date;
    }
  } else if (row.account_category === 'LOAN_ACCOUNT') {
    Object.assign(base, {
      principalBalance: row.principal_balance,
      escrowBalance: row.escrow_balance,
      originalPrincipal: row.original_principal,
      annualPercentageRate: row.annual_percentage_rate,
      interestRate: row.interest_rate,
      nextPaymentAmount: row.next_payment_amount,
      nextPaymentDate: row.next_payment_date,
      loanTerm: row.loan_term,
      maturityDate: row.maturity_date,
      payOffAmount: row.pay_off_amount,
      lastPaymentDate: row.last_payment_date,
      lastPaymentAmount: row.last_payment_amount,
      openedDate: row.opened_date
    });
  } else if (row.account_category === 'LOC_ACCOUNT') {
    Object.assign(base, {
      currentBalance: row.current_balance,
      availableBalance: row.available_balance,
      creditLimit: row.credit_limit,
      annualPercentageRate: row.annual_percentage_rate,
      interestRate: row.interest_rate,
      interestYtd: row.interest_ytd,
      openedDate: row.opened_date
    });
  } else if (row.account_category === 'INVESTMENT_ACCOUNT') {
    Object.assign(base, {
      currentValue: row.current_value,
      availableBalance: row.available_balance,
      openedDate: row.opened_date
    });
  }

  base.links = {
    self: { href: `/fdx/v6/accounts/${row.account_id}` },
    transactions: { href: `/fdx/v6/accounts/${row.account_id}/transactions` },
    contact: { href: `/fdx/v6/accounts/${row.account_id}/contact` }
  };

  return base;
}

// GET /accounts - Search for accounts
router.get('/', (req, res) => {
  const db = getDb();
  const { offset, limit } = parsePagination(req);
  const resultType = req.query.resultType || 'full';
  const accountIds = req.query.accountIds ? req.query.accountIds.split(',') : null;

  // Scope to authenticated customer's accounts
  const allowedIds = getCustomerAccountIds(req.customerId);

  let countSql = 'SELECT COUNT(*) as total FROM accounts';
  let dataSql = 'SELECT * FROM accounts';
  const params = [];
  const conditions = [];

  if (accountIds) {
    conditions.push(`account_id IN (${accountIds.map(() => '?').join(',')})`);
    params.push(...accountIds);
  }

  if (allowedIds) {
    conditions.push(`account_id IN (${allowedIds.map(() => '?').join(',')})`);
    params.push(...allowedIds);
  }

  if (conditions.length > 0) {
    const where = ` WHERE ${conditions.join(' AND ')}`;
    countSql += where;
    dataSql += where;
  }

  const total = db.prepare(countSql).get(...params).total;
  const dataParams = [...params, limit, offset];
  dataSql += ' ORDER BY account_id LIMIT ? OFFSET ?';
  const rows = db.prepare(dataSql).all(...dataParams);

  const { page, links } = buildPage(total, offset, limit, '/fdx/v6/accounts');

  res.json({
    accounts: rows.map(r => formatAccount(r, resultType)),
    page,
    links
  });
});

// GET /accounts/:accountId - Get account details
router.get('/:accountId', (req, res) => {
  const db = getDb();

  if (!assertAccountOwnership(req.customerId, req.params.accountId)) {
    return res.status(404).json({ code: '701', message: 'Account not found' });
  }

  const row = db.prepare('SELECT * FROM accounts WHERE account_id = ?').get(req.params.accountId);
  if (!row) return res.status(404).json({ code: '701', message: 'Account not found' });

  const account = formatAccount(row, 'full');

  // If investment account, include holdings
  if (row.account_category === 'INVESTMENT_ACCOUNT') {
    const holdings = db.prepare('SELECT * FROM holdings WHERE account_id = ?').all(row.account_id);
    account.holdings = holdings.map(h => ({
      holdingId: h.holding_id,
      holdingName: h.holding_name,
      holdingType: h.holding_type,
      symbol: h.symbol,
      quantity: h.quantity,
      currentUnitPrice: h.current_unit_price,
      marketValue: h.market_value,
      purchasedPrice: h.purchase_price,
      originalPurchaseDate: h.original_purchase_date,
      positionType: h.position_type,
      currency: { currencyCode: h.currency_code }
    }));
  }

  res.json(account);
});

// GET /accounts/:accountId/contact - Get account contact info
router.get('/:accountId/contact', (req, res) => {
  const db = getDb();

  if (!assertAccountOwnership(req.customerId, req.params.accountId)) {
    return res.status(404).json({ code: '701', message: 'Account not found' });
  }

  const row = db.prepare('SELECT * FROM accounts WHERE account_id = ?').get(req.params.accountId);
  if (!row) return res.status(404).json({ code: '701', message: 'Account not found' });

  res.json({
    accountId: row.account_id,
    holders: [{
      name: row.contact_name,
      telephones: row.contact_phone ? [{ number: row.contact_phone, type: 'HOME' }] : [],
      emails: row.contact_email ? [{ address: row.contact_email, type: 'HOME' }] : [],
      addresses: row.contact_address_line1 ? [{
        line1: row.contact_address_line1,
        city: row.contact_address_city,
        state: row.contact_address_state,
        postalCode: row.contact_address_postal_code,
        country: row.contact_address_country || 'US',
        type: 'HOME'
      }] : []
    }]
  });
});

// GET /accounts/:accountId/payment-networks
router.get('/:accountId/payment-networks', (req, res) => {
  const db = getDb();

  if (!assertAccountOwnership(req.customerId, req.params.accountId)) {
    return res.status(404).json({ code: '701', message: 'Account not found' });
  }

  const acct = db.prepare('SELECT account_id FROM accounts WHERE account_id = ?').get(req.params.accountId);
  if (!acct) return res.status(404).json({ code: '701', message: 'Account not found' });

  const rows = db.prepare('SELECT * FROM payment_networks WHERE account_id = ?').all(req.params.accountId);

  res.json({
    paymentNetworks: rows.map(r => ({
      paymentNetworkId: r.payment_network_id,
      bankId: r.bank_id,
      bankIdType: r.bank_id_type,
      identifier: r.identifier,
      identifierType: r.identifier_type,
      status: r.status,
      type: r.type,
      links: {
        self: { href: `/fdx/v6/accounts/${req.params.accountId}/payment-networks/${r.payment_network_id}` }
      }
    })),
    links: {
      self: { href: `/fdx/v6/accounts/${req.params.accountId}/payment-networks` }
    }
  });
});

// GET /accounts/:accountId/payment-networks/:paymentNetworkId
router.get('/:accountId/payment-networks/:paymentNetworkId', (req, res) => {
  const db = getDb();

  if (!assertAccountOwnership(req.customerId, req.params.accountId)) {
    return res.status(404).json({ code: '701', message: 'Account not found' });
  }

  const row = db.prepare('SELECT * FROM payment_networks WHERE payment_network_id = ? AND account_id = ?')
    .get(req.params.paymentNetworkId, req.params.accountId);
  if (!row) return res.status(404).json({ code: '701', message: 'Payment network not found' });

  res.json({
    paymentNetworkId: row.payment_network_id,
    bankId: row.bank_id,
    bankIdType: row.bank_id_type,
    identifier: row.identifier,
    identifierType: row.identifier_type,
    status: row.status,
    type: row.type
  });
});

module.exports = router;
