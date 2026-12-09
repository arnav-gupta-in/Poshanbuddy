// POST /api/ai/ask  - AI Nutrition Tutor.
//
// >>> THIS IS THE RAG HOOK POINT. Currently a STUB that returns a canned, language-matched
// >>> answer + disclaimer (see data/aiAnswers.js). It already honours the `language` field,
// >>> so the multilingual voice UI is wired end-to-end today.
// >>> To connect the real RAG/LLM later: replace the `answerFor(...)` call below with a call to
// >>> your retrieval + LLM service, passing { question, language, child context }, and keep the
// >>> response shape { answer, disclaimer, language }. Always return the disclaimer in the same language.
import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../errors.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { requireChildAccess } from '../services/access.js';
import { answerFor } from '../data/aiAnswers.js';

const router = Router();
router.use(requireAuth, requireRole('parent', 'worker', 'admin'));

const schema = z.object({
  question: z.string().trim().min(2, 'Please type or speak a question.').max(500, 'Please keep your question under 500 characters.'),
  child_id: z.number().int().positive().optional(),
  language: z.string().max(10).default('en-IN'), // BCP-47, e.g. "hi-IN", "kn-IN", "te-IN", "ta-IN", "mr-IN", "bn-IN"
});

router.post(
  '/ask',
  asyncHandler(async (req, res) => {
    const { question, child_id, language } = schema.parse(req.body);
    if (child_id) await requireChildAccess(req.user, child_id); // optional context, access-checked

    // ---- swap this line for the real RAG/LLM call ----
    const { answer, disclaimer, lang, topic } = answerFor(question, language);

    res.json({ answer, disclaimer, language: lang, topic, source: 'stub' });
  })
);

export default router;
