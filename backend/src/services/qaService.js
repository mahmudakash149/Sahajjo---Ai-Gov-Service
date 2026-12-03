const pool = require('../db');
const { VERIFIED_SERVICE_RECORDS } = require('../data/verifiedKnowledgeBase');
const { isOutOfScopeQuery } = require('../utils/scopeGuard');

const API_KEY = process.env.GEMINI_API_KEY || '';
const MODEL_NAME = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const AI_SERVICE_URL = (process.env.AI_SERVICE_URL || 'http://localhost:8000').replace(/\/$/, '');
const USE_AI_SERVICE = process.env.USE_AI_SERVICE !== 'false';

// Allowed domain anchor tokens — these are specific Bangladesh gov-service terms.
// A question must contain at least one of these (or a synonym) to get a verified answer.
// Using ASCII/plain versions + their Bangla equivalents; kept as single-segment words.
const DOMAIN_ANCHORS = new Set([
  // NID
  'nid', 'voter', 'votar', 'boter', 'botar',
  // Birth
  'birth', 'jonmo', 'jonma', 'bdris',
  // Passport
  'passport', 'epassport',
  // Mutation / Land
  'mutation', 'namjari', 'khariz', 'khatian', 'land',
  // Trade License
  'trade', 'license', 'business',
  // Correction / renewal
  'correction', 'renewal', 'renew',
]);

// Bangla anchor words (these will be matched as substrings in tokenized text)
const BANGLA_ANCHORS = [
  'এনআইডি', 'ভোটার', 'পরিচয়পত্র',
  'জন্ম', 'নিবন্ধন',
  'পাসপোর্ট',
  'নামজারি', 'খারিজ', 'খতিয়ান', 'ভূমি',
  'ট্রেড', 'লাইসেন্স', 'ব্যবসা',
  'সংশোধন', 'নবায়ন',
];

// Domain synonym expansion groups
const SYNONYM_GROUPS = [
  ['nid', 'voter', 'votar', 'boter', 'botar', 'এনআইডি', 'ভোটার', 'পরিচয়পত্র'],
  ['birth', 'jonmo', 'jonma', 'bdris', 'জন্ম', 'নিবন্ধন'],
  ['passport', 'epassport', 'পাসপোর্ট', 'পাসপর্ট'],
  ['mutation', 'namjari', 'khariz', 'khatian', 'land', 'নামজারি', 'খারিজ', 'খতিয়ান', 'ভূমি'],
  ['trade', 'license', 'business', 'ট্রেড', 'লাইসেন্স', 'ব্যবসা'],
  ['correction', 'correct', 'change', 'update', 'সংশোধন', 'পরিবর্তন', 'ভুল'],
  ['renewal', 'renew', 'নবায়ন', 'রিনিউ'],
  ['address', 'ঠিকানা', 'ফরম'],
];

function rawTokens(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2);
}

function expandTokens(tokens) {
  const expanded = new Set(tokens);
  for (const token of tokens) {
    for (const group of SYNONYM_GROUPS) {
      if (group.some((alias) => alias.toLowerCase() === token || token.includes(alias.toLowerCase()))) {
        for (const alias of group) expanded.add(alias.toLowerCase());
      }
    }
  }
  return expanded;
}

/**
 * Check if a question contains at least one Bangladesh gov-service domain anchor.
 * Questions like "মঙ্গল গ্রহে ভিসা?" have no domain anchor → return false → FR10 triggered.
 */
function hasDomainAnchor(question) {
  const q = String(question || '').toLowerCase();
  for (const anchor of DOMAIN_ANCHORS) {
    if (q.includes(anchor)) return true;
  }
  for (const anchor of BANGLA_ANCHORS) {
    if (q.includes(anchor)) return true;
  }
  return false;
}

function formatDate(val) {
  if (!val) return '';
  if (val instanceof Date) return val.toISOString().slice(0, 10);
  const s = String(val);
  return s.length >= 10 ? s.slice(0, 10) : s;
}

function mapRecordRow(row) {
  return {
    id: row.id,
    serviceId: row.service_id ?? row.serviceId,
    caseType: row.case_type ?? row.caseType,
    recordType: row.record_type ?? row.recordType,
    keywords: row.keywords || '',
    contentBn: row.content_bn ?? row.contentBn,
    contentEn: row.content_en ?? row.contentEn,
    sourceName: row.source_name ?? row.sourceName,
    officialLink: row.official_link ?? row.officialLink,
    verificationDate: formatDate(row.verification_date ?? row.verificationDate),
  };
}

async function loadAllRecords() {
  try {
    const [rows] = await pool.execute(
      `SELECT id, service_id, case_type, record_type, keywords, content_bn, content_en,
              source_name, official_link, verification_date
       FROM service_records`
    );
    if (rows && rows.length > 0) {
      return rows.map(mapRecordRow);
    }
    return [];
  } catch (err) {
    console.warn('[QA Service] DB unavailable, using verified knowledge base fallback:', err.message);
    return VERIFIED_SERVICE_RECORDS.map(mapRecordRow);
  }
}

/**
 * Retrieve top matching verified records from SERVICE_RECORD.
 * Returns [] if no record meets the minimum relevance threshold (triggers FR10).
 */
async function retrieveVerifiedRecords(question, topK = 3) {
  // FR10 guard: reject impossible/extraterrestrial or anchor-less questions before scoring
  if (isOutOfScopeQuery(question) || !hasDomainAnchor(question)) return [];

  const records = await loadAllRecords();
  if (!records.length) return [];

  const qTokens = rawTokens(question);
  if (qTokens.length === 0) return [];

  const qExpanded = expandTokens(qTokens);

  const scored = records.map((rec) => {
    const recKwTokens = rawTokens(rec.keywords);
    const recAllTokens = new Set([
      ...rawTokens(rec.keywords),
      ...rawTokens(rec.contentBn),
      ...rawTokens(rec.contentEn),
    ]);

    // Keyword field hit: 3 pts (high signal)
    let keywordScore = 0;
    for (const t of qExpanded) {
      if (recKwTokens.includes(t)) keywordScore += 3;
    }

    // Also try substring match on keyword field for Bangla compound tokens
    const recKwRaw = rec.keywords.toLowerCase();
    for (const anchor of BANGLA_ANCHORS) {
      const aLow = anchor.toLowerCase();
      if (qExpanded.has(aLow) && recKwRaw.includes(aLow)) {
        keywordScore += 3;
      }
    }

    // Content body hit: 1 pt (lower signal)
    let contentScore = 0;
    for (const t of qExpanded) {
      if (recAllTokens.has(t)) contentScore += 1;
    }

    const score = keywordScore + contentScore;
    return { rec, score, keywordScore };
  });

  // Must have BOTH: keyword-field relevance (keywordScore >= 3, i.e. at least 1 keyword hit)
  // AND total score >= 6 (prevents generic filler words like "কত/ফি" from triggering a match)
  const matches = scored
    .filter((item) => item.keywordScore >= 3 && item.score >= 6)
    .sort((a, b) => b.score - a.score)
    .slice(0, topK)
    .map((item) => item.rec);

  return matches;
}

async function retrieveFromFaissService(question, language, topK = 3) {
  if (!USE_AI_SERVICE || !AI_SERVICE_URL) return null;
  try {
    const response = await fetch(`${AI_SERVICE_URL}/ask`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question, language, top_k: topK }),
      signal: AbortSignal.timeout(2500),
    });
    if (!response.ok) return null;
    const data = await response.json();
    if (!Array.isArray(data?.records)) return null;
    return data.records.map(mapRecordRow);
  } catch {
    // Python FastAPI service offline/unavailable → seamless keyword fallback (SRS Sec 7.5.5)
    return null;
  }
}

async function synthesizeWithGemini(question, records, language) {
  if (!API_KEY || API_KEY === 'your_gemini_api_key_here' || records.length === 0) return null;

  const isBn = language === 'bn';
  const contextText = records
    .map(
      (r, idx) =>
        `[Record ${idx + 1}] (${r.sourceName}, verified ${r.verificationDate}): ${isBn ? r.contentBn : r.contentEn}`
    )
    .join('\n');

  const prompt = `You are Sahajjo Verified Q&A Assistant.
Answer the citizen's question in ${isBn ? 'Bangla' : 'English'} using ONLY the verified records below.
Strict rules:
1. Do NOT invent any fee, date, rule, or procedure not explicitly stated in the records.
2. If the records do not contain enough information to answer the question, respond with exact text: NOT_VERIFIED
3. Keep the answer concise (2 to 4 sentences).

Verified Records:
${contextText}

Citizen Question: "${question}"`;

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL_NAME}:generateContent?key=${API_KEY}`;
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.1, maxOutputTokens: 350 },
      }),
      signal: AbortSignal.timeout(5000),
    });
    if (response.status === 429) {
      console.warn('[QA Service] Gemini rate limit (429) reached, using verified record fallback.');
      return null;
    }
    if (!response.ok) {
      console.warn(`[QA Service] Gemini HTTP ${response.status}, using verified record fallback.`);
      return null;
    }
    const data = await response.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (!text) return null;
    if (text.toUpperCase().includes('NOT_VERIFIED')) return 'NOT_VERIFIED';
    return text;
  } catch (err) {
    console.warn('[QA Service] Gemini synthesis failed, using verified record fallback:', err.message);
    return null;
  }
}

/**
 * FR8, FR9, FR10: Answer a citizen question strictly from verified records.
 * Hybrid pipeline (SRS Sec 7.5.4 + 7.5.5):
 * 1. Try Python FastAPI + FAISS vector search; fall back to local keyword/synonym search if offline.
 * 2. Synthesize with Gemini if online & within quota; otherwise return verified record text directly.
 */
async function answerVerifiedQuestion(question, language = 'bn') {
  const isBn = language === 'bn';
  const disclaimer = isBn
    ? 'সতর্কতা: এটি যাচাইকৃত সরকারি তথ্যের ভিত্তিতে একটি নির্দেশিকা মাত্র, কোনো অফিশিয়াল সিদ্ধান্ত নয়।'
    : 'Disclaimer: This is a guide based on verified public records only, not an official government decision.';

  // FR10 hard guard: impossible / extraterrestrial / out-of-scope questions never match verified records
  if (isOutOfScopeQuery(question)) {
    return {
      question,
      isVerified: false,
      retrievalMode: 'scope_guard',
      llmUsed: false,
      answer: isBn
        ? 'যাচাইকৃত ন\u09DF (Not Verified): আপনার প্রশ্নের জন্য আমাদের যাচাইকৃত ডাটাবেজে কোনো তথ্য পাওয়া যায়নি। ভুল তথ্য এড়াতে কোনো উত্তর অনুমান করা হচ্ছে না।'
        : 'Not Verified: No matching record was found in our verified knowledge base for this question. We do not guess fees or rules.',
      sources: [],
      recordIds: [],
      disclaimer,
    };
  }

  let retrievalMode = 'faiss_vector';
  let matchedRecords = await retrieveFromFaissService(question, language, 3);
  if (matchedRecords === null) {
    retrievalMode = 'keyword_fallback';
    matchedRecords = await retrieveVerifiedRecords(question, 3);
  }

  // FR10: No matching record → Not Verified, never guess
  if (matchedRecords.length === 0) {
    return {
      question,
      isVerified: false,
      retrievalMode,
      llmUsed: false,
      answer: isBn
        ? 'যাচাইকৃত ন\u09DF (Not Verified): আপনার প্রশ্নের জন্য আমাদের যাচাইকৃত ডাটাবেজে কোনো তথ্য পাওয়া যায়নি। ভুল তথ্য এড়াতে কোনো উত্তর অনুমান করা হচ্ছে না।'
        : 'Not Verified: No matching record was found in our verified knowledge base for this question. We do not guess fees or rules.',
      sources: [],
      recordIds: [],
      disclaimer,
    };
  }

  // FR8: Generate answer using ONLY retrieved records (Option 2: graceful fallback on rate-limit/offline)
  const llmText = await synthesizeWithGemini(question, matchedRecords, language);

  if (llmText === 'NOT_VERIFIED') {
    return {
      question,
      isVerified: false,
      retrievalMode,
      llmUsed: true,
      answer: isBn
        ? 'যাচাইকৃত ন\u09DF (Not Verified): যাচাইকৃত রেকর্ডে এই প্রশ্নের নির্দিষ্ট উত্তর পাওয়া যায়নি।'
        : 'Not Verified: The verified records do not contain a specific answer for this question.',
      sources: [],
      recordIds: [],
      disclaimer,
    };
  }

  // SRS 7.5.5 Fallback: If LLM is down/rate-limited/offline, show best verified record directly
  const finalAnswer =
    llmText ||
    matchedRecords
      .slice(0, 2)
      .map((r) => (isBn ? r.contentBn : r.contentEn))
      .join(' ');

  // FR9: Deduplicated source name, official link, and last verification date
  const seenSources = new Set();
  const sources = [];
  for (const r of matchedRecords) {
    const key = `${r.sourceName}|${r.officialLink}`;
    if (!seenSources.has(key)) {
      seenSources.add(key);
      sources.push({
        recordId: r.id,
        sourceName: r.sourceName,
        officialLink: r.officialLink,
        verificationDate: r.verificationDate,
      });
    }
  }

  return {
    question,
    isVerified: true,
    retrievalMode,
    llmUsed: Boolean(llmText),
    answer: finalAnswer,
    sources,
    recordIds: matchedRecords.map((r) => r.id),
    disclaimer,
  };
}

module.exports = {
  retrieveVerifiedRecords,
  answerVerifiedQuestion,
};
