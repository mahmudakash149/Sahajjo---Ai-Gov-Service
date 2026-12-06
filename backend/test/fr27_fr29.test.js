const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const jwt = require('jsonwebtoken');

const pool = require('../src/db');
const config = require('../src/config');
const { requireAuth, requireAdmin } = require('../src/middleware/auth');
const adminCtrl = require('../src/controllers/adminController');
const {
  getPrerequisites,
  getPaymentGuidance,
  getVerifiedChecklist,
} = require('../src/services/checklistService');
const { FALLBACK_SERVICES } = require('../src/controllers/serviceController');
const { isPaymentStepTitle } = require('../src/services/planService');
const {
  listAllRecords,
  loadActiveRecords,
  createRecord,
  updateRecord,
  setRecordStatus,
} = require('../src/services/recordStore');

describe('FR27-FR29 Offline-Capable Features Test Suite', () => {
  const originalExecute = pool.execute;
  const originalNodeEnv = process.env.NODE_ENV;
  let tempDir;
  let tempStorePath;

  beforeEach(() => {
    process.env.NODE_ENV = 'test';
    pool.execute = async () => {
      throw new Error('Mocked offline MySQL for FR27-FR29 tests');
    };
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sahajjo-fr27-'));
    tempStorePath = path.join(tempDir, 'service_records_store.json');
  });

  afterEach(() => {
    pool.execute = originalExecute;
    if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = originalNodeEnv;
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('FR28: returns ordered cross-service prerequisites offline (e.g., Passport -> Birth Reg -> NID)', async () => {
    const passportPrereqs = await getPrerequisites(3, 'new', 'en');
    assert.ok(passportPrereqs.length >= 2);
    assert.equal(passportPrereqs[0].stepOrder, 1);
    assert.equal(passportPrereqs[0].prerequisiteServiceId, 1);
    assert.equal(passportPrereqs[1].stepOrder, 2);
    assert.equal(passportPrereqs[1].prerequisiteServiceId, 2);
    assert.ok(passportPrereqs[0].officialLink.startsWith('https://'));
    assert.ok(Array.isArray(passportPrereqs[0].steps) && passportPrereqs[0].steps.length >= 2);
    assert.ok(Array.isArray(passportPrereqs[0].stepsBn) && passportPrereqs[0].stepsBn.length >= 2);
    assert.ok(Array.isArray(passportPrereqs[0].stepsEn) && passportPrereqs[0].stepsEn.length >= 2);

    const nidPrereqs = await getPrerequisites(2, 'new', 'bn');
    assert.ok(nidPrereqs.length >= 1);
    assert.equal(nidPrereqs[0].prerequisiteServiceId, 1);
    assert.ok(Array.isArray(nidPrereqs[0].steps) && nidPrereqs[0].steps.length >= 2);

    const outOfScopePrereqs = await getPrerequisites(0, 'new', 'en');
    assert.deepEqual(outOfScopePrereqs, []);
  });

  it('FR29: returns verified fee breakdown, payment methods, steps & troubleshooting offline for all 8 services', async () => {
    for (let sid = 1; sid <= 8; sid++) {
      const pgBn = await getPaymentGuidance(sid, 'new', 'bn');
      const pgEn = await getPaymentGuidance(sid, 'new', 'en');
      assert.ok(pgBn && pgEn, `Missing payment guidance for service ${sid}`);
      assert.ok(pgBn.feeBreakdown.length >= 1);
      assert.ok(pgEn.paymentMethods.length >= 1);
      assert.ok(pgEn.paymentSteps.length >= 1);
      assert.ok(pgEn.statusCheckUrl.startsWith('https://'));
      assert.ok(pgBn.troubleshooting.length > 10);
    }

    const checklist = await getVerifiedChecklist(4, 'new', 'en');
    assert.equal(checklist.isVerified, true);
    assert.ok(checklist.prerequisites.length >= 1);
    assert.ok(checklist.paymentGuidance.paymentMethods.includes('EkPay'));

    assert.equal(FALLBACK_SERVICES.length, 5);
    for (const svc of FALLBACK_SERVICES) {
      assert.ok(svc.prerequisites, `Catalog service ${svc.id} missing prerequisites`);
      assert.ok(svc.paymentGuidance, `Catalog service ${svc.id} missing paymentGuidance`);
    }
  });

  it('FR27: recordStore supports offline add, edit, archive & restore without DB', async () => {
    const initial = await listAllRecords({ status: 'active', storePath: tempStorePath });
    assert.equal(initial.length, 100);

    const { record: added } = await createRecord(
      {
        serviceId: 3,
        caseType: 'new',
        recordType: 'rule',
        keywords: 'test keyword',
        contentBn: 'যাচাইকৃত টেস্ট তথ্য।',
        contentEn: 'Verified test rule.',
        sourceName: 'DIP Official',
        officialLink: 'https://www.epassport.gov.bd',
        verificationDate: '2026-12-01',
      },
      { storePath: tempStorePath }
    );
    assert.equal(added.id, 101);
    assert.equal(added.status, 'active');

    const edited = await updateRecord(
      101,
      { contentEn: 'Updated verified test rule.' },
      { storePath: tempStorePath }
    );
    assert.equal(edited.record.contentEn, 'Updated verified test rule.');

    const archived = await setRecordStatus(101, 'archived', { storePath: tempStorePath });
    assert.equal(archived.record.status, 'archived');

    const activeAfterArchive = await loadActiveRecords(tempStorePath);
    assert.equal(activeAfterArchive.some((r) => r.id === 101), false);

    const restored = await setRecordStatus(101, 'active', { storePath: tempStorePath });
    assert.equal(restored.record.status, 'active');
    const activeAfterRestore = await loadActiveRecords(tempStorePath);
    assert.equal(activeAfterRestore.some((r) => r.id === 101), true);
  });

  it('FR27: admin middleware & controller enforce admin role (403 for citizen) and validate sourceLink & verificationDate', async () => {
    const citizenToken = jwt.sign({ role: 'citizen' }, config.jwt.secret, {
      algorithm: 'HS256',
      subject: '10',
      expiresIn: '1h',
    });
    const adminToken = jwt.sign({ role: 'admin' }, config.jwt.secret, {
      algorithm: 'HS256',
      subject: '1',
      expiresIn: '1h',
    });

    const makeRes = () => {
      const out = { statusCode: 200, body: null };
      out.status = (code) => {
        out.statusCode = code;
        return out;
      };
      out.json = (data) => {
        out.body = data;
        return out;
      };
      return out;
    };

    // 1. Citizen token passes requireAuth but is blocked (403) by requireAdmin
    const citizenReq = { headers: { authorization: `Bearer ${citizenToken}` } };
    const citizenRes = makeRes();
    let nextCalled = false;
    requireAuth(citizenReq, citizenRes, () => {
      requireAdmin(citizenReq, citizenRes, () => {
        nextCalled = true;
      });
    });
    assert.equal(nextCalled, false);
    assert.equal(citizenRes.statusCode, 403);

    // 2. Admin token passes requireAuth + requireAdmin
    const adminReq = { headers: { authorization: `Bearer ${adminToken}` } };
    const adminAuthRes = makeRes();
    let adminAllowed = false;
    requireAuth(adminReq, adminAuthRes, () => {
      requireAdmin(adminReq, adminAuthRes, () => {
        adminAllowed = true;
      });
    });
    assert.equal(adminAllowed, true);

    // 3. adminCtrl.getRecords returns >= 100 verified records offline
    const listRes = makeRes();
    await adminCtrl.getRecords({ query: { status: 'all' } }, listRes, (err) => {
      throw err;
    });
    assert.equal(listRes.statusCode, 200);
    assert.ok(Array.isArray(listRes.body.records));
    assert.ok(listRes.body.records.length >= 100);

    // 4. adminCtrl.addRecord rejects invalid officialLink URL with 400
    const badRes = makeRes();
    await adminCtrl.addRecord(
      {
        body: {
          serviceId: 1,
          contentBn: 'টেস্ট',
          contentEn: 'Test',
          sourceName: 'BDRIS',
          officialLink: 'not-a-valid-url',
          verificationDate: '2026-12-01',
        },
      },
      badRes,
      (err) => {
        throw err;
      }
    );
    assert.equal(badRes.statusCode, 400);
  });

  it('Plan payment detection does not misclassify Bangla "অফিসে" (office) as "ফি" (fee)', () => {
    assert.equal(
      isPaymentStepTitle('Election Office Verification & Collection', 'নির্বাচন অফিসে যাচাই ও এনআইডি গ্রহণ'),
      false
    );
    assert.equal(
      isPaymentStepTitle('Pay Official NID Fee', 'সংশোধন ফি পরিশোধ (বিকাশ/নগদ/রকেট)'),
      true
    );
  });
});
