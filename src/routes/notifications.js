const express = require('express');
const router = express.Router();
const { getDb } = require('../db/database');
const { v4: uuidv4 } = require('uuid');
const { parsePagination, buildPage } = require('../middleware/pagination');

// ════════════════════════════════════════
//  NOTIFICATION SUBSCRIPTIONS
// ════════════════════════════════════════

function formatSubscription(row) {
  return {
    subscriptionId: row.subscription_id,
    type: row.type,
    category: row.category,
    callbackUrl: row.callback_url,
    subscriber: {
      name: row.subscriber_name,
      type: row.subscriber_type
    },
    effectiveDate: row.effective_date,
    links: {
      self: { href: `/fdx/v6/notification-subscriptions/${row.subscription_id}` }
    }
  };
}

router.post('/notification-subscriptions', (req, res) => {
  const db = getDb();
  const b = req.body;
  const id = `nsub-${uuidv4().slice(0, 8)}`;
  const sub = b.subscriber || {};
  db.prepare(`INSERT INTO notification_subscriptions (subscription_id, type, category, callback_url, subscriber_name, subscriber_type, effective_date)
    VALUES (?, ?, ?, ?, ?, ?, ?)`).run(
    id, b.type, b.category, b.callbackUrl, sub.name, sub.type, b.effectiveDate
  );
  const row = db.prepare('SELECT * FROM notification_subscriptions WHERE subscription_id = ?').get(id);
  res.status(201).json(formatSubscription(row));
});

router.get('/notification-subscriptions/:subscriptionId', (req, res) => {
  const db = getDb();
  const row = db.prepare('SELECT * FROM notification_subscriptions WHERE subscription_id = ?').get(req.params.subscriptionId);
  if (!row) return res.status(404).json({ code: '708', message: 'Subscription not found' });
  res.json(formatSubscription(row));
});

router.delete('/notification-subscriptions/:subscriptionId', (req, res) => {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM notification_subscriptions WHERE subscription_id = ?').get(req.params.subscriptionId);
  if (!existing) return res.status(404).json({ code: '708', message: 'Subscription not found' });
  db.prepare('DELETE FROM notification_subscriptions WHERE subscription_id = ?').run(req.params.subscriptionId);
  res.status(204).end();
});

// ════════════════════════════════════════
//  NOTIFICATIONS
// ════════════════════════════════════════

function formatNotification(row) {
  return {
    notificationId: row.notification_id,
    type: row.type,
    category: row.category,
    severity: row.severity,
    priority: row.priority,
    sentOn: row.sent_on,
    publisher: { name: row.publisher_name },
    subscriber: { name: row.subscriber_name },
    notificationPayload: {
      id: row.payload_id,
      idType: row.payload_id_type,
      event: row.payload_event
    },
    url: row.url
  };
}

router.post('/notifications', (req, res) => {
  const db = getDb();
  const b = req.body;
  const id = b.notificationId || `notif-${uuidv4().slice(0, 8)}`;
  const payload = b.notificationPayload || {};
  const pub = b.publisher || {};
  const sub = b.subscriber || {};
  db.prepare(`INSERT INTO notifications (notification_id, type, category, severity, priority, sent_on, publisher_name, subscriber_name, payload_id, payload_id_type, payload_event, url)
    VALUES (?, ?, ?, ?, ?, datetime('now'), ?, ?, ?, ?, ?, ?)`).run(
    id, b.type, b.category, b.severity || 'INFO', b.priority || 'MEDIUM',
    pub.name, sub.name, payload.id, payload.idType, payload.event, b.url
  );
  res.status(204).end();
});

router.get('/notifications', (req, res) => {
  const db = getDb();
  const { offset, limit } = parsePagination(req);
  const total = db.prepare('SELECT COUNT(*) as total FROM notifications').get().total;
  const rows = db.prepare('SELECT * FROM notifications ORDER BY created_at DESC LIMIT ? OFFSET ?').all(limit, offset);
  const { page, links } = buildPage(total, offset, limit, '/fdx/v6/notifications');
  res.json({ notifications: rows.map(formatNotification), page, links });
});

module.exports = router;
