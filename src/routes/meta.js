const express = require('express');
const router = express.Router();

// GET /availability
router.get('/availability', (req, res) => {
  res.json({
    status: 'ALIVE',
    description: 'FDX Sandbox Bank API is operational',
    plannedAvailability: []
  });
});

// GET /capability
router.get('/capability', (req, res) => {
  res.json({
    fdxVersions: ['6.5'],
    allowedConnections: 1000,
    activeConnections: 1,
    messageFormat: 'JSON',
    operations: [
      { id: 'searchForAccounts', availability: 'ALIVE', fdxVersions: ['6.5'] },
      { id: 'getAccount', availability: 'ALIVE', fdxVersions: ['6.5'] },
      { id: 'getAccountContact', availability: 'ALIVE', fdxVersions: ['6.5'] },
      { id: 'getAccountPaymentNetworks', availability: 'ALIVE', fdxVersions: ['6.5'] },
      { id: 'getAccountPaymentNetwork', availability: 'ALIVE', fdxVersions: ['6.5'] },
      { id: 'searchForAccountStatements', availability: 'ALIVE', fdxVersions: ['6.5'] },
      { id: 'getAccountStatement', availability: 'ALIVE', fdxVersions: ['6.5'] },
      { id: 'searchForAccountTransactions', availability: 'ALIVE', fdxVersions: ['6.5'] },
      { id: 'getCustomers', availability: 'ALIVE', fdxVersions: ['6.5'] },
      { id: 'getCustomerInfo', availability: 'ALIVE', fdxVersions: ['6.5'] },
      { id: 'getCustomer', availability: 'ALIVE', fdxVersions: ['6.5'] },
      { id: 'searchForPayees', availability: 'ALIVE', fdxVersions: ['6.5'] },
      { id: 'createPayee', availability: 'ALIVE', fdxVersions: ['6.5'] },
      { id: 'getPayee', availability: 'ALIVE', fdxVersions: ['6.5'] },
      { id: 'updatePayee', availability: 'ALIVE', fdxVersions: ['6.5'] },
      { id: 'deletePayee', availability: 'ALIVE', fdxVersions: ['6.5'] },
      { id: 'searchForPayments', availability: 'ALIVE', fdxVersions: ['6.5'] },
      { id: 'schedulePayment', availability: 'ALIVE', fdxVersions: ['6.5'] },
      { id: 'getPayment', availability: 'ALIVE', fdxVersions: ['6.5'] },
      { id: 'updatePayment', availability: 'ALIVE', fdxVersions: ['6.5'] },
      { id: 'cancelPayment', availability: 'ALIVE', fdxVersions: ['6.5'] },
      { id: 'searchForRecurringPayments', availability: 'ALIVE', fdxVersions: ['6.5'] },
      { id: 'scheduleRecurringPayment', availability: 'ALIVE', fdxVersions: ['6.5'] },
      { id: 'getRecurringPayment', availability: 'ALIVE', fdxVersions: ['6.5'] },
      { id: 'updateRecurringPayment', availability: 'ALIVE', fdxVersions: ['6.5'] },
      { id: 'cancelRecurringPayment', availability: 'ALIVE', fdxVersions: ['6.5'] },
      { id: 'searchForTransfers', availability: 'ALIVE', fdxVersions: ['6.5'] },
      { id: 'requestAccountTransfer', availability: 'ALIVE', fdxVersions: ['6.5'] },
      { id: 'getTransfer', availability: 'ALIVE', fdxVersions: ['6.5'] },
      { id: 'updateAccountTransfer', availability: 'ALIVE', fdxVersions: ['6.5'] },
      { id: 'cancelTransfer', availability: 'ALIVE', fdxVersions: ['6.5'] },
      { id: 'createNotificationSubscription', availability: 'ALIVE', fdxVersions: ['6.5'] },
      { id: 'getNotificationSubscription', availability: 'ALIVE', fdxVersions: ['6.5'] },
      { id: 'deleteNotificationSubscription', availability: 'ALIVE', fdxVersions: ['6.5'] },
      { id: 'publishNotification', availability: 'ALIVE', fdxVersions: ['6.5'] },
      { id: 'getNotifications', availability: 'ALIVE', fdxVersions: ['6.5'] },
      { id: 'searchRewardPrograms', availability: 'ALIVE', fdxVersions: ['6.5'] },
      { id: 'getRewardProgram', availability: 'ALIVE', fdxVersions: ['6.5'] },
      { id: 'getRewardProgramCategories', availability: 'ALIVE', fdxVersions: ['6.5'] },
      { id: 'getAvailability', availability: 'ALIVE', fdxVersions: ['6.5'] },
      { id: 'getCapability', availability: 'ALIVE', fdxVersions: ['6.5'] }
    ]
  });
});

// GET /certification-metrics
router.get('/certification-metrics', (req, res) => {
  const now = new Date().toISOString();
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  res.json({
    certificationMetrics: [
      {
        metricsName: 'Overall API Performance',
        operationIds: ['searchForAccounts', 'getAccount', 'searchForAccountTransactions'],
        reportStartTimestamp: weekAgo,
        reportEndTimestamp: now,
        responseTimeAverage: 45,
        averageUpTime: 99.99,
        reportTimestamp: now
      }
    ]
  });
});

module.exports = router;
