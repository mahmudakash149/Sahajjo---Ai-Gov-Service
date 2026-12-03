const test = require('node:test');
const assert = require('node:assert/strict');
const {
  generatePlanTemplate,
  computeProgress,
  getNextRecommendedAction,
  buildPendingReminders,
  validateStepToggle,
} = require('../src/services/planService');

test('FR16: generatePlanTemplate builds ordered service-specific steps with readiness context', () => {
  const plan = generatePlanTemplate({
    serviceId: 3, // Passport Services
    caseType: 'new',
    userAnswers: { passportType: '48-page' },
    uploadedDocs: [{ id: 1, docType: 'nid' }],
    readinessReport: { missingDocuments: ['birth_cert'], mismatches: [] },
  });

  assert.equal(plan.serviceId, 3);
  assert.equal(plan.caseType, 'new');
  assert.equal(plan.progressPercent, 0);
  assert.ok(plan.steps.length >= 4);
  assert.equal(plan.steps[0].stepOrder, 1);
  assert.match(plan.steps[0].descriptionEn, /1 missing item/);
  assert.ok(plan.steps.every((s, idx) => s.stepOrder === idx + 1));
  assert.ok(plan.steps.some((s) => s.portalUrl && s.portalUrl.includes('epassport.gov.bd')));
});

test('FR17: computeProgress and validateStepToggle enforce dependency order (UC-10 Alt Flow 5a)', () => {
  const template = generatePlanTemplate({ serviceId: 1, caseType: 'new' });
  const steps = template.steps.map((s, i) => ({ ...s, id: i + 100 }));

  assert.equal(computeProgress(steps), 0);

  // Attempting to complete step 2 before step 1 must return 409 DEPENDENCY_NOT_MET
  const blocked = validateStepToggle(steps, steps[1].id, true);
  assert.equal(blocked.ok, false);
  assert.equal(blocked.status, 409);
  assert.equal(blocked.code, 'DEPENDENCY_NOT_MET');
  assert.equal(blocked.requiredStepOrder, 1);

  // Completing step 1 is allowed
  const okStep1 = validateStepToggle(steps, steps[0].id, true);
  assert.equal(okStep1.ok, true);
  steps[0].isCompleted = true;

  assert.ok(computeProgress(steps) > 0);

  // Now completing step 2 is allowed
  const okStep2 = validateStepToggle(steps, steps[1].id, true);
  assert.equal(okStep2.ok, true);
});

test('FR18: getNextRecommendedAction returns first incomplete step whose predecessor is complete', () => {
  const template = generatePlanTemplate({ serviceId: 2, caseType: 'correction' });
  const steps = template.steps.map((s, i) => ({ ...s, id: i + 200 }));

  const first = getNextRecommendedAction(steps);
  assert.equal(first.isAllDone, false);
  assert.equal(first.stepOrder, 1);

  steps[0].isCompleted = true;
  const second = getNextRecommendedAction(steps);
  assert.equal(second.isAllDone, false);
  assert.equal(second.stepOrder, 2);

  for (const s of steps) s.isCompleted = true;
  const done = getNextRecommendedAction(steps);
  assert.equal(done.isAllDone, true);
  assert.equal(done.stepOrder, null);
});

test('FR19: buildPendingReminders respects notificationsEnabled toggle (Alt Flow 9a)', () => {
  const template = generatePlanTemplate({ serviceId: 4, caseType: 'new' });
  template.steps = template.steps.map((s, i) => ({ ...s, id: i + 300 }));
  template.steps[0].isCompleted = true;

  // Notifications ON
  const withPush = buildPendingReminders({ ...template, notificationsEnabled: true });
  assert.equal(withPush.length, template.steps.length - 1);
  assert.equal(withPush[0].stepOrder, 2);
  assert.equal(withPush[0].isNextAction, true);
  assert.equal(withPush[0].deliveryChannel, 'push_and_in_app');

  // Notifications OFF -> in_app_only
  const inAppOnly = buildPendingReminders({ ...template, notificationsEnabled: false });
  assert.equal(inAppOnly.length, template.steps.length - 1);
  assert.ok(inAppOnly.every((r) => r.deliveryChannel === 'in_app_only'));
});
