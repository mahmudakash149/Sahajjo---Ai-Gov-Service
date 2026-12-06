const fs = require('fs');
const path = require('path');
const pool = require('../db');
const {
  listAllRecords,
  createRecord,
  updateRecord,
  setRecordStatus,
  listFeedback,
  updateFeedbackStatus,
} = require('../services/recordStore');
const {
  VERIFIED_DOCUMENTS,
  VERIFIED_FEES,
  VERIFIED_OFFICES,
} = require('../data/verifiedChecklistData');
const { getUnverifiedQaFallback } = require('./qaController');

const fallbackChecklistDocs = VERIFIED_DOCUMENTS.map((d) => ({
  id: d[0],
  serviceId: d[1],
  caseType: d[2],
  nameBn: d[3],
  nameEn: d[4],
  isMandatory: Boolean(d[5]),
  notesBn: d[6],
  notesEn: d[7],
}));
const fallbackChecklistFees = VERIFIED_FEES.map((f) => ({
  id: f[0],
  serviceId: f[1],
  caseType: f[2],
  amountBdt: Number(f[3]),
  labelBn: f[4],
  labelEn: f[5],
  descriptionBn: f[6],
  descriptionEn: f[7],
  sourceName: f[8],
  sourceLink: f[9],
  lastVerifiedAt: f[10],
  isVerified: Boolean(f[11]),
}));
const fallbackChecklistOffices = VERIFIED_OFFICES.map((o) => ({
  id: o[0],
  nameBn: o[1],
  nameEn: o[2],
  addressBn: o[3],
  addressEn: o[4],
  districtBn: o[5],
  districtEn: o[6],
  contactInfo: o[7],
}));

const REQUESTS_STORE_PATH = path.resolve(__dirname, '../../database/requests_store.json');

const VALID_CASE_TYPES = new Set(['all', 'new', 'correction', 'renewal']);
const VALID_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isValidHttpUrl(value) {
  try {
    const parsed = new URL(String(value || '').trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function validateRecordPayload(body, { partial = false } = {}) {
  const errors = [];
  if (!partial || body.serviceId !== undefined) {
    const sid = Number(body.serviceId);
    if (!Number.isInteger(sid) || sid < 1 || sid > 8) {
      errors.push('serviceId must be an integer between 1 and 8');
    }
  }
  if (body.caseType !== undefined && !VALID_CASE_TYPES.has(body.caseType)) {
    errors.push('caseType must be one of all, new, correction, renewal');
  }
  if (!partial || body.contentBn !== undefined) {
    if (!String(body.contentBn || '').trim()) errors.push('contentBn is required');
  }
  if (!partial || body.contentEn !== undefined) {
    if (!String(body.contentEn || '').trim()) errors.push('contentEn is required');
  }
  if (!partial || body.sourceName !== undefined) {
    if (!String(body.sourceName || '').trim()) errors.push('sourceName is required');
  }
  if (!partial || body.officialLink !== undefined) {
    if (!isValidHttpUrl(body.officialLink)) {
      errors.push('officialLink must be a valid http:// or https:// URL');
    }
  }
  if (!partial || body.verificationDate !== undefined) {
    if (!VALID_DATE_RE.test(String(body.verificationDate || '').trim())) {
      errors.push('verificationDate must be in YYYY-MM-DD format');
    }
  }
  return errors;
}

// FR27: GET /api/admin/records
async function getRecords(req, res, next) {
  try {
    const serviceId = req.query.serviceId ? Number(req.query.serviceId) : undefined;
    const status = req.query.status || 'all';
    const q = req.query.q ? String(req.query.q).trim() : '';
    const records = await listAllRecords({ serviceId, status, q });
    return res.json({ records, count: records.length });
  } catch (err) {
    return next(err);
  }
}

// FR27: POST /api/admin/records
async function addRecord(req, res, next) {
  try {
    const errors = validateRecordPayload(req.body || {});
    if (errors.length > 0) {
      return res.status(400).json({ message: errors[0], errors });
    }
    const { record, faissRefreshed } = await createRecord(req.body);
    return res.status(201).json({
      message: 'Verified service record created successfully',
      record,
      faissRefreshed,
    });
  } catch (err) {
    return next(err);
  }
}

// FR27: PUT /api/admin/records/:id
async function editRecord(req, res, next) {
  try {
    const errors = validateRecordPayload(req.body || {}, { partial: true });
    if (errors.length > 0) {
      return res.status(400).json({ message: errors[0], errors });
    }
    const result = await updateRecord(req.params.id, req.body);
    if (!result) {
      return res.status(404).json({ message: 'Service record not found' });
    }
    return res.json({
      message: 'Verified service record updated successfully',
      record: result.record,
      faissRefreshed: result.faissRefreshed,
    });
  } catch (err) {
    return next(err);
  }
}

// FR27: PATCH /api/admin/records/:id/archive
async function archiveRecord(req, res, next) {
  try {
    const status = req.body?.status === 'active' ? 'active' : 'archived';
    const result = await setRecordStatus(req.params.id, status);
    if (!result) {
      return res.status(404).json({ message: 'Service record not found' });
    }
    return res.json({
      message: `Service record ${status === 'archived' ? 'archived' : 'restored'} successfully`,
      record: result.record,
      faissRefreshed: result.faissRefreshed,
    });
  } catch (err) {
    return next(err);
  }
}

// FR27 + SRS Sec 7.5.5: GET /api/admin/feedback
async function getQaFeedback(req, res, next) {
  try {
    const status = req.query.status || 'all';
    const feedback = await listFeedback({ status });
    return res.json({ feedback });
  } catch (err) {
    return next(err);
  }
}

// PATCH /api/admin/feedback/:id
async function markFeedbackReviewed(req, res, next) {
  try {
    const status = req.body?.status === 'pending' ? 'pending' : 'reviewed';
    const item = await updateFeedbackStatus(req.params.id, status);
    if (!item) {
      return res.status(404).json({ message: 'Feedback item not found' });
    }
    return res.json({ feedback: item });
  } catch (err) {
    return next(err);
  }
}

// FR27 / UC-16: GET /api/admin/users (User count & service usage summary; never exposes private citizen documents)
async function getUsersOverview(_req, res, next) {
  try {
    let users = [];
    try {
      const [dbUsers] = await pool.execute(
        `SELECT id, full_name AS fullName, phone, email, preferred_language AS preferredLanguage,
                role, locked_until AS lockedUntil, last_login_at AS lastLoginAt, created_at AS createdAt
         FROM users
         ORDER BY id DESC`
      );
      users = dbUsers;
    } catch (err) {
      console.warn('[Admin Controller] Users DB unavailable:', err.message);
    }

    let requests = [];
    try {
      const [dbReqs] = await pool.execute(
        `SELECT id, user_id AS userId, status, ai_diagnosis AS aiDiagnosis, created_at AS createdAt
         FROM service_requests
         ORDER BY id DESC`
      );
      requests = dbReqs;
    } catch {
      // Fall back to local requests_store.json if MySQL service_requests is unavailable
    }

    if (requests.length === 0 && fs.existsSync(REQUESTS_STORE_PATH)) {
      try {
        const raw = JSON.parse(fs.readFileSync(REQUESTS_STORE_PATH, 'utf8'));
        if (Array.isArray(raw)) requests = raw;
      } catch {
        // Ignore malformed fallback store
      }
    }

    const userLookup = new Map(users.map((u) => [Number(u.id), u]));
    const userUsageMap = new Map();
    const overallServiceMap = new Map();

    for (const r of requests) {
      let diag = r.aiDiagnosis;
      if (typeof diag === 'string') {
        try {
          diag = JSON.parse(diag);
        } catch {
          diag = null;
        }
      }
      const sid = Number(diag?.serviceId || 0);
      if (!sid || diag?.outOfScope) continue;

      const svcNameEn = diag.serviceName || `Service #${sid}`;
      const svcNameBn = diag.serviceNameBn || svcNameEn;
      const uid = Number(r.userId);
      const uInfo = userLookup.get(uid);

      // Overall service breakdown + which users took this service
      const overall = overallServiceMap.get(sid) || {
        serviceId: sid,
        serviceNameEn: svcNameEn,
        serviceNameBn: svcNameBn,
        count: 0,
        usersMap: new Map(),
      };
      overall.count += 1;
      const svcUser = overall.usersMap.get(uid) || {
        userId: uid,
        fullName: uInfo?.fullName || `User #${uid}`,
        phone: uInfo?.phone || '',
        count: 0,
        lastStatus: r.status || 'processed',
        lastUsedAt: r.createdAt || null,
      };
      svcUser.count += 1;
      overall.usersMap.set(uid, svcUser);
      overallServiceMap.set(sid, overall);

      // Per-user usage breakdown
      if (!userUsageMap.has(uid)) {
        userUsageMap.set(uid, { requestCount: 0, byService: new Map() });
      }
      const uEntry = userUsageMap.get(uid);
      uEntry.requestCount += 1;
      const prevSvc = uEntry.byService.get(sid) || {
        serviceId: sid,
        serviceNameEn: svcNameEn,
        serviceNameBn: svcNameBn,
        count: 0,
        lastStatus: r.status || 'processed',
        lastUsedAt: r.createdAt || null,
      };
      prevSvc.count += 1;
      uEntry.byService.set(sid, prevSvc);
    }

    // If users table was offline, synthesize minimal entries from request userIds
    if (users.length === 0 && userUsageMap.size > 0) {
      users = Array.from(userUsageMap.keys()).map((uid) => ({
        id: uid,
        fullName: `User #${uid}`,
        phone: '',
        email: null,
        preferredLanguage: 'bn',
        role: 'citizen',
        lastLoginAt: null,
        createdAt: null,
      }));
    }

    const enrichedUsers = users.map((u) => {
      const usage = userUsageMap.get(Number(u.id));
      return {
        ...u,
        requestCount: usage ? usage.requestCount : 0,
        servicesUsed: usage ? Array.from(usage.byService.values()) : [],
      };
    });

    const summary = {
      totalUsers: enrichedUsers.length,
      citizenCount: enrichedUsers.filter((u) => u.role !== 'admin').length,
      adminCount: enrichedUsers.filter((u) => u.role === 'admin').length,
      totalRequests: requests.length,
      serviceBreakdown: Array.from(overallServiceMap.values())
        .map(({ usersMap, ...rest }) => ({
          ...rest,
          users: Array.from(usersMap.values()).sort((a, b) => b.count - a.count),
        }))
        .sort((a, b) => b.count - a.count),
    };

    return res.json({ summary, users: enrichedUsers });
  } catch (err) {
    return next(err);
  }
}

// UC-16: PATCH /api/admin/users/:id/role
async function updateUserRole(req, res, next) {
  try {
    const targetId = Number(req.params.id);
    const role = String(req.body?.role || '').trim().toLowerCase();
    if (!Number.isInteger(targetId) || targetId <= 0) {
      return res.status(400).json({ message: 'Invalid user ID' });
    }
    if (!['citizen', 'admin'].includes(role)) {
      return res.status(400).json({ message: 'Role must be citizen or admin' });
    }
    if (targetId === Number(req.user.id) && role !== 'admin') {
      return res.status(400).json({ message: 'You cannot remove your own admin role' });
    }

    const [result] = await pool.execute('UPDATE users SET role = ? WHERE id = ?', [role, targetId]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'User not found' });
    }
    return res.json({ message: 'User role updated', userId: targetId, role });
  } catch (err) {
    return next(err);
  }
}

// UC-16: PATCH /api/admin/users/:id/lock
async function toggleUserLock(req, res, next) {
  try {
    const targetId = Number(req.params.id);
    const locked = Boolean(req.body?.locked);
    if (!Number.isInteger(targetId) || targetId <= 0) {
      return res.status(400).json({ message: 'Invalid user ID' });
    }
    if (targetId === Number(req.user.id) && locked) {
      return res.status(400).json({ message: 'You cannot lock your own account' });
    }

    const sql = locked
      ? 'UPDATE users SET locked_until = DATE_ADD(UTC_TIMESTAMP(), INTERVAL 365 DAY) WHERE id = ?'
      : 'UPDATE users SET locked_until = NULL, failed_login_attempts = 0 WHERE id = ?';
    const [result] = await pool.execute(sql, [targetId]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'User not found' });
    }
    return res.json({
      message: locked ? 'User account locked' : 'User account unlocked',
      userId: targetId,
      locked,
    });
  } catch (err) {
    return next(err);
  }
}

// GET /api/admin/checklists
async function getChecklists(req, res, next) {
  try {
    const serviceId = req.query.serviceId ? Number(req.query.serviceId) : null;
    const caseType = req.query.caseType ? String(req.query.caseType).trim() : null;

    let docs = [];
    let fees = [];
    let offices = [];

    try {
      const [dbDocs] = await pool.execute(
        `SELECT id, service_id AS serviceId, case_type AS caseType, name_bn AS nameBn, name_en AS nameEn,
                is_mandatory AS isMandatory, notes_bn AS notesBn, notes_en AS notesEn
         FROM verified_documents
         ORDER BY service_id, id`
      );
      const [dbFees] = await pool.execute(
        `SELECT id, service_id AS serviceId, case_type AS caseType, amount_bdt AS amountBdt,
                label_bn AS labelBn, label_en AS labelEn, description_bn AS descriptionBn,
                description_en AS descriptionEn, source_name AS sourceName, source_link AS sourceLink,
                last_verified_at AS lastVerifiedAt, is_verified AS isVerified
         FROM verified_fees
         ORDER BY service_id, id`
      );
      const [dbOffices] = await pool.execute(
        `SELECT o.id, o.name_bn AS nameBn, o.name_en AS nameEn, o.address_bn AS addressBn,
                o.address_en AS addressEn, o.district_bn AS districtBn, o.district_en AS districtEn,
                o.contact_info AS contactInfo, so.service_id AS serviceId
         FROM verified_offices o
         LEFT JOIN service_offices so ON so.office_id = o.id
         ORDER BY o.id`
      );
      docs = dbDocs.map((d) => ({ ...d, isMandatory: Boolean(d.isMandatory) }));
      fees = dbFees.map((f) => ({
        ...f,
        amountBdt: Number(f.amountBdt),
        isVerified: Boolean(f.isVerified),
        lastVerifiedAt: f.lastVerifiedAt ? String(f.lastVerifiedAt).slice(0, 10) : '',
      }));
      offices = dbOffices;
    } catch (_dbErr) {
      docs = fallbackChecklistDocs;
      fees = fallbackChecklistFees;
      offices = fallbackChecklistOffices.map((o) => ({ ...o, serviceId: o.id }));
    }

    if (serviceId) {
      docs = docs.filter((d) => Number(d.serviceId) === serviceId);
      fees = fees.filter((f) => Number(f.serviceId) === serviceId);
      offices = offices.filter((o) => Number(o.serviceId || o.id) === serviceId);
    }
    if (caseType && caseType !== 'all') {
      docs = docs.filter((d) => d.caseType === caseType);
      fees = fees.filter((f) => f.caseType === caseType);
    }

    return res.json({ documents: docs, fees, offices });
  } catch (err) {
    return next(err);
  }
}

// POST /api/admin/checklists/documents & PUT /api/admin/checklists/documents/:id
async function upsertChecklistDocument(req, res, next) {
  try {
    const id = req.params.id ? Number(req.params.id) : null;
    const {
      serviceId,
      caseType = 'new',
      nameBn = '',
      nameEn = '',
      isMandatory = true,
      notesBn = '',
      notesEn = '',
    } = req.body || {};
    const sid = Number(serviceId);
    if (!Number.isInteger(sid) || sid < 1 || sid > 8 || !String(nameBn).trim() || !String(nameEn).trim()) {
      return res.status(400).json({ message: 'serviceId, nameBn, and nameEn are required' });
    }

    try {
      if (id) {
        await pool.execute(
          `UPDATE verified_documents
           SET service_id = ?, case_type = ?, name_bn = ?, name_en = ?, is_mandatory = ?, notes_bn = ?, notes_en = ?
           WHERE id = ?`,
          [sid, caseType, nameBn.trim(), nameEn.trim(), isMandatory ? 1 : 0, notesBn, notesEn, id]
        );
        return res.json({ message: 'Document requirement updated', id });
      }
      const [ins] = await pool.execute(
        `INSERT INTO verified_documents (service_id, case_type, name_bn, name_en, is_mandatory, notes_bn, notes_en)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [sid, caseType, nameBn.trim(), nameEn.trim(), isMandatory ? 1 : 0, notesBn, notesEn]
      );
      return res.status(201).json({ message: 'Document requirement added', id: ins.insertId });
    } catch (_dbErr) {
      if (id) {
        const idx = fallbackChecklistDocs.findIndex((d) => d.id === id);
        if (idx !== -1) {
          fallbackChecklistDocs[idx] = {
            id,
            serviceId: sid,
            caseType,
            nameBn: nameBn.trim(),
            nameEn: nameEn.trim(),
            isMandatory: Boolean(isMandatory),
            notesBn,
            notesEn,
          };
          return res.json({ message: 'Document requirement updated', id });
        }
        return res.status(404).json({ message: 'Document requirement not found' });
      }
      const newId = fallbackChecklistDocs.reduce((m, d) => Math.max(m, d.id), 0) + 1;
      fallbackChecklistDocs.push({
        id: newId,
        serviceId: sid,
        caseType,
        nameBn: nameBn.trim(),
        nameEn: nameEn.trim(),
        isMandatory: Boolean(isMandatory),
        notesBn,
        notesEn,
      });
      return res.status(201).json({ message: 'Document requirement added', id: newId });
    }
  } catch (err) {
    return next(err);
  }
}

// DELETE /api/admin/checklists/documents/:id
async function deleteChecklistDocument(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ message: 'Invalid id' });
    try {
      const [del] = await pool.execute('DELETE FROM verified_documents WHERE id = ?', [id]);
      if (del.affectedRows === 0) return res.status(404).json({ message: 'Document not found' });
      return res.json({ message: 'Document deleted' });
    } catch (_dbErr) {
      const idx = fallbackChecklistDocs.findIndex((d) => d.id === id);
      if (idx === -1) return res.status(404).json({ message: 'Document not found' });
      fallbackChecklistDocs.splice(idx, 1);
      return res.json({ message: 'Document deleted' });
    }
  } catch (err) {
    return next(err);
  }
}

// POST /api/admin/checklists/fees & PUT /api/admin/checklists/fees/:id
async function upsertChecklistFee(req, res, next) {
  try {
    const id = req.params.id ? Number(req.params.id) : null;
    const {
      serviceId,
      caseType = 'new',
      amountBdt = 0,
      labelBn = '',
      labelEn = '',
      descriptionBn = '',
      descriptionEn = '',
      sourceName = 'Government Portal',
      sourceLink = 'https://bangladesh.gov.bd',
      lastVerifiedAt = new Date().toISOString().slice(0, 10),
    } = req.body || {};
    const sid = Number(serviceId);
    if (!Number.isInteger(sid) || sid < 1 || sid > 8 || !String(labelBn).trim() || !String(labelEn).trim()) {
      return res.status(400).json({ message: 'serviceId, labelBn, and labelEn are required' });
    }

    try {
      if (id) {
        await pool.execute(
          `UPDATE verified_fees
           SET service_id = ?, case_type = ?, amount_bdt = ?, label_bn = ?, label_en = ?,
               description_bn = ?, description_en = ?, source_name = ?, source_link = ?, last_verified_at = ?
           WHERE id = ?`,
          [sid, caseType, Number(amountBdt) || 0, labelBn.trim(), labelEn.trim(),
            descriptionBn, descriptionEn, sourceName, sourceLink, lastVerifiedAt, id]
        );
        return res.json({ message: 'Fee updated', id });
      }
      const [ins] = await pool.execute(
        `INSERT INTO verified_fees
         (service_id, case_type, amount_bdt, label_bn, label_en, description_bn, description_en, source_name, source_link, last_verified_at, is_verified)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
        [sid, caseType, Number(amountBdt) || 0, labelBn.trim(), labelEn.trim(),
          descriptionBn, descriptionEn, sourceName, sourceLink, lastVerifiedAt]
      );
      return res.status(201).json({ message: 'Fee added', id: ins.insertId });
    } catch (_dbErr) {
      if (id) {
        const idx = fallbackChecklistFees.findIndex((f) => f.id === id);
        if (idx !== -1) {
          fallbackChecklistFees[idx] = {
            id,
            serviceId: sid,
            caseType,
            amountBdt: Number(amountBdt) || 0,
            labelBn: labelBn.trim(),
            labelEn: labelEn.trim(),
            descriptionBn,
            descriptionEn,
            sourceName,
            sourceLink,
            lastVerifiedAt,
            isVerified: true,
          };
          return res.json({ message: 'Fee updated', id });
        }
        return res.status(404).json({ message: 'Fee not found' });
      }
      const newId = fallbackChecklistFees.reduce((m, f) => Math.max(m, f.id), 0) + 1;
      fallbackChecklistFees.push({
        id: newId,
        serviceId: sid,
        caseType,
        amountBdt: Number(amountBdt) || 0,
        labelBn: labelBn.trim(),
        labelEn: labelEn.trim(),
        descriptionBn,
        descriptionEn,
        sourceName,
        sourceLink,
        lastVerifiedAt,
        isVerified: true,
      });
      return res.status(201).json({ message: 'Fee added', id: newId });
    }
  } catch (err) {
    return next(err);
  }
}

// PUT /api/admin/checklists/offices/:id
async function upsertChecklistOffice(req, res, next) {
  try {
    const id = req.params.id ? Number(req.params.id) : null;
    const {
      nameBn = '',
      nameEn = '',
      addressBn = '',
      addressEn = '',
      districtBn = 'সারা বাংলাদেশ',
      districtEn = 'All Districts',
      contactInfo = '',
    } = req.body || {};
    if (!String(nameBn).trim() || !String(nameEn).trim()) {
      return res.status(400).json({ message: 'nameBn and nameEn are required' });
    }

    try {
      if (id) {
        await pool.execute(
          `UPDATE verified_offices
           SET name_bn = ?, name_en = ?, address_bn = ?, address_en = ?, district_bn = ?, district_en = ?, contact_info = ?
           WHERE id = ?`,
          [nameBn.trim(), nameEn.trim(), addressBn, addressEn, districtBn, districtEn, contactInfo, id]
        );
        return res.json({ message: 'Office updated', id });
      }
      const [ins] = await pool.execute(
        `INSERT INTO verified_offices (name_bn, name_en, address_bn, address_en, district_bn, district_en, contact_info)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [nameBn.trim(), nameEn.trim(), addressBn, addressEn, districtBn, districtEn, contactInfo]
      );
      return res.status(201).json({ message: 'Office added', id: ins.insertId });
    } catch (_dbErr) {
      if (id) {
        const idx = fallbackChecklistOffices.findIndex((o) => o.id === id);
        if (idx !== -1) {
          fallbackChecklistOffices[idx] = {
            id,
            nameBn: nameBn.trim(),
            nameEn: nameEn.trim(),
            addressBn,
            addressEn,
            districtBn,
            districtEn,
            contactInfo,
          };
          return res.json({ message: 'Office updated', id });
        }
        return res.status(404).json({ message: 'Office not found' });
      }
      const newId = fallbackChecklistOffices.reduce((m, o) => Math.max(m, o.id), 0) + 1;
      fallbackChecklistOffices.push({
        id: newId,
        nameBn: nameBn.trim(),
        nameEn: nameEn.trim(),
        addressBn,
        addressEn,
        districtBn,
        districtEn,
        contactInfo,
      });
      return res.status(201).json({ message: 'Office added', id: newId });
    }
  } catch (err) {
    return next(err);
  }
}

// GET /api/admin/unverified-questions
async function getUnverifiedQuestions(_req, res, next) {
  try {
    try {
      const [rows] = await pool.execute(
        `SELECT id, question_text AS question, created_at AS createdAt
         FROM ai_answers
         WHERE is_verified = 0
         ORDER BY id DESC
         LIMIT 50`
      );
      return res.json({ questions: rows });
    } catch (_dbErr) {
      return res.json({ questions: getUnverifiedQaFallback() });
    }
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getRecords,
  addRecord,
  editRecord,
  archiveRecord,
  getQaFeedback,
  markFeedbackReviewed,
  getUsersOverview,
  updateUserRole,
  toggleUserLock,
  getChecklists,
  upsertChecklistDocument,
  deleteChecklistDocument,
  upsertChecklistFee,
  upsertChecklistOffice,
  getUnverifiedQuestions,
};
