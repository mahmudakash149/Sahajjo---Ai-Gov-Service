const pool = require('../db');
const { answerVerifiedQuestion } = require('../services/qaService');
const { loadFeedbackFallback, saveFeedbackFallback } = require('../services/recordStore');

const inMemoryQaHistory = [];
const inMemoryQaFeedback = loadFeedbackFallback();
let memoryQaId = 1;
let memoryFeedbackId = inMemoryQaFeedback.reduce((max, f) => Math.max(max, Number(f.id) || 0), 0) + 1;

// FR8, FR9, FR10: POST /api/qa/ask
async function askQuestion(req, res, next) {
  try {
    const userId = req.user.id;
    const question = typeof req.body.question === 'string' ? req.body.question.trim() : '';
    const language = req.body.language === 'en' ? 'en' : 'bn';

    if (!question || question.length < 3 || question.length > 1000) {
      return res.status(400).json({
        message: 'Question must be between 3 and 1000 characters',
      });
    }

    const result = await answerVerifiedQuestion(question, language);
    let answerId = memoryQaId++;
    const createdAt = new Date().toISOString();

    try {
      const [insertRes] = await pool.execute(
        `INSERT INTO ai_answers (user_id, question_text, answer_text, is_verified, created_at)
         VALUES (?, ?, ?, ?, UTC_TIMESTAMP())`,
        [userId, question, result.answer, result.isVerified ? 1 : 0]
      );
      answerId = insertRes.insertId;

      if (result.recordIds && result.recordIds.length > 0) {
        for (const recordId of result.recordIds) {
          await pool.execute(
            'INSERT IGNORE INTO answer_sources (answer_id, record_id) VALUES (?, ?)',
            [answerId, recordId]
          );
        }
      }
    } catch (dbErr) {
      console.warn('[QA Controller] DB unavailable, saving Q&A in memory:', dbErr.message);
    }

    const saved = {
      id: answerId,
      userId,
      question: result.question,
      answer: result.answer,
      isVerified: result.isVerified,
      retrievalMode: result.retrievalMode,
      llmUsed: result.llmUsed,
      sources: result.sources,
      disclaimer: result.disclaimer,
      createdAt,
    };
    inMemoryQaHistory.unshift(saved);
    if (inMemoryQaHistory.length > 100) inMemoryQaHistory.pop();

    return res.status(200).json({ qa: saved });
  } catch (err) {
    return next(err);
  }
}

// GET /api/qa/history
async function getQaHistory(req, res, next) {
  try {
    const userId = req.user.id;
    try {
      const [rows] = await pool.execute(
        `SELECT a.id, a.question_text AS question, a.answer_text AS answer, a.is_verified AS isVerified, a.created_at AS createdAt
         FROM ai_answers a
         WHERE a.user_id = ?
         ORDER BY a.id DESC
         LIMIT 20`,
        [userId]
      );
      if (rows && rows.length > 0) {
        const items = [];
        for (const r of rows) {
          const [srcRows] = await pool.execute(
            `SELECT sr.id AS recordId, sr.source_name AS sourceName, sr.official_link AS officialLink, sr.verification_date AS verificationDate
             FROM answer_sources ans
             INNER JOIN service_records sr ON sr.id = ans.record_id
             WHERE ans.answer_id = ?`,
            [r.id]
          );
          items.push({
            id: r.id,
            question: r.question,
            answer: r.answer,
            isVerified: Boolean(r.isVerified),
            sources: srcRows.map((s) => ({
              recordId: s.recordId,
              sourceName: s.sourceName,
              officialLink: s.officialLink,
              verificationDate: s.verificationDate instanceof Date
                ? s.verificationDate.toISOString().slice(0, 10)
                : String(s.verificationDate || '').slice(0, 10),
            })),
            createdAt: r.createdAt,
          });
        }
        return res.json({ history: items });
      }
    } catch (dbErr) {
      console.warn('[QA Controller] DB unavailable for history:', dbErr.message);
    }

    const userHistory = inMemoryQaHistory.filter((item) => String(item.userId) === String(userId));
    return res.json({ history: userHistory });
  } catch (err) {
    return next(err);
  }
}

// SRS Sec 7.5.5: POST /api/qa/feedback ("Wrong answer?" flag for admin review)
async function submitQaFeedback(req, res, next) {
  try {
    const userId = req.user.id;
    const answerId = req.body.answerId ? Number(req.body.answerId) : null;
    const question = typeof req.body.question === 'string' ? req.body.question.trim() : '';
    const answer = typeof req.body.answer === 'string' ? req.body.answer.trim() : '';
    const reason = typeof req.body.reason === 'string' ? req.body.reason.trim().slice(0, 500) : null;

    if (!question || !answer) {
      return res.status(400).json({ message: 'Question and answer are required' });
    }

    let feedbackId = memoryFeedbackId++;
    try {
      const [insertRes] = await pool.execute(
        `INSERT INTO qa_feedback (user_id, answer_id, question, answer, reason)
         VALUES (?, ?, ?, ?, ?)`,
        [userId, answerId, question, answer, reason]
      );
      feedbackId = insertRes.insertId;
    } catch (dbErr) {
      console.warn('[QA Controller] DB unavailable, storing feedback in memory:', dbErr.message);
    }

    const feedback = {
      id: feedbackId,
      userId,
      answerId,
      question,
      answer,
      reason,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    inMemoryQaFeedback.unshift(feedback);
    saveFeedbackFallback(inMemoryQaFeedback);
    return res.status(201).json({ feedback });
  } catch (err) {
    return next(err);
  }
}

function getUnverifiedQaFallback() {
  return inMemoryQaHistory
    .filter((item) => !item.isVerified)
    .map((item) => ({
      id: item.id,
      question: item.question,
      createdAt: item.createdAt,
    }));
}

module.exports = {
  askQuestion,
  getQaHistory,
  submitQaFeedback,
  getUnverifiedQaFallback,
};
