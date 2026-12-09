// GET /api/badges/:childId - every badge, flagged earned/locked for this child
import { Router } from 'express';
import { query } from '../db.js';
import { asyncHandler } from '../errors.js';
import { requireAuth } from '../middleware/auth.js';
import { requireChildAccess } from '../services/access.js';

const router = Router();
router.use(requireAuth);

router.get(
  '/:childId',
  asyncHandler(async (req, res) => {
    const child = await requireChildAccess(req.user, req.params.childId);
    const { rows } = await query(
      `SELECT b.id, b.name, b.description, b.icon, b.criteria, cb.earned_at,
              (cb.child_id IS NOT NULL) AS earned
         FROM badges b
         LEFT JOIN child_badges cb ON cb.badge_id = b.id AND cb.child_id = $1
        ORDER BY earned DESC, b.id`,
      [child.id]
    );
    res.json({ badges: rows, earned_count: rows.filter((b) => b.earned).length });
  })
);

export default router;
