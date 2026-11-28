const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const pool = require('../src/db');
const { inferCaseType, getVerifiedChecklist } = require('../src/services/checklistService');

describe('FR7 Verified Document, Fee & Office Checklist Service', () => {
  const originalExecute = pool.execute;

  beforeEach(() => {
    // Force fallback store during unit tests so tests are deterministic without live MySQL
    pool.execute = async () => {
      throw new Error('Mocked offline DB for unit test');
    };
  });

  afterEach(() => {
    pool.execute = originalExecute;
  });

  describe('inferCaseType', () => {
    it('detects renewal from Bangla and English answers', () => {
      assert.equal(inferCaseType([{ answer: 'পাসপোর্ট নবায়ন' }], '', 3), 'renewal');
      assert.equal(inferCaseType([{ answer: 'License Renewal' }], '', 5), 'renewal');
    });

    it('detects correction from Bangla and English answers', () => {
      assert.equal(inferCaseType([{ answer: 'নাম সংশোধন' }], '', 2), 'correction');
      assert.equal(inferCaseType([{ answer: 'Address change / correction' }], '', 1), 'correction');
    });

    it('detects new application from Bangla and English answers', () => {
      assert.equal(inferCaseType([{ answer: 'নতুন আবেদন' }], '', 1), 'new');
      assert.equal(inferCaseType([{ answer: 'New application' }], '', 3), 'new');
    });
  });

  describe('getVerifiedChecklist', () => {
    it('returns verified documents, fees, office, sourceLink & lastVerifiedAt for NID Correction (serviceId=2, correction)', async () => {
      const checklist = await getVerifiedChecklist(2, 'correction', 'en');
      assert.equal(checklist.isVerified, true);
      assert.equal(checklist.notVerifiedMessage, null);
      assert.equal(checklist.caseType, 'correction');
      assert.ok(checklist.documents.length >= 2);
      assert.equal(checklist.fees.length, 1);
      assert.equal(checklist.fees[0].amountBdt, 230);
      assert.equal(checklist.offices.length, 1);
      assert.equal(checklist.verification.isVerified, true);
      assert.ok(checklist.verification.sourceLink.includes('nidw.gov.bd'));
      assert.ok(checklist.verification.lastVerifiedAt);
    });

    it('returns verified checklist in Bangla for e-Mutation (serviceId=4, new)', async () => {
      const checklist = await getVerifiedChecklist(4, 'new', 'bn');
      assert.equal(checklist.isVerified, true);
      assert.equal(checklist.fees[0].amountBdt, 1170);
      assert.ok(checklist.verification.sourceLink.includes('mutation.land.gov.bd'));
      assert.ok(checklist.offices[0].name.includes('ভূমি'));
    });

    it('returns isVerified: false and does not guess for unverified services (UC-05 Alt Flow 9a)', async () => {
      const checklist = await getVerifiedChecklist(7, 'new', 'en');
      assert.equal(checklist.isVerified, false);
      assert.ok(checklist.notVerifiedMessage.toLowerCase().includes('not verified'));
      assert.deepEqual(checklist.documents, []);
      assert.deepEqual(checklist.fees, []);
      assert.deepEqual(checklist.offices, []);
      assert.equal(checklist.verification.sourceLink, null);
    });

    it('returns isVerified: false when DB is online but has no matching verified rows', async () => {
      pool.execute = async () => [[], []];
      const checklist = await getVerifiedChecklist(99, 'new', 'bn');
      assert.equal(checklist.isVerified, false);
      assert.ok(checklist.notVerifiedMessage.includes('যাচাইকৃত'));
      assert.deepEqual(checklist.documents, []);
      assert.deepEqual(checklist.fees, []);
    });
  });
});
