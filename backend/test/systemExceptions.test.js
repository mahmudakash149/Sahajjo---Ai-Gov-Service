const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const config = require('../src/config');
const pool = require('../src/db');
const { requireAuth, requireAdmin } = require('../src/middleware/auth');
const adminCtrl = require('../src/controllers/adminController');
const planCtrl = require('../src/controllers/planController');
const qaCtrl = require('../src/controllers/qaController');
const docCtrl = require('../src/controllers/documentController');
const { computeProgress, getNextRecommendedAction, validateStepToggle } = require('../src/services/planService');
const { fallbackClassifier } = require('../src/services/geminiService');

function mockRes() {
  return {
    statusCode: 200,
    body: null,
    status(c) {
      this.statusCode = c;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

test('Auth & RBAC Exceptions: missing token, invalid token, and non-admin access are rejected', () => {
  // 1. Missing Authorization header -> 401
  const res1 = mockRes();
  let nextCalled = false;
  requireAuth({ headers: {} }, res1, () => { nextCalled = true; });
  assert.equal(nextCalled, false);
  assert.equal(res1.statusCode, 401);

  // 2. Tampered token -> 401
  const res2 = mockRes();
  requireAuth({ headers: { authorization: 'Bearer invalid.jwt.token' } }, res2, () => { nextCalled = true; });
  assert.equal(nextCalled, false);
  assert.equal(res2.statusCode, 401);

  // 3. Valid citizen token hitting requireAdmin -> 403
  const citizenToken = jwt.sign({ sub: 99, role: 'citizen' }, config.jwt.secret, { expiresIn: '1h' });
  const req3 = { headers: { authorization: `Bearer ${citizenToken}` } };
  const res3 = mockRes();
  requireAuth(req3, res3, () => {
    requireAdmin(req3, res3, () => { nextCalled = true; });
  });
  assert.equal(nextCalled, false);
  assert.equal(res3.statusCode, 403);
});

test('Admin Self-Protection & Validation Exceptions', async () => {
  // 1. Admin cannot demote themselves
  const resRole = mockRes();
  await adminCtrl.updateUserRole(
    { params: { id: '1' }, user: { id: 1, role: 'admin' }, body: { role: 'citizen' } },
    resRole,
    (e) => { throw e; }
  );
  assert.equal(resRole.statusCode, 400);

  // 2. Admin cannot lock themselves
  const resLock = mockRes();
  await adminCtrl.toggleUserLock(
    { params: { id: '1' }, user: { id: 1, role: 'admin' }, body: { locked: true } },
    resLock,
    (e) => { throw e; }
  );
  assert.equal(resLock.statusCode, 400);

  // 3. Invalid checklist document payload -> 400
  const resDocBad = mockRes();
  await adminCtrl.upsertChecklistDocument(
    { params: {}, body: { serviceId: 99, nameBn: '', nameEn: '' } },
    resDocBad,
    (e) => { throw e; }
  );
  assert.equal(resDocBad.statusCode, 400);

  // 4. Invalid checklist document ID on delete -> 400
  const resDelBad = mockRes();
  await adminCtrl.deleteChecklistDocument(
    { params: { id: 'abc' } },
    resDelBad,
    (e) => { throw e; }
  );
  assert.equal(resDelBad.statusCode, 400);
});

test('Personal Plan Edge Cases & Exceptions (offline fallback, dependency 409, premature complete 409)', async () => {
  const origExecute = pool.execute;
  pool.execute = async () => {
    throw new Error('MySQL offline for exception test');
  };

  try {
    // Empty steps edge case
    assert.equal(computeProgress([]), 0);
    assert.equal(getNextRecommendedAction([]).isAllDone, true);
    assert.equal(validateStepToggle([], 1, true).status, 404);

    // Generate plan offline
    const resGen = mockRes();
    await planCtrl.generatePlan(
      { user: { id: 9999 }, body: { requestId: 99991, serviceId: 3, caseType: 'new' } },
      resGen
    );
    assert.equal(resGen.statusCode, 201);
    const plan = resGen.body.plan;
    assert.ok(plan.steps.length >= 4);
    assert.ok(plan.steps.some((s) => s.isPaymentStep));

    // Attempting to complete plan before 100% -> 409
    const resPremature = mockRes();
    await planCtrl.completePlan(
      { user: { id: 9999 }, params: { planId: String(plan.id) } },
      resPremature
    );
    assert.equal(resPremature.statusCode, 409);

    // Attempting to complete step 2 before step 1 -> 409
    const resSkip = mockRes();
    await planCtrl.toggleStep(
      { user: { id: 9999 }, params: { planId: String(plan.id), stepId: String(plan.steps[1].id) }, body: { isCompleted: true } },
      resSkip
    );
    assert.equal(resSkip.statusCode, 409);
    assert.equal(resSkip.body.code, 'DEPENDENCY_NOT_MET');

    // Nonexistent / unauthorized plan -> 404
    const resWrongUser = mockRes();
    await planCtrl.completePlan(
      { user: { id: 8888 }, params: { planId: String(plan.id) } },
      resWrongUser
    );
    assert.equal(resWrongUser.statusCode, 404);
  } finally {
    pool.execute = origExecute;
  }
});

test('Q&A & Document Deletion Exceptions', async () => {
  const origExecute = pool.execute;
  pool.execute = async () => {
    throw new Error('MySQL offline for exception test');
  };

  try {
    // Q&A too short -> 400
    const resShortQa = mockRes();
    await qaCtrl.askQuestion({ user: { id: 1 }, body: { question: 'hi', language: 'en' } }, resShortQa, (e) => { throw e; });
    assert.equal(resShortQa.statusCode, 400);

    // Unsupported service in triage -> serviceId 0 ("Coming Soon")
    const unsupported = fallbackClassifier('I want to apply for a driving license', 'en');
    assert.equal(unsupported.serviceId, 0);
    assert.equal(unsupported.outOfScope, true);

    // Bulk document deletion offline -> 200
    const resDelAll = mockRes();
    await docCtrl.deleteAllMyDocuments({ user: { id: 77777 } }, resDelAll, (e) => { throw e; });
    assert.equal(resDelAll.statusCode, 200);
    assert.equal(resDelAll.body.deletedCount, 0);
  } finally {
    pool.execute = origExecute;
  }
});
