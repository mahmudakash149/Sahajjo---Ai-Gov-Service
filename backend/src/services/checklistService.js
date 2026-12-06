const pool = require('../db');
const {
  VERIFIED_DOCUMENTS,
  VERIFIED_FEES,
  VERIFIED_OFFICES,
  VERIFIED_SERVICE_OFFICES,
} = require('../data/verifiedChecklistData');
const {
  VERIFIED_PREREQUISITES,
  VERIFIED_PAYMENT_GUIDANCE,
} = require('../data/verifiedGuidanceExtras');

/**
 * Infer case_type ('new' | 'correction' | 'renewal') from follow-up answers and request text (FR7).
 */
function inferCaseType(answers = [], requestText = '', serviceId = 0) {
  const parts = [];
  if (Array.isArray(answers)) {
    for (const item of answers) {
      if (item && typeof item === 'object') {
        parts.push(String(item.answer || ''), String(item.question || ''));
      } else if (item != null) {
        parts.push(String(item));
      }
    }
  } else if (answers && typeof answers === 'object') {
    for (const val of Object.values(answers)) {
      parts.push(String(val || ''));
    }
  }
  parts.push(String(requestText || ''));

  const combined = parts.join(' ').toLowerCase();

  if (/(renewal|renew|নবায়ন|নবায়ন|মেয়াদ|মেয়াদ|reissue)/i.test(combined)) {
    return 'renewal';
  }
  if (/(correction|correct|সংশোধন|পরিবর্তন|ভুল|ঠিকানা পরিবর্তন|নাম সংশোধন|change|update|modify)/i.test(combined)) {
    return 'correction';
  }
  if (/(new|নতুন|প্রথমবার|first time|fresh)/i.test(combined)) {
    return 'new';
  }

  return Number(serviceId) === 2 ? 'correction' : 'new';
}

function formatDate(val) {
  if (!val) return null;
  if (val instanceof Date) {
    return val.toISOString().slice(0, 10);
  }
  const s = String(val);
  return s.length >= 10 ? s.slice(0, 10) : s;
}

function mapDocRow(row, language) {
  const isBn = language === 'bn';
  return {
    id: row.id,
    caseType: row.case_type,
    name: isBn ? row.document_name_bn : row.document_name_en,
    nameBn: row.document_name_bn,
    nameEn: row.document_name_en,
    isMandatory: Boolean(row.is_mandatory),
    notes: isBn ? (row.notes_bn || '') : (row.notes_en || ''),
  };
}

function mapFeeRow(row, language) {
  const isBn = language === 'bn';
  return {
    id: row.id,
    caseType: row.case_type,
    amountBdt: Number(row.amount_bdt || 0),
    label: isBn ? row.fee_label_bn : row.fee_label_en,
    description: isBn ? row.description_bn : row.description_en,
    sourceName: row.source_name,
    sourceLink: row.source_link,
    lastVerifiedAt: formatDate(row.last_verified_at),
    isVerified: Boolean(row.is_verified),
  };
}

function mapOfficeRow(row, language) {
  const isBn = language === 'bn';
  return {
    id: row.id,
    name: isBn ? row.name_bn : row.name_en,
    address: isBn ? row.address_bn : row.address_en,
    district: isBn ? row.district_bn : row.district_en,
    contactInfo: row.contact_info || '',
  };
}

function queryFallbackStore(serviceId, caseType, language) {
  const sid = Number(serviceId);
  const docs = VERIFIED_DOCUMENTS
    .filter((d) => d[1] === sid && (d[2] === caseType || d[2] === 'all'))
    .map((d) =>
      mapDocRow(
        {
          id: d[0],
          service_id: d[1],
          case_type: d[2],
          document_name_bn: d[3],
          document_name_en: d[4],
          is_mandatory: d[5],
          notes_bn: d[6],
          notes_en: d[7],
        },
        language
      )
    );

  const fees = VERIFIED_FEES
    .filter((f) => f[1] === sid && (f[2] === caseType || f[2] === 'all') && f[11] === 1)
    .map((f) =>
      mapFeeRow(
        {
          id: f[0],
          service_id: f[1],
          case_type: f[2],
          amount_bdt: f[3],
          fee_label_bn: f[4],
          fee_label_en: f[5],
          description_bn: f[6],
          description_en: f[7],
          source_name: f[8],
          source_link: f[9],
          last_verified_at: f[10],
          is_verified: f[11],
        },
        language
      )
    );

  const linkedOfficeIds = new Set(
    VERIFIED_SERVICE_OFFICES.filter((so) => so[0] === sid).map((so) => so[1])
  );
  const offices = VERIFIED_OFFICES
    .filter((o) => linkedOfficeIds.has(o[0]))
    .map((o) =>
      mapOfficeRow(
        {
          id: o[0],
          name_bn: o[1],
          name_en: o[2],
          address_bn: o[3],
          address_en: o[4],
          district_bn: o[5],
          district_en: o[6],
          contact_info: o[7],
        },
        language
      )
    );

  return { docs, fees, offices };
}

function parseJsonArray(val) {
  if (Array.isArray(val)) return val;
  if (typeof val === 'string') {
    try {
      const parsed = JSON.parse(val);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

function mapPrerequisite(row, language) {
  const isBn = language === 'bn';
  const fallbackItem = VERIFIED_PREREQUISITES.find((p) => p.id === Number(row.id));
  const rawStepsBn = parseJsonArray(row.steps_bn ?? row.stepsBn);
  const rawStepsEn = parseJsonArray(row.steps_en ?? row.stepsEn);
  const stepsBn = rawStepsBn.length > 0 ? rawStepsBn : (fallbackItem?.stepsBn || []);
  const stepsEn = rawStepsEn.length > 0 ? rawStepsEn : (fallbackItem?.stepsEn || []);
  return {
    id: row.id,
    serviceId: Number(row.service_id ?? row.serviceId),
    caseType: row.case_type ?? row.caseType ?? 'all',
    prerequisiteServiceId: Number(row.prerequisite_service_id ?? row.prerequisiteServiceId),
    stepOrder: Number(row.step_order ?? row.stepOrder ?? 1),
    title: isBn ? (row.title_bn ?? row.titleBn) : (row.title_en ?? row.titleEn),
    titleBn: row.title_bn ?? row.titleBn,
    titleEn: row.title_en ?? row.titleEn,
    reason: isBn ? (row.reason_bn ?? row.reasonBn) : (row.reason_en ?? row.reasonEn),
    reasonBn: row.reason_bn ?? row.reasonBn,
    reasonEn: row.reason_en ?? row.reasonEn,
    requiredDoc: isBn ? (row.required_doc_bn ?? row.requiredDocBn) : (row.required_doc_en ?? row.requiredDocEn),
    requiredDocBn: row.required_doc_bn ?? row.requiredDocBn,
    requiredDocEn: row.required_doc_en ?? row.requiredDocEn,
    officialLink: row.official_link ?? row.officialLink,
    steps: isBn ? stepsBn : stepsEn,
    stepsBn,
    stepsEn,
  };
}

function mapPaymentGuidance(row, language) {
  if (!row) return null;
  const isBn = language === 'bn';
  const breakdownBn = parseJsonArray(row.fee_breakdown_bn ?? row.feeBreakdownBn);
  const breakdownEn = parseJsonArray(row.fee_breakdown_en ?? row.feeBreakdownEn);
  const methodsBn = parseJsonArray(row.payment_methods_bn ?? row.paymentMethods);
  const methodsEn = parseJsonArray(row.payment_methods_en ?? row.paymentMethodsEn);
  const stepsBn = parseJsonArray(row.payment_steps_bn ?? row.paymentStepsBn);
  const stepsEn = parseJsonArray(row.payment_steps_en ?? row.paymentStepsEn);

  return {
    serviceId: Number(row.service_id ?? row.serviceId),
    caseType: row.case_type ?? row.caseType ?? 'all',
    feeBreakdown: isBn ? breakdownBn : breakdownEn,
    feeBreakdownBn: breakdownBn,
    feeBreakdownEn: breakdownEn,
    paymentMethods: isBn ? methodsBn : methodsEn,
    paymentMethodsBn: methodsBn,
    paymentMethodsEn: methodsEn,
    paymentSteps: isBn ? stepsBn : stepsEn,
    paymentStepsBn: stepsBn,
    paymentStepsEn: stepsEn,
    statusCheckLabel: isBn
      ? (row.status_check_label_bn ?? row.statusCheckLabelBn)
      : (row.status_check_label_en ?? row.statusCheckLabelEn),
    statusCheckUrl: row.status_check_url ?? row.statusCheckUrl,
    troubleshooting: isBn
      ? (row.troubleshooting_bn ?? row.troubleshootingBn)
      : (row.troubleshooting_en ?? row.troubleshootingEn),
    troubleshootingBn: row.troubleshooting_bn ?? row.troubleshootingBn,
    troubleshootingEn: row.troubleshooting_en ?? row.troubleshootingEn,
    sourceName: row.source_name ?? row.sourceName,
    sourceLink: row.source_link ?? row.sourceLink,
    lastVerifiedAt: formatDate(row.last_verified_at ?? row.lastVerifiedAt),
  };
}

function getFallbackPrerequisites(serviceId, caseType = 'new', language = 'bn') {
  const sid = Number(serviceId) || 0;
  if (sid <= 0) return [];
  const normalizedCase = ['new', 'correction', 'renewal'].includes(caseType) ? caseType : 'new';
  return VERIFIED_PREREQUISITES
    .filter((p) => p.serviceId === sid && (p.caseType === normalizedCase || p.caseType === 'all'))
    .sort((a, b) => a.stepOrder - b.stepOrder || a.id - b.id)
    .map((p) => mapPrerequisite(p, language));
}

function getFallbackPaymentGuidance(serviceId, caseType = 'new', language = 'bn') {
  const sid = Number(serviceId) || 0;
  if (sid <= 0) return null;
  const normalizedCase = ['new', 'correction', 'renewal'].includes(caseType) ? caseType : 'new';
  const exact = VERIFIED_PAYMENT_GUIDANCE.find(
    (g) => g.serviceId === sid && g.caseType === normalizedCase
  );
  const match = exact || VERIFIED_PAYMENT_GUIDANCE.find((g) => g.serviceId === sid && g.caseType === 'all');
  return match ? mapPaymentGuidance(match, language) : null;
}

/**
 * FR28: Retrieve ordered cross-service prerequisites from MySQL or offline fallback.
 */
async function getPrerequisites(serviceId, caseType = 'new', language = 'bn') {
  const sid = Number(serviceId) || 0;
  if (sid <= 0) return [];
  const normalizedCase = ['new', 'correction', 'renewal'].includes(caseType) ? caseType : 'new';
  try {
    const [rows] = await pool.execute(
      `SELECT id, service_id, case_type, prerequisite_service_id, step_order,
              title_bn, title_en, reason_bn, reason_en, required_doc_bn, required_doc_en, official_link
       FROM service_prerequisites
       WHERE service_id = ? AND case_type IN (?, 'all')
       ORDER BY step_order ASC, id ASC`,
      [sid, normalizedCase]
    );
    if (rows && rows.length > 0) {
      return rows.map((r) => mapPrerequisite(r, language));
    }
  } catch {
    // Offline / table not created -> verified fallback
  }
  return getFallbackPrerequisites(sid, normalizedCase, language);
}

/**
 * FR29: Retrieve verified fee breakdown, payment methods, steps & troubleshooting (online or offline).
 */
async function getPaymentGuidance(serviceId, caseType = 'new', language = 'bn') {
  const sid = Number(serviceId) || 0;
  if (sid <= 0) return null;
  const normalizedCase = ['new', 'correction', 'renewal'].includes(caseType) ? caseType : 'new';
  try {
    const [rows] = await pool.execute(
      `SELECT service_id, case_type, fee_breakdown_bn, fee_breakdown_en,
              payment_methods_bn, payment_methods_en, payment_steps_bn, payment_steps_en,
              status_check_label_bn, status_check_label_en, status_check_url,
              troubleshooting_bn, troubleshooting_en, source_name, source_link, last_verified_at
       FROM payment_guidance
       WHERE service_id = ? AND case_type IN (?, 'all')
       ORDER BY (case_type = ?) DESC, id ASC
       LIMIT 1`,
      [sid, normalizedCase, normalizedCase]
    );
    if (rows && rows.length > 0) {
      return mapPaymentGuidance(rows[0], language);
    }
  } catch {
    // Offline / table not created -> verified fallback
  }
  return getFallbackPaymentGuidance(sid, normalizedCase, language);
}

/**
 * FR7: Generate verified document, fee, and office checklist from the verified database.
 * UC-05 Alt Flow 9a: If no verified records exist for the service/case, returns isVerified: false
 * and does not guess fees or documents.
 */
async function getVerifiedChecklist(serviceId, caseType = 'new', language = 'bn') {
  const sid = Number(serviceId) || 0;
  const normalizedCase = ['new', 'correction', 'renewal'].includes(caseType) ? caseType : 'new';
  const isBn = language === 'bn';

  if (sid <= 0) {
    return {
      serviceId: 0,
      caseType: normalizedCase,
      isVerified: false,
      notVerifiedMessage: isBn
        ? 'এই সেবা বা কেসের জন্য যাচাইকৃত ডাটাবেজে সম্পূর্ণ তথ্য পাওয়া যায়নি। অনুমান করে কোনো ফি বা কাগজপত্র দেখানো হচ্ছে না।'
        : 'Not verified: complete verified records for this service/case were not found in the database. No fees or rules were guessed.',
      documents: [],
      fees: [],
      offices: [],
      prerequisites: [],
      paymentGuidance: null,
      verification: {
        isVerified: false,
        sourceName: null,
        sourceLink: null,
        lastVerifiedAt: null,
      },
    };
  }

  let docs = [];
  let fees = [];
  let offices = [];

  try {
    const [docRows] = await pool.execute(
      `SELECT id, service_id, case_type, document_name_bn, document_name_en, is_mandatory, notes_bn, notes_en
       FROM document_requirements
       WHERE service_id = ? AND case_type IN (?, 'all')
       ORDER BY is_mandatory DESC, id ASC`,
      [sid, normalizedCase]
    );
    const [feeRows] = await pool.execute(
      `SELECT id, service_id, case_type, amount_bdt, fee_label_bn, fee_label_en, description_bn, description_en,
              source_name, source_link, last_verified_at, is_verified
       FROM fees
       WHERE service_id = ? AND case_type IN (?, 'all') AND is_verified = 1
       ORDER BY id ASC`,
      [sid, normalizedCase]
    );
    const [officeRows] = await pool.execute(
      `SELECT o.id, o.name_bn, o.name_en, o.address_bn, o.address_en, o.district_bn, o.district_en, o.contact_info
       FROM offices o
       INNER JOIN service_offices so ON so.office_id = o.id
       WHERE so.service_id = ?
       ORDER BY o.id ASC`,
      [sid]
    );

    docs = docRows.map((r) => mapDocRow(r, language));
    fees = feeRows.map((r) => mapFeeRow(r, language));
    offices = officeRows.map((r) => mapOfficeRow(r, language));
  } catch (err) {
    console.warn('[Checklist Service] DB unavailable, using verified fallback store:', err.message);
    const fallback = queryFallbackStore(sid, normalizedCase, language);
    docs = fallback.docs;
    fees = fallback.fees;
    offices = fallback.offices;
  }

  const isVerified = docs.length > 0 && fees.length > 0;
  const primaryFee = fees[0] || null;
  const prerequisites = await getPrerequisites(sid, normalizedCase, language);
  const paymentGuidance = await getPaymentGuidance(sid, normalizedCase, language);

  return {
    serviceId: sid,
    caseType: normalizedCase,
    isVerified,
    notVerifiedMessage: isVerified
      ? null
      : isBn
        ? 'এই সেবা বা কেসের জন্য যাচাইকৃত ডাটাবেজে সম্পূর্ণ তথ্য পাওয়া যায়নি। অনুমান করে কোনো ফি বা কাগজপত্র দেখানো হচ্ছে না।'
        : 'Not verified: complete verified records for this service/case were not found in the database. No fees or rules were guessed.',
    documents: isVerified ? docs : [],
    fees: isVerified ? fees : [],
    offices: isVerified ? offices : [],
    prerequisites,
    paymentGuidance,
    verification: {
      isVerified,
      sourceName: isVerified && primaryFee ? primaryFee.sourceName : null,
      sourceLink: isVerified && primaryFee ? primaryFee.sourceLink : null,
      lastVerifiedAt: isVerified && primaryFee ? primaryFee.lastVerifiedAt : null,
    },
  };
}

module.exports = {
  inferCaseType,
  getVerifiedChecklist,
  getPrerequisites,
  getPaymentGuidance,
  getFallbackPrerequisites,
  getFallbackPaymentGuidance,
};
