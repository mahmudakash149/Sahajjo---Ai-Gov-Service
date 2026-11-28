const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const pool = require('../src/db');
const { retrieveVerifiedRecords, answerVerifiedQuestion } = require('../src/services/qaService');

describe('FR8-FR10 Verified Q&A (RAG Knowledge Base) Test Suite', () => {
  const originalExecute = pool.execute;

  beforeEach(() => {
    pool.execute = async () => {
      throw new Error('Mocked offline DB for unit test');
    };
  });

  afterEach(() => {
    pool.execute = originalExecute;
  });

  it('FR8: retrieves relevant verified records for NID correction fee in Bangla', async () => {
    const records = await retrieveVerifiedRecords('এনআইডি সংশোধন ফি কত টাকা?');
    assert.ok(records.length >= 1);
    assert.equal(records[0].serviceId, 2);
  });

  it('FR8 + FR9: returns verified answer with sourceName, officialLink, and verificationDate', async () => {
    const res = await answerVerifiedQuestion('What is the e-Mutation fee?', 'en');
    assert.equal(res.isVerified, true);
    assert.ok(res.answer.includes('1,170'));
    assert.ok(res.sources.length >= 1);
    assert.equal(res.sources[0].sourceName, 'Ministry of Land (e-Mutation)');
    assert.equal(res.sources[0].officialLink, 'https://mutation.land.gov.bd');
    assert.equal(res.sources[0].verificationDate, '2026-09-18');
  });

  it('FR10: returns Not Verified and empty sources when no matching record exists (no guessing)', async () => {
    const res = await answerVerifiedQuestion('How do I apply for a space tourism visa to Mars?', 'en');
    assert.equal(res.isVerified, false);
    assert.ok(res.answer.toLowerCase().includes('not verified'));
    assert.deepEqual(res.sources, []);
    assert.deepEqual(res.recordIds, []);
  });

  it('FR10: returns Bangla Not Verified message for unverified Bangla query', async () => {
    const res = await answerVerifiedQuestion('মঙ্গল গ্রহে যাওয়ার ভিসা ফি কত?', 'bn');
    assert.equal(res.isVerified, false);
    assert.ok(res.answer.includes('যাচাইকৃত নয়'));
    assert.deepEqual(res.sources, []);
  });
});
