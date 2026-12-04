const fs = require('fs');
const path = require('path');
const pool = require('../db');
const { VERIFIED_SERVICE_RECORDS } = require('../data/verifiedKnowledgeBase');

const DEFAULT_STORE_PATH = path.resolve(__dirname, '../../database/service_records_store.json');
const DEFAULT_FEEDBACK_PATH = path.resolve(__dirname, '../../database/qa_feedback_store.json');
const AI_RECORDS_JSON_PATH = path.resolve(__dirname, '../../../ai-service/verified_records.json');
const AI_SERVICE_URL = (process.env.AI_SERVICE_URL || 'http://localhost:8000').replace(/\/$/, '');

function formatDate(val) {
  if (!val) return '';
  if (val instanceof Date) return val.toISOString().slice(0, 10);
  const s = String(val);
  return s.length >= 10 ? s.slice(0, 10) : s;
}

function mapRecord(row) {
  return {
    id: Number(row.id),
    serviceId: Number(row.service_id ?? row.serviceId),
    caseType: row.case_type ?? row.caseType ?? 'all',
    recordType: row.record_type ?? row.recordType ?? 'rule',
    keywords: row.keywords || '',
    contentBn: row.content_bn ?? row.contentBn ?? '',
    contentEn: row.content_en ?? row.contentEn ?? '',
    sourceName: row.source_name ?? row.sourceName ?? '',
    officialLink: row.official_link ?? row.officialLink ?? '',
    verificationDate: formatDate(row.verification_date ?? row.verificationDate),
    status: row.status === 'archived' ? 'archived' : 'active',
  };
}

function loadJsonStore(filePath, seedBuilder) {
  try {
    if (fs.existsSync(filePath)) {
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (err) {
    console.warn(`[Record Store] Error reading ${path.basename(filePath)}:`, err.message);
  }
  const initial = seedBuilder ? seedBuilder() : [];
  const isDefaultInTest =
    process.env.NODE_ENV === 'test' && (filePath === DEFAULT_STORE_PATH || filePath === DEFAULT_FEEDBACK_PATH);
  if (!isDefaultInTest) {
    saveJsonStore(filePath, initial);
  }
  return initial;
}

function saveJsonStore(filePath, items) {
  try {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, JSON.stringify(items, null, 2), 'utf8');
  } catch (err) {
    console.warn(`[Record Store] Error writing ${path.basename(filePath)}:`, err.message);
  }
}

function seedRecords() {
  return VERIFIED_SERVICE_RECORDS.map((r) => ({ ...r, status: 'active' }));
}

function syncAiVerifiedRecordsFile(records) {
  if (process.env.NODE_ENV === 'test' || process.env.SYNC_AI_RECORDS === 'false') {
    return;
  }
  try {
    const activeOnly = records.filter((r) => r.status !== 'archived').map(({ status: _s, ...rest }) => rest);
    saveJsonStore(AI_RECORDS_JSON_PATH, activeOnly);
  } catch (err) {
    console.warn('[Record Store] Failed syncing ai-service/verified_records.json:', err.message);
  }
}

async function triggerFaissRefresh() {
  if (process.env.USE_AI_SERVICE === 'false' || process.env.NODE_ENV === 'test' || !AI_SERVICE_URL) {
    return false;
  }
  try {
    const res = await fetch(`${AI_SERVICE_URL}/refresh`, {
      method: 'POST',
      signal: AbortSignal.timeout(2500),
    });
    return res.ok;
  } catch {
    return false;
  }
}

async function listAllRecords({ serviceId, status, q, storePath = DEFAULT_STORE_PATH } = {}) {
  let records = null;
  try {
    let rows;
    try {
      const [dbRows] = await pool.execute(
        `SELECT id, service_id, case_type, record_type, keywords, content_bn, content_en,
                source_name, official_link, verification_date, status
         FROM service_records
         ORDER BY id DESC`
      );
      rows = dbRows;
    } catch (colErr) {
      // Backwards-compatible query if status column was not yet migrated
      if (colErr.code === 'ER_BAD_FIELD_ERROR') {
        const [dbRows] = await pool.execute(
          `SELECT id, service_id, case_type, record_type, keywords, content_bn, content_en,
                  source_name, official_link, verification_date
           FROM service_records
           ORDER BY id DESC`
        );
        rows = dbRows;
      } else {
        throw colErr;
      }
    }
    records = rows.map(mapRecord);
  } catch {
    records = loadJsonStore(storePath, seedRecords).map(mapRecord).sort((a, b) => b.id - a.id);
  }

  return records.filter((r) => {
    if (serviceId && Number(r.serviceId) !== Number(serviceId)) return false;
    if (status && status !== 'all' && r.status !== status) return false;
    if (q) {
      const needle = String(q).toLowerCase();
      const hay = `${r.keywords} ${r.contentBn} ${r.contentEn} ${r.sourceName}`.toLowerCase();
      if (!hay.includes(needle)) return false;
    }
    return true;
  });
}

async function loadActiveRecords(storePath = DEFAULT_STORE_PATH) {
  return listAllRecords({ status: 'active', storePath });
}

async function createRecord(input, { storePath = DEFAULT_STORE_PATH } = {}) {
  const payload = {
    serviceId: Number(input.serviceId),
    caseType: input.caseType || 'all',
    recordType: input.recordType || 'rule',
    keywords: String(input.keywords || '').trim(),
    contentBn: String(input.contentBn || '').trim(),
    contentEn: String(input.contentEn || '').trim(),
    sourceName: String(input.sourceName || '').trim(),
    officialLink: String(input.officialLink || '').trim(),
    verificationDate: formatDate(input.verificationDate),
    status: 'active',
  };

  let created = null;
  try {
    const [result] = await pool.execute(
      `INSERT INTO service_records
       (service_id, case_type, record_type, keywords, content_bn, content_en, source_name, official_link, verification_date, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'active')`,
      [
        payload.serviceId,
        payload.caseType,
        payload.recordType,
        payload.keywords,
        payload.contentBn,
        payload.contentEn,
        payload.sourceName,
        payload.officialLink,
        payload.verificationDate,
      ]
    );
    created = { id: Number(result.insertId), ...payload };
  } catch {
    const list = loadJsonStore(storePath, seedRecords).map(mapRecord);
    const nextId = list.reduce((max, r) => Math.max(max, Number(r.id) || 0), 0) + 1;
    created = { id: nextId, ...payload };
    list.push(created);
    saveJsonStore(storePath, list);
    syncAiVerifiedRecordsFile(list);
  }

  const faissRefreshed = await triggerFaissRefresh();
  return { record: created, faissRefreshed };
}

async function updateRecord(id, input, { storePath = DEFAULT_STORE_PATH } = {}) {
  const recId = Number(id);
  const existingList = await listAllRecords({ status: 'all', storePath });
  const current = existingList.find((r) => r.id === recId);
  if (!current) return null;

  const updated = {
    ...current,
    serviceId: input.serviceId !== undefined ? Number(input.serviceId) : current.serviceId,
    caseType: input.caseType !== undefined ? input.caseType : current.caseType,
    recordType: input.recordType !== undefined ? input.recordType : current.recordType,
    keywords: input.keywords !== undefined ? String(input.keywords).trim() : current.keywords,
    contentBn: input.contentBn !== undefined ? String(input.contentBn).trim() : current.contentBn,
    contentEn: input.contentEn !== undefined ? String(input.contentEn).trim() : current.contentEn,
    sourceName: input.sourceName !== undefined ? String(input.sourceName).trim() : current.sourceName,
    officialLink: input.officialLink !== undefined ? String(input.officialLink).trim() : current.officialLink,
    verificationDate:
      input.verificationDate !== undefined ? formatDate(input.verificationDate) : current.verificationDate,
  };

  try {
    await pool.execute(
      `UPDATE service_records
       SET service_id = ?, case_type = ?, record_type = ?, keywords = ?,
           content_bn = ?, content_en = ?, source_name = ?, official_link = ?,
           verification_date = ?, embedding = NULL
       WHERE id = ?`,
      [
        updated.serviceId,
        updated.caseType,
        updated.recordType,
        updated.keywords,
        updated.contentBn,
        updated.contentEn,
        updated.sourceName,
        updated.officialLink,
        updated.verificationDate,
        recId,
      ]
    );
  } catch {
    const list = loadJsonStore(storePath, seedRecords).map(mapRecord);
    const idx = list.findIndex((r) => r.id === recId);
    if (idx === -1) return null;
    list[idx] = updated;
    saveJsonStore(storePath, list);
    syncAiVerifiedRecordsFile(list);
  }

  const faissRefreshed = await triggerFaissRefresh();
  return { record: updated, faissRefreshed };
}

async function setRecordStatus(id, status, { storePath = DEFAULT_STORE_PATH } = {}) {
  const recId = Number(id);
  const nextStatus = status === 'archived' ? 'archived' : 'active';

  let updated = null;
  try {
    const [res] = await pool.execute('UPDATE service_records SET status = ? WHERE id = ?', [nextStatus, recId]);
    if (!res || res.affectedRows === 0) return null;
    const rows = await listAllRecords({ status: 'all', storePath });
    updated = rows.find((r) => r.id === recId) || null;
  } catch {
    const list = loadJsonStore(storePath, seedRecords).map(mapRecord);
    const idx = list.findIndex((r) => r.id === recId);
    if (idx === -1) return null;
    list[idx] = { ...list[idx], status: nextStatus };
    updated = list[idx];
    saveJsonStore(storePath, list);
    syncAiVerifiedRecordsFile(list);
  }

  const faissRefreshed = await triggerFaissRefresh();
  return updated ? { record: updated, faissRefreshed } : null;
}

function loadFeedbackFallback(feedbackPath = DEFAULT_FEEDBACK_PATH) {
  return loadJsonStore(feedbackPath, () => []);
}

function saveFeedbackFallback(list, feedbackPath = DEFAULT_FEEDBACK_PATH) {
  saveJsonStore(feedbackPath, list);
}

async function listFeedback({ status, feedbackPath = DEFAULT_FEEDBACK_PATH } = {}) {
  try {
    const [rows] = await pool.execute(
      `SELECT id, user_id AS userId, answer_id AS answerId, question, answer, reason, status, created_at AS createdAt
       FROM qa_feedback
       ORDER BY id DESC
       LIMIT 100`
    );
    return status && status !== 'all' ? rows.filter((r) => r.status === status) : rows;
  } catch {
    const list = loadFeedbackFallback(feedbackPath);
    return status && status !== 'all' ? list.filter((r) => r.status === status) : list;
  }
}

async function updateFeedbackStatus(id, status, { feedbackPath = DEFAULT_FEEDBACK_PATH } = {}) {
  const fid = Number(id);
  const nextStatus = status === 'reviewed' ? 'reviewed' : 'pending';
  try {
    const [res] = await pool.execute('UPDATE qa_feedback SET status = ? WHERE id = ?', [nextStatus, fid]);
    if (!res || res.affectedRows === 0) return null;
    const [rows] = await pool.execute(
      `SELECT id, user_id AS userId, answer_id AS answerId, question, answer, reason, status, created_at AS createdAt
       FROM qa_feedback WHERE id = ?`,
      [fid]
    );
    return rows[0] || null;
  } catch {
    const list = loadFeedbackFallback(feedbackPath);
    const idx = list.findIndex((f) => Number(f.id) === fid);
    if (idx === -1) return null;
    list[idx] = { ...list[idx], status: nextStatus };
    saveFeedbackFallback(list, feedbackPath);
    return list[idx];
  }
}

module.exports = {
  DEFAULT_STORE_PATH,
  DEFAULT_FEEDBACK_PATH,
  loadActiveRecords,
  listAllRecords,
  createRecord,
  updateRecord,
  setRecordStatus,
  triggerFaissRefresh,
  loadFeedbackFallback,
  saveFeedbackFallback,
  listFeedback,
  updateFeedbackStatus,
};
