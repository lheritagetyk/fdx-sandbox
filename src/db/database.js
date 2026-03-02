const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, '..', '..', 'data', 'fdx-sandbox.db');

let db;

function getDb() {
  if (!db) {
    const fs = require('fs');
    const dir = path.dirname(DB_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
  }
  return db;
}

function initializeSchema() {
  const db = getDb();

  db.exec(`
    -- Customers
    CREATE TABLE IF NOT EXISTS customers (
      customer_id TEXT PRIMARY KEY,
      type TEXT NOT NULL DEFAULT 'CONSUMER',
      name_first TEXT,
      name_middle TEXT,
      name_last TEXT,
      name_prefix TEXT,
      name_suffix TEXT,
      business_name TEXT,
      date_of_birth TEXT,
      tax_id TEXT,
      tax_id_type TEXT DEFAULT 'SSN',
      email TEXT,
      phone_primary TEXT,
      phone_mobile TEXT,
      address_line1 TEXT,
      address_line2 TEXT,
      address_city TEXT,
      address_state TEXT,
      address_postal_code TEXT,
      address_country TEXT DEFAULT 'US',
      customer_start_date TEXT,
      last_activity_date TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    -- Accounts
    CREATE TABLE IF NOT EXISTS accounts (
      account_id TEXT PRIMARY KEY,
      account_category TEXT NOT NULL DEFAULT 'DEPOSIT_ACCOUNT',
      account_type TEXT NOT NULL,
      account_number TEXT,
      account_number_display TEXT,
      status TEXT NOT NULL DEFAULT 'OPEN',
      nickname TEXT,
      description TEXT,
      currency_code TEXT DEFAULT 'USD',
      balance_type TEXT DEFAULT 'ASSET',
      line_of_business TEXT DEFAULT 'CONSUMER',
      product_name TEXT,
      -- Deposit account fields
      current_balance REAL,
      available_balance REAL,
      opening_day_balance REAL,
      annual_percentage_yield REAL,
      interest_ytd REAL,
      -- Loan account fields
      principal_balance REAL,
      escrow_balance REAL,
      original_principal REAL,
      annual_percentage_rate REAL,
      next_payment_amount REAL,
      next_payment_date TEXT,
      loan_term INTEGER,
      maturity_date TEXT,
      pay_off_amount REAL,
      last_payment_date TEXT,
      last_payment_amount REAL,
      -- Line of credit fields
      credit_limit REAL,
      -- Investment account fields
      current_value REAL,
      -- Contact info for account
      contact_name TEXT,
      contact_phone TEXT,
      contact_email TEXT,
      contact_address_line1 TEXT,
      contact_address_city TEXT,
      contact_address_state TEXT,
      contact_address_postal_code TEXT,
      contact_address_country TEXT DEFAULT 'US',
      interest_rate REAL,
      opened_date TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    -- Customer to Account relationships
    CREATE TABLE IF NOT EXISTS customer_accounts (
      customer_id TEXT NOT NULL,
      account_id TEXT NOT NULL,
      relationship TEXT NOT NULL DEFAULT 'PRIMARY',
      PRIMARY KEY (customer_id, account_id),
      FOREIGN KEY (customer_id) REFERENCES customers(customer_id),
      FOREIGN KEY (account_id) REFERENCES accounts(account_id)
    );

    -- Transactions
    CREATE TABLE IF NOT EXISTS transactions (
      transaction_id TEXT PRIMARY KEY,
      account_id TEXT NOT NULL,
      transaction_type TEXT NOT NULL,
      transaction_category TEXT,
      amount REAL NOT NULL,
      currency_code TEXT DEFAULT 'USD',
      description TEXT,
      memo TEXT,
      status TEXT NOT NULL DEFAULT 'POSTED',
      transaction_date TEXT NOT NULL,
      posted_date TEXT,
      payee_name TEXT,
      check_number TEXT,
      reference_id TEXT,
      category TEXT,
      sub_category TEXT,
      running_balance REAL,
      foreign_amount REAL,
      foreign_currency TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_transactions_account ON transactions(account_id);
    CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(transaction_date);

    -- Statements
    CREATE TABLE IF NOT EXISTS statements (
      statement_id TEXT PRIMARY KEY,
      account_id TEXT NOT NULL,
      statement_date TEXT NOT NULL,
      description TEXT,
      status TEXT DEFAULT 'AVAILABLE',
      start_date TEXT,
      end_date TEXT,
      opening_balance REAL,
      closing_balance REAL,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (account_id) REFERENCES accounts(account_id)
    );

    -- Payment Networks
    CREATE TABLE IF NOT EXISTS payment_networks (
      payment_network_id TEXT PRIMARY KEY,
      account_id TEXT NOT NULL,
      bank_id TEXT,
      bank_id_type TEXT DEFAULT 'ROUTING_TRANSIT',
      identifier TEXT,
      identifier_type TEXT DEFAULT 'ACCOUNT_NUMBER',
      status TEXT DEFAULT 'ACTIVE',
      type TEXT DEFAULT 'US_ACH',
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (account_id) REFERENCES accounts(account_id)
    );

    -- Payees (money movement)
    CREATE TABLE IF NOT EXISTS payees (
      payee_id TEXT PRIMARY KEY,
      status TEXT DEFAULT 'ACTIVE',
      display_name TEXT,
      name TEXT,
      address_line1 TEXT,
      address_city TEXT,
      address_state TEXT,
      address_postal_code TEXT,
      address_country TEXT DEFAULT 'US',
      phone TEXT,
      merchant_account_id TEXT,
      expires_timestamp TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    -- Payments
    CREATE TABLE IF NOT EXISTS payments (
      payment_id TEXT PRIMARY KEY,
      from_account_id TEXT,
      to_payee_id TEXT,
      amount REAL NOT NULL,
      currency_code TEXT DEFAULT 'USD',
      description TEXT,
      status TEXT DEFAULT 'SCHEDULED',
      due_date TEXT,
      scheduled_timestamp TEXT,
      processed_timestamp TEXT,
      cancelled_timestamp TEXT,
      failed_timestamp TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    -- Recurring Payments
    CREATE TABLE IF NOT EXISTS recurring_payments (
      recurring_payment_id TEXT PRIMARY KEY,
      from_account_id TEXT,
      to_payee_id TEXT,
      amount REAL NOT NULL,
      currency_code TEXT DEFAULT 'USD',
      description TEXT,
      status TEXT DEFAULT 'SCHEDULED',
      frequency TEXT DEFAULT 'MONTHLY',
      duration_type TEXT DEFAULT 'NOEND',
      number_of_times INTEGER,
      end_date TEXT,
      next_payment_date TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    -- Transfers
    CREATE TABLE IF NOT EXISTS transfers (
      transfer_id TEXT PRIMARY KEY,
      from_account_id TEXT NOT NULL,
      to_account_id TEXT NOT NULL,
      amount REAL NOT NULL,
      currency_code TEXT DEFAULT 'USD',
      memo TEXT,
      status TEXT DEFAULT 'SCHEDULED',
      transfer_date TEXT,
      scheduled_timestamp TEXT,
      processed_timestamp TEXT,
      cancelled_timestamp TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    -- Notification Subscriptions
    CREATE TABLE IF NOT EXISTS notification_subscriptions (
      subscription_id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      category TEXT,
      callback_url TEXT NOT NULL,
      subscriber_name TEXT,
      subscriber_type TEXT,
      effective_date TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    -- Notifications
    CREATE TABLE IF NOT EXISTS notifications (
      notification_id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      category TEXT,
      severity TEXT DEFAULT 'INFO',
      priority TEXT DEFAULT 'MEDIUM',
      sent_on TEXT,
      publisher_name TEXT,
      subscriber_name TEXT,
      payload_id TEXT,
      payload_id_type TEXT,
      payload_event TEXT,
      url TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    -- Reward Programs
    CREATE TABLE IF NOT EXISTS reward_programs (
      reward_program_id TEXT PRIMARY KEY,
      program_name TEXT NOT NULL,
      program_url TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    -- Reward Memberships
    CREATE TABLE IF NOT EXISTS reward_memberships (
      membership_id TEXT PRIMARY KEY,
      reward_program_id TEXT NOT NULL,
      member_number TEXT,
      member_tier TEXT,
      account_id TEXT,
      customer_id TEXT,
      reward_balance REAL DEFAULT 0,
      reward_type TEXT DEFAULT 'POINTS',
      FOREIGN KEY (reward_program_id) REFERENCES reward_programs(reward_program_id)
    );

    -- Holdings (investment accounts)
    CREATE TABLE IF NOT EXISTS holdings (
      holding_id TEXT PRIMARY KEY,
      account_id TEXT NOT NULL,
      holding_name TEXT,
      holding_type TEXT,
      symbol TEXT,
      quantity REAL,
      current_unit_price REAL,
      market_value REAL,
      purchase_price REAL,
      original_purchase_date TEXT,
      position_type TEXT DEFAULT 'LONG',
      currency_code TEXT DEFAULT 'USD',
      FOREIGN KEY (account_id) REFERENCES accounts(account_id)
    );
  `);

  return db;
}

module.exports = { getDb, initializeSchema };
