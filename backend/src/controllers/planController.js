const fs = require('fs');
const path = require('path');
const pool = require('../db');
const { ensurePlansTables } = require('../initDb');
const { getFallbackPaymentGuidance } = require('../services/checklistService');
const { updateRequestStatus } = require('./requestController');
const {
  generatePlanTemplate,
  computeProgress,
  getNextRecommendedAction,
  buildPendingReminders,
  validateStepToggle,
  getStepMiniGuidelines,
  isPaymentStepTitle,
} = require('../services/planService');

const STORE_PATH = path.join(__dirname, '../../database/plans_store.json');

function loadFallbackStore() {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const data = JSON.parse(fs.readFileSync(STORE_PATH, 'utf8'));
      if (Array.isArray(data)) return data;
    }
  } catch (e) {
    console.warn('[Plan Controller] Error loading plans_store.json:', e.message);
  }
  return [];
}

function saveFallbackStore(plans) {
  try {
    const dir = path.dirname(STORE_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(STORE_PATH, JSON.stringify(plans, null, 2), 'utf8');
  } catch (e) {
    console.warn('[Plan Controller] Error saving plans_store.json:', e.message);
  }
}

const inMemoryPlans = loadFallbackStore();
let memoryPlanId = inMemoryPlans.reduce((max, p) => Math.max(max, Number(p.id) || 0), 0) + 1;
let memoryStepId = inMemoryPlans.reduce((max, p) => {
  const stepMax = (p.steps || []).reduce((m, s) => Math.max(m, Number(s.id) || 0), 0);
  return Math.max(max, stepMax);
}, 0) + 1;

function filterFeesForCase(items, caseType) {
  if (!Array.isArray(items) || items.length <= 1) return items || [];
  const patterns = {
    new: /(new|নতুন|৪৫ দিন|within 45|প্রথম|first|completely free)/i,
    correction: /(correction|সংশোধন|lost|হারানো|re-issue|পুনঃমুদ্রণ)/i,
    renewal: /(renewal|নবায়ন|নবায়ন|renew|বকেয়া|বকেয়া)/i,
  };
  const rx = patterns[caseType];
  if (!rx) return items;
  const filtered = items.filter((line) => rx.test(String(line)));
  return filtered.length > 0 ? filtered : items;
}

function buildServicePaymentGuidance(serviceId, caseType) {
  const g = getFallbackPaymentGuidance(serviceId, caseType, 'bn');
  if (!g) return null;
  const gEn = getFallbackPaymentGuidance(serviceId, caseType, 'en');
  return {
    serviceId: g.serviceId,
    caseType: caseType || g.caseType,
    feeBreakdownBn: filterFeesForCase(g.feeBreakdownBn, caseType),
    feeBreakdownEn: filterFeesForCase(g.feeBreakdownEn, caseType),
    paymentMethodsBn: g.paymentMethodsBn,
    paymentMethodsEn: g.paymentMethodsEn,
    paymentStepsBn: g.paymentStepsBn,
    paymentStepsEn: g.paymentStepsEn,
    statusCheckLabelBn: g.statusCheckLabel,
    statusCheckLabelEn: gEn ? gEn.statusCheckLabel : g.statusCheckLabel,
    statusCheckUrl: g.statusCheckUrl,
    troubleshootingBn: g.troubleshootingBn,
    troubleshootingEn: g.troubleshootingEn,
    sourceName: g.sourceName,
    sourceLink: g.sourceLink,
    lastVerifiedAt: g.lastVerifiedAt,
  };
}

function hydratePlan(plan) {
  const steps = [...(plan.steps || [])]
    .sort((a, b) => a.stepOrder - b.stepOrder)
    .map((s) => {
      const mini =
        Array.isArray(s.miniStepsBn) && s.miniStepsBn.length > 0
          ? { miniStepsBn: s.miniStepsBn, miniStepsEn: s.miniStepsEn }
          : getStepMiniGuidelines(plan.serviceId, s.stepOrder, s.titleEn, s.titleBn);
      return {
        ...s,
        isPaymentStep: typeof s.isPaymentStep === 'boolean'
          ? s.isPaymentStep
          : isPaymentStepTitle(s.titleEn, s.titleBn),
        miniStepsBn: mini.miniStepsBn,
        miniStepsEn: mini.miniStepsEn,
      };
    });
  const progressPercent = computeProgress(steps);
  const hydrated = {
    id: plan.id,
    requestId: plan.requestId,
    userId: plan.userId,
    serviceId: plan.serviceId,
    serviceNameBn: plan.serviceNameBn,
    serviceNameEn: plan.serviceNameEn,
    caseType: plan.caseType || 'new',
    progressPercent,
    isCompleted: Boolean(plan.isCompleted),
    referenceNumber: plan.referenceNumber || null,
    notificationsEnabled: plan.notificationsEnabled !== false,
    createdAt: plan.createdAt,
    updatedAt: plan.updatedAt,
    steps,
  };
  hydrated.nextAction = getNextRecommendedAction(steps);
  hydrated.reminders = buildPendingReminders(hydrated);
  hydrated.paymentGuidance = buildServicePaymentGuidance(hydrated.serviceId, hydrated.caseType);
  return hydrated;
}

function mapDbPlanRow(row, stepRows) {
  const steps = stepRows.map((s) => ({
    id: s.id,
    planId: s.plan_id,
    stepOrder: s.step_order,
    titleBn: s.title_bn,
    titleEn: s.title_en,
    descriptionBn: s.description_bn,
    descriptionEn: s.description_en,
    portalUrl: s.portal_url || null,
    dependsOnStepId: s.depends_on_step_id || null,
    isCompleted: Boolean(s.is_completed),
    completedAt: s.completed_at || null,
    dueDate: s.due_date ? String(s.due_date).slice(0, 10) : null,
  }));

  return hydratePlan({
    id: row.id,
    requestId: row.request_id,
    userId: row.user_id,
    serviceId: row.service_id,
    serviceNameBn: row.service_name_bn,
    serviceNameEn: row.service_name_en,
    caseType: row.case_type,
    isCompleted: Boolean(row.is_completed) || String(row.request_status || '').toLowerCase() === 'completed',
    referenceNumber: row.reference_number,
    notificationsEnabled: Boolean(row.notifications_enabled),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    steps,
  });
}

async function fetchDbPlanById(planId) {
  const [planRows] = await pool.execute(
    `SELECT pp.*, sr.status AS request_status
     FROM personal_plans pp
     LEFT JOIN service_requests sr ON sr.id = pp.request_id
     WHERE pp.id = ?`,
    [planId]
  );
  if (!planRows.length) return null;
  const [stepRows] = await pool.execute(
    'SELECT * FROM plan_steps WHERE plan_id = ? ORDER BY step_order ASC',
    [planId]
  );
  return mapDbPlanRow(planRows[0], stepRows);
}

async function fetchDbPlansForUser(userId) {
  const [planRows] = await pool.execute(
    `SELECT pp.*, sr.status AS request_status
     FROM personal_plans pp
     LEFT JOIN service_requests sr ON sr.id = pp.request_id
     WHERE pp.user_id = ?
     ORDER BY pp.updated_at DESC, pp.id DESC`,
    [userId]
  );
  const results = [];
  for (const row of planRows) {
    const [stepRows] = await pool.execute(
      'SELECT * FROM plan_steps WHERE plan_id = ? ORDER BY step_order ASC',
      [row.id]
    );
    results.push(mapDbPlanRow(row, stepRows));
  }
  return results;
}

async function syncDbReminders(plan) {
  try {
    await pool.execute('DELETE FROM plan_reminders WHERE plan_id = ?', [plan.id]);
    for (const r of plan.reminders || []) {
      await pool.execute(
        `INSERT INTO plan_reminders (plan_id, step_id, user_id, message_bn, message_en, remind_at, status)
         VALUES (?, ?, ?, ?, ?, ?, 'pending')`,
        [plan.id, r.stepId, plan.userId, r.messageBn, r.messageEn, r.remindAt]
      );
    }
  } catch (err) {
    console.warn('[Plan Controller] syncDbReminders warning:', err.message);
  }
}

/**
 * POST /api/plans/generate
 * FR16: Generate (or fetch existing) personalized step-by-step plan for a service request.
 */
async function generatePlan(req, res) {
  try {
    const userId = req.user.id;
    const {
      requestId,
      serviceId = 0,
      serviceNameBn,
      serviceNameEn,
      caseType = 'new',
      userAnswers = {},
      uploadedDocs = [],
      readinessReport = null,
      regenerate = false,
    } = req.body || {};

    const reqIdNum = Number(requestId) || 0;

    // 1. Check existing plan for this request+user unless regenerate is requested
    if (reqIdNum > 0 && !regenerate) {
      try {
        const [existing] = await pool.execute(
          'SELECT id FROM personal_plans WHERE request_id = ? AND user_id = ?',
          [reqIdNum, userId]
        );
        if (existing.length > 0) {
          const plan = await fetchDbPlanById(existing[0].id);
          return res.status(200).json({ plan, existing: true });
        }
      } catch (_dbErr) {
        const memExisting = inMemoryPlans.find(
          (p) => Number(p.requestId) === reqIdNum && Number(p.userId) === Number(userId)
        );
        if (memExisting) {
          return res.status(200).json({ plan: hydratePlan(memExisting), existing: true });
        }
      }
    }

    const template = generatePlanTemplate({
      serviceId,
      serviceNameBn,
      serviceNameEn,
      caseType,
      userAnswers,
      uploadedDocs,
      readinessReport,
    });

    // 2. Persist to MySQL (with auto-create) or fallback JSON store
    try {
      await ensurePlansTables();
      if (reqIdNum > 0 && regenerate) {
        await pool.execute(
          'DELETE FROM personal_plans WHERE request_id = ? AND user_id = ?',
          [reqIdNum, userId]
        );
      }

      const effectiveReqId = reqIdNum > 0 ? reqIdNum : Date.now();
      const [insertRes] = await pool.execute(
        `INSERT INTO personal_plans
         (request_id, user_id, service_id, service_name_bn, service_name_en, case_type, progress_percent, reference_number, notifications_enabled)
         VALUES (?, ?, ?, ?, ?, ?, 0, NULL, 1)`,
        [
          effectiveReqId,
          userId,
          template.serviceId,
          template.serviceNameBn,
          template.serviceNameEn,
          template.caseType,
        ]
      );
      const planId = insertRes.insertId;

      let prevStepId = null;
      for (const s of template.steps) {
        const [stepRes] = await pool.execute(
          `INSERT INTO plan_steps
           (plan_id, step_order, title_bn, title_en, description_bn, description_en, portal_url, depends_on_step_id, is_completed, due_date)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`,
          [
            planId,
            s.stepOrder,
            s.titleBn,
            s.titleEn,
            s.descriptionBn,
            s.descriptionEn,
            s.portalUrl || null,
            prevStepId,
            s.dueDate || null,
          ]
        );
        prevStepId = stepRes.insertId;
      }

      const created = await fetchDbPlanById(planId);
      await syncDbReminders(created);
      return res.status(201).json({ plan: created, existing: false });
    } catch (dbErr) {
      console.warn('[Plan Controller] DB unavailable, using fallback JSON store:', dbErr.message);
      const effectiveReqId = reqIdNum > 0 ? reqIdNum : Date.now();
      if (reqIdNum > 0 && regenerate) {
        const idx = inMemoryPlans.findIndex(
          (p) => Number(p.requestId) === reqIdNum && Number(p.userId) === Number(userId)
        );
        if (idx !== -1) inMemoryPlans.splice(idx, 1);
      }

      const planId = memoryPlanId++;
      let prevStepId = null;
      const steps = template.steps.map((s) => {
        const id = memoryStepId++;
        const stepObj = {
          id,
          planId,
          stepOrder: s.stepOrder,
          titleBn: s.titleBn,
          titleEn: s.titleEn,
          descriptionBn: s.descriptionBn,
          descriptionEn: s.descriptionEn,
          portalUrl: s.portalUrl || null,
          dependsOnStepId: prevStepId,
          isCompleted: false,
          completedAt: null,
          dueDate: s.dueDate || null,
        };
        prevStepId = id;
        return stepObj;
      });

      const now = new Date().toISOString();
      const rawPlan = {
        id: planId,
        requestId: effectiveReqId,
        userId,
        serviceId: template.serviceId,
        serviceNameBn: template.serviceNameBn,
        serviceNameEn: template.serviceNameEn,
        caseType: template.caseType,
        referenceNumber: null,
        notificationsEnabled: true,
        createdAt: now,
        updatedAt: now,
        steps,
      };
      inMemoryPlans.unshift(rawPlan);
      saveFallbackStore(inMemoryPlans);
      return res.status(201).json({ plan: hydratePlan(rawPlan), existing: false });
    }
  } catch (err) {
    console.error('[Plan Controller] generatePlan error:', err);
    return res.status(500).json({ error: 'Failed to generate personal plan' });
  }
}

/**
 * GET /api/plans/my
 * List all personal plans for the authenticated user.
 */
async function listMyPlans(req, res) {
  try {
    const userId = req.user.id;
    try {
      await ensurePlansTables();
      const plans = await fetchDbPlansForUser(userId);
      return res.json({ plans });
    } catch (_dbErr) {
      const plans = inMemoryPlans
        .filter((p) => Number(p.userId) === Number(userId))
        .map(hydratePlan);
      return res.json({ plans });
    }
  } catch (err) {
    console.error('[Plan Controller] listMyPlans error:', err);
    return res.status(500).json({ error: 'Failed to fetch personal plans' });
  }
}

/**
 * GET /api/plans/request/:requestId
 * Fetch the personal plan associated with a specific requestId.
 */
async function getPlanByRequest(req, res) {
  try {
    const userId = req.user.id;
    const requestId = Number(req.params.requestId);
    try {
      await ensurePlansTables();
      const [rows] = await pool.execute(
        'SELECT id FROM personal_plans WHERE request_id = ? AND user_id = ?',
        [requestId, userId]
      );
      if (!rows.length) {
        return res.status(404).json({ error: 'Plan not found for this request' });
      }
      const plan = await fetchDbPlanById(rows[0].id);
      return res.json({ plan });
    } catch (_dbErr) {
      const found = inMemoryPlans.find(
        (p) => Number(p.requestId) === requestId && Number(p.userId) === Number(userId)
      );
      if (!found) {
        return res.status(404).json({ error: 'Plan not found for this request' });
      }
      return res.json({ plan: hydratePlan(found) });
    }
  } catch (err) {
    console.error('[Plan Controller] getPlanByRequest error:', err);
    return res.status(500).json({ error: 'Failed to load personal plan' });
  }
}

/**
 * PATCH /api/plans/:planId/steps/:stepId
 * FR17: Mark a step complete or incomplete (with UC-10 Alt Flow 5a dependency validation).
 */
async function toggleStep(req, res) {
  try {
    const userId = req.user.id;
    const planId = Number(req.params.planId);
    const stepId = req.params.stepId;
    const markCompleted = Boolean(req.body && req.body.isCompleted);

    try {
      const plan = await fetchDbPlanById(planId);
      if (!plan || Number(plan.userId) !== Number(userId)) {
        return res.status(404).json({ error: 'Plan not found' });
      }

      const validation = validateStepToggle(plan.steps, stepId, markCompleted);
      if (!validation.ok) {
        return res.status(validation.status).json({
          error: validation.messageEn,
          code: validation.code || 'STEP_VALIDATION_ERROR',
          requiredStepOrder: validation.requiredStepOrder,
          messageBn: validation.messageBn,
          messageEn: validation.messageEn,
        });
      }

      await pool.execute(
        'UPDATE plan_steps SET is_completed = ?, completed_at = ? WHERE id = ? AND plan_id = ?',
        [markCompleted ? 1 : 0, markCompleted ? new Date() : null, validation.target.id, planId]
      );

      const updated = await fetchDbPlanById(planId);
      await pool.execute(
        'UPDATE personal_plans SET progress_percent = ? WHERE id = ?',
        [updated.progressPercent, planId]
      );
      await syncDbReminders(updated);
      return res.json({ plan: updated });
    } catch (_dbErr) {
      const memPlan = inMemoryPlans.find(
        (p) => Number(p.id) === planId && Number(p.userId) === Number(userId)
      );
      if (!memPlan) {
        return res.status(404).json({ error: 'Plan not found' });
      }

      const validation = validateStepToggle(memPlan.steps, stepId, markCompleted);
      if (!validation.ok) {
        return res.status(validation.status).json({
          error: validation.messageEn,
          code: validation.code || 'STEP_VALIDATION_ERROR',
          requiredStepOrder: validation.requiredStepOrder,
          messageBn: validation.messageBn,
          messageEn: validation.messageEn,
        });
      }

      validation.target.isCompleted = markCompleted;
      validation.target.completedAt = markCompleted ? new Date().toISOString() : null;
      if (!markCompleted && memPlan.isCompleted) {
        memPlan.isCompleted = false;
        await updateRequestStatus(memPlan.requestId, userId, 'in_progress');
      }
      memPlan.progressPercent = computeProgress(memPlan.steps);
      memPlan.updatedAt = new Date().toISOString();
      saveFallbackStore(inMemoryPlans);
      return res.json({ plan: hydratePlan(memPlan) });
    }
  } catch (err) {
    console.error('[Plan Controller] toggleStep error:', err);
    return res.status(500).json({ error: 'Failed to update step status' });
  }
}

/**
 * PATCH /api/plans/:planId
 * FR17 & FR19: Save application reference number and/or toggle reminders/notifications.
 */
async function updatePlanSettings(req, res) {
  try {
    const userId = req.user.id;
    const planId = Number(req.params.planId);
    const { referenceNumber, notificationsEnabled } = req.body || {};

    const hasRef = Object.prototype.hasOwnProperty.call(req.body || {}, 'referenceNumber');
    const hasNotif = Object.prototype.hasOwnProperty.call(req.body || {}, 'notificationsEnabled');
    const cleanRef = hasRef ? (String(referenceNumber || '').trim() || null) : undefined;
    const cleanNotif = hasNotif ? Boolean(notificationsEnabled) : undefined;

    try {
      const plan = await fetchDbPlanById(planId);
      if (!plan || Number(plan.userId) !== Number(userId)) {
        return res.status(404).json({ error: 'Plan not found' });
      }

      const nextRef = hasRef ? cleanRef : plan.referenceNumber;
      const nextNotif = hasNotif ? (cleanNotif ? 1 : 0) : (plan.notificationsEnabled ? 1 : 0);

      await pool.execute(
        'UPDATE personal_plans SET reference_number = ?, notifications_enabled = ? WHERE id = ?',
        [nextRef, nextNotif, planId]
      );

      const updated = await fetchDbPlanById(planId);
      await syncDbReminders(updated);
      return res.json({ plan: updated });
    } catch (_dbErr) {
      const memPlan = inMemoryPlans.find(
        (p) => Number(p.id) === planId && Number(p.userId) === Number(userId)
      );
      if (!memPlan) {
        return res.status(404).json({ error: 'Plan not found' });
      }
      if (hasRef) memPlan.referenceNumber = cleanRef;
      if (hasNotif) memPlan.notificationsEnabled = cleanNotif;
      memPlan.updatedAt = new Date().toISOString();
      saveFallbackStore(inMemoryPlans);
      return res.json({ plan: hydratePlan(memPlan) });
    }
  } catch (err) {
    console.error('[Plan Controller] updatePlanSettings error:', err);
    return res.status(500).json({ error: 'Failed to update plan settings' });
  }
}

/**
 * POST /api/plans/:planId/complete
 * Mark a personal plan and its linked service request as completed (only when all steps are done).
 */
async function completePlan(req, res) {
  try {
    const userId = req.user.id;
    const planId = Number(req.params.planId);

    try {
      const plan = await fetchDbPlanById(planId);
      if (!plan || Number(plan.userId) !== Number(userId)) {
        return res.status(404).json({ error: 'Plan not found' });
      }
      if (plan.progressPercent < 100) {
        return res.status(409).json({
          error: 'Complete all steps before marking the plan complete.',
          messageBn: 'পরিকল্পনা সম্পন্ন করতে অনুগ্রহ করে আগে সকল ধাপ সম্পন্ন করুন।',
          messageEn: 'Complete all steps before marking the plan complete.',
        });
      }

      try {
        await pool.execute('UPDATE personal_plans SET is_completed = 1 WHERE id = ?', [planId]);
      } catch (_colErr) {
        try {
          await pool.execute('ALTER TABLE personal_plans ADD COLUMN is_completed TINYINT(1) NOT NULL DEFAULT 0');
          await pool.execute('UPDATE personal_plans SET is_completed = 1 WHERE id = ?', [planId]);
        } catch (_altErr) {
          // Request status still updates below
        }
      }
      await updateRequestStatus(plan.requestId, userId, 'completed');
      const updated = await fetchDbPlanById(planId);
      updated.isCompleted = true;
      return res.json({ plan: updated });
    } catch (_dbErr) {
      const memPlan = inMemoryPlans.find(
        (p) => Number(p.id) === planId && Number(p.userId) === Number(userId)
      );
      if (!memPlan) {
        return res.status(404).json({ error: 'Plan not found' });
      }
      const pct = computeProgress(memPlan.steps);
      if (pct < 100) {
        return res.status(409).json({
          error: 'Complete all steps before marking the plan complete.',
          messageBn: 'পরিকল্পনা সম্পন্ন করতে অনুগ্রহ করে আগে সকল ধাপ সম্পন্ন করুন।',
          messageEn: 'Complete all steps before marking the plan complete.',
        });
      }
      memPlan.isCompleted = true;
      memPlan.updatedAt = new Date().toISOString();
      saveFallbackStore(inMemoryPlans);
      await updateRequestStatus(memPlan.requestId, userId, 'completed');
      return res.json({ plan: hydratePlan(memPlan) });
    }
  } catch (err) {
    console.error('[Plan Controller] completePlan error:', err);
    return res.status(500).json({ error: 'Failed to complete plan' });
  }
}

module.exports = {
  generatePlan,
  listMyPlans,
  getPlanByRequest,
  toggleStep,
  updatePlanSettings,
  completePlan,
};
