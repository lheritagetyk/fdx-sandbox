const express = require('express');
const router = express.Router();
const { getDb } = require('../db/database');
const { parsePagination, buildPage } = require('../middleware/pagination');

function formatRewardProgram(row, memberships) {
  return {
    rewardProgramId: row.reward_program_id,
    programName: row.program_name,
    programUrl: row.program_url,
    memberships: memberships.map(m => ({
      memberId: m.membership_id,
      memberNumber: m.member_number,
      memberTier: m.member_tier,
      accountId: m.account_id,
      customerId: m.customer_id,
      balances: [{
        rewardType: m.reward_type,
        balance: m.reward_balance
      }]
    })),
    links: {
      self: { href: `/fdx/v6/reward-programs/${row.reward_program_id}` },
      categories: { href: `/fdx/v6/reward-programs/${row.reward_program_id}/categories` }
    }
  };
}

// Helper: get memberships scoped to the authenticated customer
function getMemberships(programId, customerId) {
  const db = getDb();
  if (customerId) {
    return db.prepare('SELECT * FROM reward_memberships WHERE reward_program_id = ? AND customer_id = ?')
      .all(programId, customerId);
  }
  return db.prepare('SELECT * FROM reward_memberships WHERE reward_program_id = ?')
    .all(programId);
}

// GET /reward-programs
router.get('/', (req, res) => {
  const db = getDb();
  const { offset, limit } = parsePagination(req);
  const total = db.prepare('SELECT COUNT(*) as total FROM reward_programs').get().total;
  const rows = db.prepare('SELECT * FROM reward_programs ORDER BY reward_program_id LIMIT ? OFFSET ?').all(limit, offset);

  const programs = rows.map(row => {
    const memberships = getMemberships(row.reward_program_id, req.customerId);
    return formatRewardProgram(row, memberships);
  });

  const { page, links } = buildPage(total, offset, limit, '/fdx/v6/reward-programs');
  res.json({ rewardPrograms: programs, page, links });
});

// GET /reward-programs/:rewardProgramId
router.get('/:rewardProgramId', (req, res) => {
  const db = getDb();
  const row = db.prepare('SELECT * FROM reward_programs WHERE reward_program_id = ?').get(req.params.rewardProgramId);
  if (!row) return res.status(404).json({ code: '709', message: 'Reward program not found' });

  const memberships = getMemberships(row.reward_program_id, req.customerId);
  res.json(formatRewardProgram(row, memberships));
});

// GET /reward-programs/:rewardProgramId/categories
router.get('/:rewardProgramId/categories', (req, res) => {
  const db = getDb();
  const row = db.prepare('SELECT * FROM reward_programs WHERE reward_program_id = ?').get(req.params.rewardProgramId);
  if (!row) return res.status(404).json({ code: '709', message: 'Reward program not found' });

  // Sandbox: return some hardcoded categories
  res.json({
    categories: [
      { categoryId: 'cat-travel', categoryName: 'Travel', description: 'Airline, hotel, and car rental purchases' },
      { categoryId: 'cat-dining', categoryName: 'Dining', description: 'Restaurant and food delivery purchases' },
      { categoryId: 'cat-gas', categoryName: 'Gas', description: 'Gas station purchases' },
      { categoryId: 'cat-grocery', categoryName: 'Grocery', description: 'Supermarket and grocery purchases' },
      { categoryId: 'cat-other', categoryName: 'Everything Else', description: 'All other purchases' }
    ],
    links: {
      self: { href: `/fdx/v6/reward-programs/${req.params.rewardProgramId}/categories` }
    }
  });
});

module.exports = router;
