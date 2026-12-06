const test = require('node:test');
const assert = require('node:assert/strict');
const pool = require('../src/db');
const adminCtrl = require('../src/controllers/adminController');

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

test('Admin Checklist & Fee Editor + Unverified Questions work offline via fallback', async () => {
  const origExecute = pool.execute;
  pool.execute = async () => {
    throw new Error('MySQL offline for unit test');
  };

  try {
    // 1. Fetch checklists for serviceId=2
    const resList = mockRes();
    await adminCtrl.getChecklists({ query: { serviceId: '2' } }, resList, (e) => { throw e; });
    assert.equal(resList.statusCode, 200);
    assert.ok(resList.body.documents.length >= 1);
    assert.ok(resList.body.fees.length >= 1);
    assert.ok(resList.body.offices.length >= 1);

    // 2. Add and delete a checklist document
    const resAddDoc = mockRes();
    await adminCtrl.upsertChecklistDocument(
      { params: {}, body: { serviceId: 2, caseType: 'correction', nameBn: 'নতুন নথি', nameEn: 'New Doc' } },
      resAddDoc,
      (e) => { throw e; }
    );
    assert.equal(resAddDoc.statusCode, 201);
    assert.ok(resAddDoc.body.id);

    const resDelDoc = mockRes();
    await adminCtrl.deleteChecklistDocument(
      { params: { id: String(resAddDoc.body.id) } },
      resDelDoc,
      (e) => { throw e; }
    );
    assert.equal(resDelDoc.statusCode, 200);

    // 3. Add a fee item
    const resAddFee = mockRes();
    await adminCtrl.upsertChecklistFee(
      { params: {}, body: { serviceId: 3, caseType: 'new', amountBdt: 4025, labelBn: 'পাসপোর্ট ফি', labelEn: 'Passport Fee' } },
      resAddFee,
      (e) => { throw e; }
    );
    assert.equal(resAddFee.statusCode, 201);

    // 4. Unverified questions endpoint
    const resUnverified = mockRes();
    await adminCtrl.getUnverifiedQuestions({}, resUnverified, (e) => { throw e; });
    assert.equal(resUnverified.statusCode, 200);
    assert.ok(Array.isArray(resUnverified.body.questions));
  } finally {
    pool.execute = origExecute;
  }
});
