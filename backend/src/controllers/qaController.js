const pool = require('../db');
const { answerVerifiedQuestion } = require('../services/qaService');

const inMemoryQaHistory = [];
let memoryQaId = 1;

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

module.exports = {
  askQuestion,
  getQaHistory,
};
