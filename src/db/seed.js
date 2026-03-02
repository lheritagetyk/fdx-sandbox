const { getDb, initializeSchema } = require('./database');
const { v4: uuidv4 } = require('uuid');

function seed() {
  const db = initializeSchema();

  // Clear existing data
  const tables = [
    'reward_memberships', 'reward_programs', 'holdings',
    'notifications', 'notification_subscriptions',
    'recurring_payments', 'payments', 'payees', 'transfers',
    'payment_networks', 'statements', 'transactions',
    'customer_accounts', 'accounts', 'customers'
  ];
  for (const t of tables) {
    db.exec(`DELETE FROM ${t}`);
  }

  // ── Customers ──
  const customers = [
    {
      customer_id: 'cust-001', type: 'CONSUMER',
      name_first: 'Jane', name_last: 'Doe', name_prefix: 'Ms.',
      date_of_birth: '1985-06-15', tax_id: '***-**-1234', tax_id_type: 'SSN',
      email: 'jane.doe@example.com', phone_primary: '+12025551001', phone_mobile: '+12025551002',
      address_line1: '123 Main Street', address_city: 'Springfield', address_state: 'IL',
      address_postal_code: '62701', address_country: 'US',
      customer_start_date: '2018-03-10', last_activity_date: '2025-10-01'
    },
    {
      customer_id: 'cust-002', type: 'CONSUMER',
      name_first: 'John', name_last: 'Smith', name_prefix: 'Mr.',
      date_of_birth: '1978-11-22', tax_id: '***-**-5678', tax_id_type: 'SSN',
      email: 'john.smith@example.com', phone_primary: '+12025552001', phone_mobile: '+12025552002',
      address_line1: '456 Oak Avenue', address_line2: 'Apt 2B', address_city: 'Springfield', address_state: 'IL',
      address_postal_code: '62702', address_country: 'US',
      customer_start_date: '2015-07-20', last_activity_date: '2025-10-05'
    },
    {
      customer_id: 'cust-003', type: 'BUSINESS',
      name_first: 'Robert', name_last: 'Johnson',
      business_name: 'Johnson Hardware LLC',
      tax_id: '***-**-9012', tax_id_type: 'EIN',
      email: 'robert@johnsonhardware.com', phone_primary: '+12025553001',
      address_line1: '789 Commerce Blvd', address_city: 'Springfield', address_state: 'IL',
      address_postal_code: '62703', address_country: 'US',
      customer_start_date: '2020-01-15', last_activity_date: '2025-09-28'
    },
    {
      customer_id: 'cust-004', type: 'CONSUMER',
      name_first: 'Maria', name_last: 'Garcia', name_prefix: 'Ms.',
      date_of_birth: '1992-02-28', tax_id: '***-**-3456', tax_id_type: 'SSN',
      email: 'maria.garcia@example.com', phone_primary: '+12025554001',
      address_line1: '321 Elm Street', address_city: 'Chicago', address_state: 'IL',
      address_postal_code: '60601', address_country: 'US',
      customer_start_date: '2021-05-10', last_activity_date: '2025-10-08'
    },
    {
      customer_id: 'cust-005', type: 'CONSUMER',
      name_first: 'David', name_last: 'Williams',
      date_of_birth: '1965-09-03', tax_id: '***-**-7890', tax_id_type: 'SSN',
      email: 'david.williams@example.com', phone_primary: '+12025555001',
      address_line1: '555 Pine Road', address_city: 'Peoria', address_state: 'IL',
      address_postal_code: '61602', address_country: 'US',
      customer_start_date: '2010-08-01', last_activity_date: '2025-10-10'
    }
  ];

  const insertCustomer = db.prepare(`
    INSERT INTO customers (customer_id, type, name_first, name_middle, name_last, name_prefix,
      business_name, date_of_birth, tax_id, tax_id_type, email, phone_primary, phone_mobile,
      address_line1, address_line2, address_city, address_state, address_postal_code, address_country,
      customer_start_date, last_activity_date)
    VALUES (@customer_id, @type, @name_first, @name_middle, @name_last, @name_prefix,
      @business_name, @date_of_birth, @tax_id, @tax_id_type, @email, @phone_primary, @phone_mobile,
      @address_line1, @address_line2, @address_city, @address_state, @address_postal_code, @address_country,
      @customer_start_date, @last_activity_date)
  `);

  for (const c of customers) {
    insertCustomer.run({
      name_middle: null, name_suffix: null, name_prefix: null,
      business_name: null, address_line2: null, phone_mobile: null,
      date_of_birth: null,
      ...c
    });
  }

  // ── Accounts ──
  const accounts = [
    // Jane's accounts
    {
      account_id: 'acct-checking-001', account_category: 'DEPOSIT_ACCOUNT', account_type: 'CHECKING',
      account_number: '****4567', account_number_display: '****4567', status: 'OPEN',
      nickname: 'My Checking', product_name: 'Sandbox Free Checking',
      current_balance: 5432.10, available_balance: 5232.10, opening_day_balance: 5100.00,
      annual_percentage_yield: 0.01, interest_ytd: 2.15, currency_code: 'USD',
      interest_rate: 0.01, opened_date: '2018-03-10',
      contact_name: 'Jane Doe', contact_phone: '+12025551001', contact_email: 'jane.doe@example.com',
      contact_address_line1: '123 Main Street', contact_address_city: 'Springfield',
      contact_address_state: 'IL', contact_address_postal_code: '62701'
    },
    {
      account_id: 'acct-savings-001', account_category: 'DEPOSIT_ACCOUNT', account_type: 'SAVINGS',
      account_number: '****4568', account_number_display: '****4568', status: 'OPEN',
      nickname: 'Emergency Fund', product_name: 'Sandbox High-Yield Savings',
      current_balance: 25000.00, available_balance: 25000.00, opening_day_balance: 24800.00,
      annual_percentage_yield: 4.25, interest_ytd: 875.50, currency_code: 'USD',
      interest_rate: 4.25, opened_date: '2018-03-10',
      contact_name: 'Jane Doe', contact_phone: '+12025551001', contact_email: 'jane.doe@example.com',
      contact_address_line1: '123 Main Street', contact_address_city: 'Springfield',
      contact_address_state: 'IL', contact_address_postal_code: '62701'
    },
    // John's accounts
    {
      account_id: 'acct-checking-002', account_category: 'DEPOSIT_ACCOUNT', account_type: 'CHECKING',
      account_number: '****7890', account_number_display: '****7890', status: 'OPEN',
      nickname: 'Primary Checking', product_name: 'Sandbox Premium Checking',
      current_balance: 12750.33, available_balance: 12500.33, opening_day_balance: 12600.00,
      annual_percentage_yield: 0.05, interest_ytd: 8.42, currency_code: 'USD',
      interest_rate: 0.05, opened_date: '2015-07-20',
      contact_name: 'John Smith', contact_phone: '+12025552001', contact_email: 'john.smith@example.com',
      contact_address_line1: '456 Oak Avenue', contact_address_city: 'Springfield',
      contact_address_state: 'IL', contact_address_postal_code: '62702'
    },
    {
      account_id: 'acct-loan-001', account_category: 'LOAN_ACCOUNT', account_type: 'MORTGAGE',
      account_number: '****1122', account_number_display: '****1122', status: 'OPEN',
      nickname: 'Home Mortgage', product_name: 'Sandbox 30-Year Fixed Mortgage',
      balance_type: 'LIABILITY',
      principal_balance: 285000.00, original_principal: 350000.00,
      annual_percentage_rate: 6.75, interest_rate: 6.75,
      next_payment_amount: 2270.54, next_payment_date: '2025-11-01',
      loan_term: 360, maturity_date: '2053-08-01',
      pay_off_amount: 286500.00, last_payment_date: '2025-10-01', last_payment_amount: 2270.54,
      opened_date: '2023-08-01',
      contact_name: 'John Smith', contact_phone: '+12025552001', contact_email: 'john.smith@example.com',
      contact_address_line1: '456 Oak Avenue', contact_address_city: 'Springfield',
      contact_address_state: 'IL', contact_address_postal_code: '62702'
    },
    // John's credit card
    {
      account_id: 'acct-loc-001', account_category: 'LOC_ACCOUNT', account_type: 'CREDITCARD',
      account_number: '****3344', account_number_display: '****3344', status: 'OPEN',
      nickname: 'Rewards Credit Card', product_name: 'Sandbox Cashback Rewards Card',
      balance_type: 'LIABILITY',
      current_balance: 1850.75, credit_limit: 15000.00,
      available_balance: 13149.25, annual_percentage_rate: 21.99, interest_rate: 21.99,
      interest_ytd: 125.40, opened_date: '2016-01-15',
      contact_name: 'John Smith', contact_phone: '+12025552001', contact_email: 'john.smith@example.com',
      contact_address_line1: '456 Oak Avenue', contact_address_city: 'Springfield',
      contact_address_state: 'IL', contact_address_postal_code: '62702'
    },
    // Robert's business accounts
    {
      account_id: 'acct-checking-003', account_category: 'DEPOSIT_ACCOUNT', account_type: 'CHECKING',
      account_number: '****5566', account_number_display: '****5566', status: 'OPEN',
      nickname: 'Business Operating', product_name: 'Sandbox Business Checking',
      line_of_business: 'SMALL_BUSINESS',
      current_balance: 45200.00, available_balance: 44000.00, opening_day_balance: 43500.00,
      annual_percentage_yield: 0.10, interest_ytd: 35.20, currency_code: 'USD',
      interest_rate: 0.10, opened_date: '2020-01-15',
      contact_name: 'Robert Johnson', contact_phone: '+12025553001', contact_email: 'robert@johnsonhardware.com',
      contact_address_line1: '789 Commerce Blvd', contact_address_city: 'Springfield',
      contact_address_state: 'IL', contact_address_postal_code: '62703'
    },
    {
      account_id: 'acct-loan-002', account_category: 'LOAN_ACCOUNT', account_type: 'BUSINESSLOAN',
      account_number: '****7788', account_number_display: '****7788', status: 'OPEN',
      nickname: 'Equipment Loan', product_name: 'Sandbox SBA Loan',
      balance_type: 'LIABILITY', line_of_business: 'SMALL_BUSINESS',
      principal_balance: 75000.00, original_principal: 100000.00,
      annual_percentage_rate: 8.50, interest_rate: 8.50,
      next_payment_amount: 2050.00, next_payment_date: '2025-11-15',
      loan_term: 60, maturity_date: '2028-01-15',
      pay_off_amount: 76200.00, last_payment_date: '2025-10-15', last_payment_amount: 2050.00,
      opened_date: '2023-01-15',
      contact_name: 'Robert Johnson', contact_phone: '+12025553001', contact_email: 'robert@johnsonhardware.com',
      contact_address_line1: '789 Commerce Blvd', contact_address_city: 'Springfield',
      contact_address_state: 'IL', contact_address_postal_code: '62703'
    },
    // Maria's accounts
    {
      account_id: 'acct-checking-004', account_category: 'DEPOSIT_ACCOUNT', account_type: 'CHECKING',
      account_number: '****9900', account_number_display: '****9900', status: 'OPEN',
      nickname: 'Everyday Checking', product_name: 'Sandbox Free Checking',
      current_balance: 3200.50, available_balance: 3200.50, opening_day_balance: 3100.00,
      annual_percentage_yield: 0.01, interest_ytd: 1.05, currency_code: 'USD',
      interest_rate: 0.01, opened_date: '2021-05-10',
      contact_name: 'Maria Garcia', contact_phone: '+12025554001', contact_email: 'maria.garcia@example.com',
      contact_address_line1: '321 Elm Street', contact_address_city: 'Chicago',
      contact_address_state: 'IL', contact_address_postal_code: '60601'
    },
    {
      account_id: 'acct-savings-002', account_category: 'DEPOSIT_ACCOUNT', account_type: 'SAVINGS',
      account_number: '****9901', account_number_display: '****9901', status: 'OPEN',
      nickname: 'Vacation Fund', product_name: 'Sandbox High-Yield Savings',
      current_balance: 8500.00, available_balance: 8500.00, opening_day_balance: 8200.00,
      annual_percentage_yield: 4.25, interest_ytd: 280.75, currency_code: 'USD',
      interest_rate: 4.25, opened_date: '2021-06-01',
      contact_name: 'Maria Garcia', contact_phone: '+12025554001', contact_email: 'maria.garcia@example.com',
      contact_address_line1: '321 Elm Street', contact_address_city: 'Chicago',
      contact_address_state: 'IL', contact_address_postal_code: '60601'
    },
    // David's investment account
    {
      account_id: 'acct-invest-001', account_category: 'INVESTMENT_ACCOUNT', account_type: 'BROKERAGEACCOUNT',
      account_number: '****2233', account_number_display: '****2233', status: 'OPEN',
      nickname: 'Brokerage', product_name: 'Sandbox Investment Account',
      current_value: 152340.00, current_balance: 152340.00, available_balance: 5200.00,
      currency_code: 'USD', opened_date: '2010-08-01',
      contact_name: 'David Williams', contact_phone: '+12025555001', contact_email: 'david.williams@example.com',
      contact_address_line1: '555 Pine Road', contact_address_city: 'Peoria',
      contact_address_state: 'IL', contact_address_postal_code: '61602'
    },
    {
      account_id: 'acct-cd-001', account_category: 'DEPOSIT_ACCOUNT', account_type: 'CD',
      account_number: '****2234', account_number_display: '****2234', status: 'OPEN',
      nickname: '12-Month CD', product_name: 'Sandbox Certificate of Deposit',
      current_balance: 50000.00, available_balance: 0, opening_day_balance: 50000.00,
      annual_percentage_yield: 5.00, interest_ytd: 1250.00, currency_code: 'USD',
      interest_rate: 5.00, maturity_date: '2026-08-01', opened_date: '2025-08-01',
      contact_name: 'David Williams', contact_phone: '+12025555001', contact_email: 'david.williams@example.com',
      contact_address_line1: '555 Pine Road', contact_address_city: 'Peoria',
      contact_address_state: 'IL', contact_address_postal_code: '61602'
    }
  ];

  const acctCols = [
    'account_id','account_category','account_type','account_number','account_number_display',
    'status','nickname','product_name','description','currency_code','balance_type','line_of_business',
    'current_balance','available_balance','opening_day_balance','annual_percentage_yield','interest_ytd',
    'principal_balance','escrow_balance','original_principal','annual_percentage_rate',
    'next_payment_amount','next_payment_date','loan_term','maturity_date','pay_off_amount',
    'last_payment_date','last_payment_amount','credit_limit','current_value',
    'contact_name','contact_phone','contact_email','contact_address_line1',
    'contact_address_city','contact_address_state','contact_address_postal_code','contact_address_country',
    'interest_rate','opened_date'
  ];

  const insertAccount = db.prepare(`
    INSERT INTO accounts (${acctCols.join(',')})
    VALUES (${acctCols.map(c => '@' + c).join(',')})
  `);

  const defaults = {};
  for (const c of acctCols) defaults[c] = null;
  defaults.currency_code = 'USD';
  defaults.balance_type = 'ASSET';
  defaults.line_of_business = 'CONSUMER';
  defaults.contact_address_country = 'US';

  for (const a of accounts) {
    insertAccount.run({ ...defaults, ...a });
  }

  // ── Customer-Account Relationships ──
  const relationships = [
    { customer_id: 'cust-001', account_id: 'acct-checking-001', relationship: 'PRIMARY' },
    { customer_id: 'cust-001', account_id: 'acct-savings-001', relationship: 'PRIMARY' },
    { customer_id: 'cust-002', account_id: 'acct-checking-002', relationship: 'PRIMARY' },
    { customer_id: 'cust-002', account_id: 'acct-loan-001', relationship: 'PRIMARY' },
    { customer_id: 'cust-002', account_id: 'acct-loc-001', relationship: 'PRIMARY' },
    { customer_id: 'cust-003', account_id: 'acct-checking-003', relationship: 'PRIMARY' },
    { customer_id: 'cust-003', account_id: 'acct-loan-002', relationship: 'PRIMARY' },
    { customer_id: 'cust-004', account_id: 'acct-checking-004', relationship: 'PRIMARY' },
    { customer_id: 'cust-004', account_id: 'acct-savings-002', relationship: 'PRIMARY' },
    { customer_id: 'cust-005', account_id: 'acct-invest-001', relationship: 'PRIMARY' },
    { customer_id: 'cust-005', account_id: 'acct-cd-001', relationship: 'PRIMARY' },
    // Joint account: Jane is co-owner on John's checking
    { customer_id: 'cust-001', account_id: 'acct-checking-002', relationship: 'JOINT_OWNER' },
  ];

  const insertRel = db.prepare('INSERT INTO customer_accounts VALUES (@customer_id, @account_id, @relationship)');
  for (const r of relationships) insertRel.run(r);

  // ── Transactions ──
  const txns = [];

  // Jane's checking transactions
  const janeChecking = [
    { type: 'DIRECTDEPOSIT', amount: 3500.00, desc: 'Payroll - Acme Corp', date: '2025-10-01', status: 'POSTED', cat: 'Income' },
    { type: 'POSDEBIT', amount: -45.67, desc: 'Whole Foods Market #123', date: '2025-10-02', status: 'POSTED', cat: 'Groceries', payee: 'Whole Foods' },
    { type: 'POSDEBIT', amount: -12.50, desc: 'Starbucks #4521', date: '2025-10-02', status: 'POSTED', cat: 'Dining', payee: 'Starbucks' },
    { type: 'BILLPAYMENT', amount: -150.00, desc: 'Electric Company', date: '2025-10-03', status: 'POSTED', cat: 'Utilities', payee: 'Springfield Electric' },
    { type: 'TRANSFER', amount: -500.00, desc: 'Transfer to Savings', date: '2025-10-04', status: 'POSTED', cat: 'Transfer' },
    { type: 'POSDEBIT', amount: -89.99, desc: 'Target #2234', date: '2025-10-05', status: 'POSTED', cat: 'Shopping', payee: 'Target' },
    { type: 'ATMWITHDRAWAL', amount: -200.00, desc: 'ATM Withdrawal - Main St', date: '2025-10-06', status: 'POSTED', cat: 'Cash' },
    { type: 'POSDEBIT', amount: -32.15, desc: 'Shell Gas Station', date: '2025-10-07', status: 'POSTED', cat: 'Gas', payee: 'Shell' },
    { type: 'CHECK', amount: -750.00, desc: 'Check #1042', date: '2025-10-08', status: 'POSTED', cat: 'Rent', check: '1042' },
    { type: 'POSDEBIT', amount: -18.99, desc: 'Netflix Subscription', date: '2025-10-09', status: 'POSTED', cat: 'Entertainment', payee: 'Netflix' },
    { type: 'DIRECTDEPOSIT', amount: 3500.00, desc: 'Payroll - Acme Corp', date: '2025-10-15', status: 'POSTED', cat: 'Income' },
    { type: 'POSDEBIT', amount: -67.82, desc: 'Trader Joe\'s #445', date: '2025-10-16', status: 'POSTED', cat: 'Groceries', payee: 'Trader Joe\'s' },
    { type: 'FEE', amount: -25.00, desc: 'Monthly Service Fee', date: '2025-10-17', status: 'POSTED', cat: 'Fees' },
    { type: 'POSDEBIT', amount: -155.00, desc: 'Amazon.com', date: '2025-10-18', status: 'PENDING', cat: 'Shopping', payee: 'Amazon' },
    { type: 'INTEREST', amount: 0.45, desc: 'Interest Payment', date: '2025-10-20', status: 'POSTED', cat: 'Interest' },
  ];

  let balance = 5432.10;
  for (const t of janeChecking) {
    txns.push({
      transaction_id: `txn-${uuidv4().slice(0, 8)}`,
      account_id: 'acct-checking-001', transaction_type: t.type,
      amount: t.amount, description: t.desc, status: t.status,
      transaction_date: t.date, posted_date: t.status === 'POSTED' ? t.date : null,
      payee_name: t.payee || null, check_number: t.check || null,
      category: t.cat, running_balance: balance
    });
    balance += t.amount;
  }

  // John's checking
  const johnChecking = [
    { type: 'DIRECTDEPOSIT', amount: 5200.00, desc: 'Payroll - TechCo Inc', date: '2025-10-01', status: 'POSTED', cat: 'Income' },
    { type: 'BILLPAYMENT', amount: -2270.54, desc: 'Mortgage Payment', date: '2025-10-01', status: 'POSTED', cat: 'Housing', payee: 'Sandbox Bank Mortgage' },
    { type: 'POSDEBIT', amount: -125.00, desc: 'Costco Wholesale #332', date: '2025-10-03', status: 'POSTED', cat: 'Groceries', payee: 'Costco' },
    { type: 'POSDEBIT', amount: -55.00, desc: 'Gym Membership', date: '2025-10-05', status: 'POSTED', cat: 'Health', payee: 'Planet Fitness' },
    { type: 'POSDEBIT', amount: -42.30, desc: 'Walgreens Pharmacy', date: '2025-10-06', status: 'POSTED', cat: 'Health', payee: 'Walgreens' },
    { type: 'DIRECTDEPOSIT', amount: 5200.00, desc: 'Payroll - TechCo Inc', date: '2025-10-15', status: 'POSTED', cat: 'Income' },
    { type: 'POSDEBIT', amount: -200.00, desc: 'Best Buy #1102', date: '2025-10-17', status: 'POSTED', cat: 'Electronics', payee: 'Best Buy' },
    { type: 'TRANSFER', amount: -1000.00, desc: 'Transfer to Credit Card', date: '2025-10-18', status: 'POSTED', cat: 'Transfer' },
  ];

  balance = 12750.33;
  for (const t of johnChecking) {
    txns.push({
      transaction_id: `txn-${uuidv4().slice(0, 8)}`,
      account_id: 'acct-checking-002', transaction_type: t.type,
      amount: t.amount, description: t.desc, status: t.status,
      transaction_date: t.date, posted_date: t.date,
      payee_name: t.payee || null, check_number: null,
      category: t.cat, running_balance: balance
    });
    balance += t.amount;
  }

  // Robert's business checking
  const robertChecking = [
    { type: 'DEPOSIT', amount: 15000.00, desc: 'Customer Payment - Invoice #2045', date: '2025-10-01', status: 'POSTED', cat: 'Revenue' },
    { type: 'POSDEBIT', amount: -3200.00, desc: 'Supplier - BuildRight Materials', date: '2025-10-02', status: 'POSTED', cat: 'COGS', payee: 'BuildRight' },
    { type: 'BILLPAYMENT', amount: -2050.00, desc: 'SBA Loan Payment', date: '2025-10-15', status: 'POSTED', cat: 'Loan Payment' },
    { type: 'DEPOSIT', amount: 8500.00, desc: 'Customer Payment - Invoice #2046', date: '2025-10-16', status: 'POSTED', cat: 'Revenue' },
    { type: 'POSDEBIT', amount: -1500.00, desc: 'Employee Payroll', date: '2025-10-20', status: 'POSTED', cat: 'Payroll' },
    { type: 'POSDEBIT', amount: -450.00, desc: 'Office Supplies - Staples', date: '2025-10-21', status: 'POSTED', cat: 'Office', payee: 'Staples' },
  ];

  balance = 45200.00;
  for (const t of robertChecking) {
    txns.push({
      transaction_id: `txn-${uuidv4().slice(0, 8)}`,
      account_id: 'acct-checking-003', transaction_type: t.type,
      amount: t.amount, description: t.desc, status: t.status,
      transaction_date: t.date, posted_date: t.date,
      payee_name: t.payee || null, check_number: null,
      category: t.cat, running_balance: balance
    });
    balance += t.amount;
  }

  // Maria's checking
  const mariaChecking = [
    { type: 'DIRECTDEPOSIT', amount: 2800.00, desc: 'Payroll - City Hospital', date: '2025-10-01', status: 'POSTED', cat: 'Income' },
    { type: 'POSDEBIT', amount: -65.00, desc: 'Uber Eats', date: '2025-10-02', status: 'POSTED', cat: 'Dining', payee: 'Uber Eats' },
    { type: 'TRANSFER', amount: -300.00, desc: 'Transfer to Vacation Fund', date: '2025-10-05', status: 'POSTED', cat: 'Transfer' },
    { type: 'POSDEBIT', amount: -120.00, desc: 'Zara', date: '2025-10-08', status: 'POSTED', cat: 'Shopping', payee: 'Zara' },
    { type: 'DIRECTDEPOSIT', amount: 2800.00, desc: 'Payroll - City Hospital', date: '2025-10-15', status: 'POSTED', cat: 'Income' },
    { type: 'BILLPAYMENT', amount: -85.00, desc: 'Internet - Comcast', date: '2025-10-16', status: 'POSTED', cat: 'Utilities', payee: 'Comcast' },
  ];

  balance = 3200.50;
  for (const t of mariaChecking) {
    txns.push({
      transaction_id: `txn-${uuidv4().slice(0, 8)}`,
      account_id: 'acct-checking-004', transaction_type: t.type,
      amount: t.amount, description: t.desc, status: t.status,
      transaction_date: t.date, posted_date: t.date,
      payee_name: t.payee || null, check_number: null,
      category: t.cat, running_balance: balance
    });
    balance += t.amount;
  }

  // Credit card transactions for John
  const ccTxns = [
    { type: 'POSDEBIT', amount: -250.00, desc: 'Delta Airlines', date: '2025-10-01', status: 'POSTED', cat: 'Travel', payee: 'Delta Airlines' },
    { type: 'POSDEBIT', amount: -85.00, desc: 'Marriott Hotel', date: '2025-10-02', status: 'POSTED', cat: 'Travel', payee: 'Marriott' },
    { type: 'POSDEBIT', amount: -45.00, desc: 'Uber Rides', date: '2025-10-03', status: 'POSTED', cat: 'Transport', payee: 'Uber' },
    { type: 'POSCREDIT', amount: 1000.00, desc: 'Payment - Thank You', date: '2025-10-18', status: 'POSTED', cat: 'Payment' },
    { type: 'POSDEBIT', amount: -120.75, desc: 'Amazon.com', date: '2025-10-19', status: 'PENDING', cat: 'Shopping', payee: 'Amazon' },
    { type: 'INTEREST', amount: -28.50, desc: 'Interest Charge', date: '2025-10-20', status: 'POSTED', cat: 'Interest' },
  ];

  balance = 1850.75;
  for (const t of ccTxns) {
    txns.push({
      transaction_id: `txn-${uuidv4().slice(0, 8)}`,
      account_id: 'acct-loc-001', transaction_type: t.type,
      amount: t.amount, description: t.desc, status: t.status,
      transaction_date: t.date, posted_date: t.status === 'POSTED' ? t.date : null,
      payee_name: t.payee || null, check_number: null,
      category: t.cat, running_balance: balance
    });
    balance += t.amount;
  }

  const insertTxn = db.prepare(`
    INSERT INTO transactions (transaction_id, account_id, transaction_type, amount, description,
      status, transaction_date, posted_date, payee_name, check_number, category, running_balance, currency_code)
    VALUES (@transaction_id, @account_id, @transaction_type, @amount, @description,
      @status, @transaction_date, @posted_date, @payee_name, @check_number, @category, @running_balance, 'USD')
  `);
  for (const t of txns) insertTxn.run(t);

  // ── Statements ──
  const stmts = [
    { statement_id: 'stmt-001', account_id: 'acct-checking-001', statement_date: '2025-09-30', description: 'September 2025 Statement', start_date: '2025-09-01', end_date: '2025-09-30', opening_balance: 4800.00, closing_balance: 5100.00 },
    { statement_id: 'stmt-002', account_id: 'acct-checking-001', statement_date: '2025-08-31', description: 'August 2025 Statement', start_date: '2025-08-01', end_date: '2025-08-31', opening_balance: 4500.00, closing_balance: 4800.00 },
    { statement_id: 'stmt-003', account_id: 'acct-savings-001', statement_date: '2025-09-30', description: 'September 2025 Statement', start_date: '2025-09-01', end_date: '2025-09-30', opening_balance: 24500.00, closing_balance: 24800.00 },
    { statement_id: 'stmt-004', account_id: 'acct-checking-002', statement_date: '2025-09-30', description: 'September 2025 Statement', start_date: '2025-09-01', end_date: '2025-09-30', opening_balance: 12000.00, closing_balance: 12600.00 },
    { statement_id: 'stmt-005', account_id: 'acct-loc-001', statement_date: '2025-09-30', description: 'September 2025 Statement', start_date: '2025-09-01', end_date: '2025-09-30', opening_balance: 2100.00, closing_balance: 1850.75 },
    { statement_id: 'stmt-006', account_id: 'acct-checking-003', statement_date: '2025-09-30', description: 'September 2025 Statement', start_date: '2025-09-01', end_date: '2025-09-30', opening_balance: 40000.00, closing_balance: 43500.00 },
    { statement_id: 'stmt-007', account_id: 'acct-checking-004', statement_date: '2025-09-30', description: 'September 2025 Statement', start_date: '2025-09-01', end_date: '2025-09-30', opening_balance: 2800.00, closing_balance: 3100.00 },
  ];

  const insertStmt = db.prepare(`
    INSERT INTO statements (statement_id, account_id, statement_date, description, status, start_date, end_date, opening_balance, closing_balance)
    VALUES (@statement_id, @account_id, @statement_date, @description, 'AVAILABLE', @start_date, @end_date, @opening_balance, @closing_balance)
  `);
  for (const s of stmts) insertStmt.run(s);

  // ── Payment Networks ──
  const pnets = [
    { payment_network_id: 'pn-001', account_id: 'acct-checking-001', bank_id: '071000013', bank_id_type: 'ROUTING_TRANSIT', identifier: '****4567', identifier_type: 'ACCOUNT_NUMBER', type: 'US_ACH' },
    { payment_network_id: 'pn-002', account_id: 'acct-checking-002', bank_id: '071000013', bank_id_type: 'ROUTING_TRANSIT', identifier: '****7890', identifier_type: 'ACCOUNT_NUMBER', type: 'US_ACH' },
    { payment_network_id: 'pn-003', account_id: 'acct-checking-003', bank_id: '071000013', bank_id_type: 'ROUTING_TRANSIT', identifier: '****5566', identifier_type: 'ACCOUNT_NUMBER', type: 'US_ACH' },
    { payment_network_id: 'pn-004', account_id: 'acct-checking-004', bank_id: '071000013', bank_id_type: 'ROUTING_TRANSIT', identifier: '****9900', identifier_type: 'ACCOUNT_NUMBER', type: 'US_ACH' },
    { payment_network_id: 'pn-005', account_id: 'acct-checking-001', bank_id: '071000013', bank_id_type: 'ROUTING_TRANSIT', identifier: '****4567', identifier_type: 'ACCOUNT_NUMBER', type: 'US_WIRE' },
  ];

  const insertPN = db.prepare(`
    INSERT INTO payment_networks (payment_network_id, account_id, bank_id, bank_id_type, identifier, identifier_type, status, type)
    VALUES (@payment_network_id, @account_id, @bank_id, @bank_id_type, @identifier, @identifier_type, 'ACTIVE', @type)
  `);
  for (const p of pnets) insertPN.run(p);

  // ── Payees ──
  const payees = [
    { payee_id: 'payee-001', display_name: 'Springfield Electric', name: 'Springfield Electric Co.', address_line1: '100 Power Ave', address_city: 'Springfield', address_state: 'IL', address_postal_code: '62701', phone: '+12175551000' },
    { payee_id: 'payee-002', display_name: 'Comcast Internet', name: 'Comcast Cable Communications', address_line1: '200 Cable Way', address_city: 'Chicago', address_state: 'IL', address_postal_code: '60601', phone: '+18005551234' },
    { payee_id: 'payee-003', display_name: 'State Farm Insurance', name: 'State Farm Insurance Co.', address_line1: '300 Insurance Blvd', address_city: 'Bloomington', address_state: 'IL', address_postal_code: '61701', phone: '+18005554321' },
    { payee_id: 'payee-004', display_name: 'BuildRight Materials', name: 'BuildRight Materials Inc.', address_line1: '400 Industrial Park', address_city: 'Springfield', address_state: 'IL', address_postal_code: '62703', phone: '+12175552000' },
  ];

  const insertPayee = db.prepare(`
    INSERT INTO payees (payee_id, status, display_name, name, address_line1, address_city, address_state, address_postal_code, phone)
    VALUES (@payee_id, 'ACTIVE', @display_name, @name, @address_line1, @address_city, @address_state, @address_postal_code, @phone)
  `);
  for (const p of payees) insertPayee.run(p);

  // ── Payments ──
  const payments = [
    { payment_id: 'pay-001', from_account_id: 'acct-checking-001', to_payee_id: 'payee-001', amount: 150.00, description: 'Electric bill - November', status: 'SCHEDULED', due_date: '2025-11-03' },
    { payment_id: 'pay-002', from_account_id: 'acct-checking-004', to_payee_id: 'payee-002', amount: 85.00, description: 'Internet - November', status: 'SCHEDULED', due_date: '2025-11-16' },
    { payment_id: 'pay-003', from_account_id: 'acct-checking-001', to_payee_id: 'payee-003', amount: 125.00, description: 'Auto Insurance', status: 'PROCESSED', due_date: '2025-10-15', processed_timestamp: '2025-10-15T10:00:00Z' },
  ];

  const insertPay = db.prepare(`
    INSERT INTO payments (payment_id, from_account_id, to_payee_id, amount, description, status, due_date, processed_timestamp)
    VALUES (@payment_id, @from_account_id, @to_payee_id, @amount, @description, @status, @due_date, @processed_timestamp)
  `);
  for (const p of payments) insertPay.run({ processed_timestamp: null, ...p });

  // ── Recurring Payments ──
  const recPayments = [
    { recurring_payment_id: 'rpay-001', from_account_id: 'acct-checking-001', to_payee_id: 'payee-001', amount: 150.00, description: 'Monthly Electric', frequency: 'MONTHLY', duration_type: 'NOEND', next_payment_date: '2025-12-03' },
    { recurring_payment_id: 'rpay-002', from_account_id: 'acct-checking-004', to_payee_id: 'payee-002', amount: 85.00, description: 'Monthly Internet', frequency: 'MONTHLY', duration_type: 'NOEND', next_payment_date: '2025-12-16' },
  ];

  const insertRecPay = db.prepare(`
    INSERT INTO recurring_payments (recurring_payment_id, from_account_id, to_payee_id, amount, description, status, frequency, duration_type, next_payment_date)
    VALUES (@recurring_payment_id, @from_account_id, @to_payee_id, @amount, @description, 'SCHEDULED', @frequency, @duration_type, @next_payment_date)
  `);
  for (const r of recPayments) insertRecPay.run(r);

  // ── Transfers ──
  const transfers = [
    { transfer_id: 'xfer-001', from_account_id: 'acct-checking-001', to_account_id: 'acct-savings-001', amount: 500.00, memo: 'Monthly savings', status: 'PROCESSED', transfer_date: '2025-10-04', processed_timestamp: '2025-10-04T08:00:00Z' },
    { transfer_id: 'xfer-002', from_account_id: 'acct-checking-004', to_account_id: 'acct-savings-002', amount: 300.00, memo: 'Vacation fund', status: 'PROCESSED', transfer_date: '2025-10-05', processed_timestamp: '2025-10-05T09:00:00Z' },
  ];

  const insertXfer = db.prepare(`
    INSERT INTO transfers (transfer_id, from_account_id, to_account_id, amount, memo, status, transfer_date, processed_timestamp)
    VALUES (@transfer_id, @from_account_id, @to_account_id, @amount, @memo, @status, @transfer_date, @processed_timestamp)
  `);
  for (const x of transfers) insertXfer.run(x);

  // ── Reward Programs ──
  db.prepare(`INSERT INTO reward_programs (reward_program_id, program_name, program_url) VALUES (?, ?, ?)`)
    .run('rp-001', 'Sandbox Cashback Rewards', 'https://sandbox-bank.example.com/rewards');

  db.prepare(`INSERT INTO reward_memberships (membership_id, reward_program_id, member_number, member_tier, account_id, customer_id, reward_balance, reward_type) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
    .run('rm-001', 'rp-001', 'RWD-5678', 'GOLD', 'acct-loc-001', 'cust-002', 12500, 'POINTS');

  // ── Holdings (David's investment account) ──
  const holdings = [
    { holding_id: 'hold-001', account_id: 'acct-invest-001', holding_name: 'Apple Inc.', holding_type: 'STOCK', symbol: 'AAPL', quantity: 150, current_unit_price: 235.50, market_value: 35325.00, purchase_price: 145.00, original_purchase_date: '2020-03-15', position_type: 'LONG' },
    { holding_id: 'hold-002', account_id: 'acct-invest-001', holding_name: 'Vanguard S&P 500 ETF', holding_type: 'MUTUALFUND', symbol: 'VOO', quantity: 100, current_unit_price: 520.00, market_value: 52000.00, purchase_price: 350.00, original_purchase_date: '2018-06-20', position_type: 'LONG' },
    { holding_id: 'hold-003', account_id: 'acct-invest-001', holding_name: 'Microsoft Corporation', holding_type: 'STOCK', symbol: 'MSFT', quantity: 80, current_unit_price: 445.00, market_value: 35600.00, purchase_price: 280.00, original_purchase_date: '2019-11-10', position_type: 'LONG' },
    { holding_id: 'hold-004', account_id: 'acct-invest-001', holding_name: 'iShares Core US Aggregate Bond', holding_type: 'BOND', symbol: 'AGG', quantity: 200, current_unit_price: 98.50, market_value: 19700.00, purchase_price: 105.00, original_purchase_date: '2021-01-05', position_type: 'LONG' },
    { holding_id: 'hold-005', account_id: 'acct-invest-001', holding_name: 'Cash & Equivalents', holding_type: 'SWEEP', symbol: null, quantity: 1, current_unit_price: 9715.00, market_value: 9715.00, purchase_price: 9715.00, original_purchase_date: null, position_type: 'LONG' },
  ];

  const insertHolding = db.prepare(`
    INSERT INTO holdings (holding_id, account_id, holding_name, holding_type, symbol, quantity, current_unit_price, market_value, purchase_price, original_purchase_date, position_type)
    VALUES (@holding_id, @account_id, @holding_name, @holding_type, @symbol, @quantity, @current_unit_price, @market_value, @purchase_price, @original_purchase_date, @position_type)
  `);
  for (const h of holdings) insertHolding.run(h);

  console.log('Seed complete!');
  console.log(`  ${customers.length} customers`);
  console.log(`  ${accounts.length} accounts`);
  console.log(`  ${txns.length} transactions`);
  console.log(`  ${stmts.length} statements`);
  console.log(`  ${pnets.length} payment networks`);
  console.log(`  ${payees.length} payees`);
  console.log(`  ${payments.length} payments`);
  console.log(`  ${recPayments.length} recurring payments`);
  console.log(`  ${transfers.length} transfers`);
  console.log(`  ${holdings.length} holdings`);
}

seed();
