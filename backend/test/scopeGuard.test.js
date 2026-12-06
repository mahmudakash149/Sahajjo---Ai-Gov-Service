const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const pool = require('../src/db');
const { isOutOfScopeQuery } = require('../src/utils/scopeGuard');
const { identifyServiceWithGemini, fallbackClassifier } = require('../src/services/geminiService');
const { getVerifiedChecklist } = require('../src/services/checklistService');
const { answerVerifiedQuestion, retrieveVerifiedRecords } = require('../src/services/qaService');

describe('Out-of-Scope / Extraterrestrial Guard (Request Triage + Verified Q&A)', () => {
  const originalExecute = pool.execute;
  const originalUseAi = process.env.USE_AI_SERVICE;

  beforeEach(() => {
    process.env.USE_AI_SERVICE = 'false';
    pool.execute = async () => {
      throw new Error('Mocked offline DB for unit test');
    };
  });

  afterEach(() => {
    pool.execute = originalExecute;
    if (originalUseAi === undefined) delete process.env.USE_AI_SERVICE;
    else process.env.USE_AI_SERVICE = originalUseAi;
  });

  it('rejects Moon / Mars / Chad / Mongol Groho queries in English, Banglish, and Bangla', () => {
    const blocked = [
      'moon e thakar jonno nid card baanbo?',
      'mars er jonno passport banaite ki lagbey?',
      'chad e jawar jonno passport lagbe',
      'chade thakar jonno nid card',
      'mongol grohe thakar jonno nid banabo',
      'mongol groho te jabo passport fee koto?',
      'চাঁদে থাকার জন্য এনআইডি কার্ড বানাবো কীভাবে?',
      'চাঁদ এ যাওয়ার পাসপোর্ট ফি কত?',
      'মঙ্গল গ্রহে যাওয়ার পাসপোর্ট বানাতে কী লাগবে?',
      'মঙ্গল গ্রহে থাকার জন্য এনআইডি কার্ড',
      'মঙ্গলে জমি কেনার ই-নামজারি ফি কত?',
    ];

    for (const q of blocked) {
      assert.equal(isOutOfScopeQuery(q), true, `Expected out-of-scope for: ${q}`);
    }
  });

  it('does NOT falsely block valid Bangladesh districts/words like চাঁদপুর, chandpur, মঙ্গলবার, সংগ্রহ', () => {
    const allowed = [
      'চাঁদপুর থেকে পাসপোর্ট করবো কীভাবে?',
      'chandpur er nid correction office kothay?',
      'মঙ্গলবার নির্বাচন অফিস খোলা থাকে কি?',
      'জন্ম সনদ সংগ্রহ করার নিয়ম কী?',
      'নাগরিকত্ব সনদ ও এনআইডি সংশোধন করতে আগ্রহী',
    ];

    for (const q of allowed) {
      assert.equal(isOutOfScopeQuery(q), false, `False positive out-of-scope for: ${q}`);
    }
  });

  it('returns Not Verified / serviceId=0 in Request Triage (identifyServiceWithGemini + fallbackClassifier)', async () => {
    const queries = [
      'moon e thakar jonno nid card baanbo?',
      'mars er jonno passport banaite ki lagbey?',
      'চাঁদে যাওয়ার পাসপোর্ট বানাতে কী লাগবে?',
      'মঙ্গল গ্রহে থাকার এনআইডি কার্ড বানাবো',
    ];

    for (const q of queries) {
      const diag = await identifyServiceWithGemini(q, 'en');
      assert.equal(diag.serviceId, 0);
      assert.equal(diag.outOfScope, true);
      assert.equal(diag.isVerified, false);
      assert.deepEqual(diag.requiredDocuments, []);
      assert.deepEqual(diag.followUpQuestions, []);

      const fb = fallbackClassifier(q, 'bn');
      assert.equal(fb.serviceId, 0);
      assert.equal(fb.outOfScope, true);
      assert.equal(fb.isVerified, false);
    }

    const checklist = await getVerifiedChecklist(0, 'new', 'en');
    assert.equal(checklist.isVerified, false);
    assert.deepEqual(checklist.documents, []);
    assert.deepEqual(checklist.fees, []);
  });

  it('returns Not Verified in FR8-FR10 Verified Q&A even if NID/Passport words are present', async () => {
    const queries = [
      'moon e thakar jonno nid card baanbo?',
      'mars er jonno passport banaite ki lagbey?',
      'চাঁদে থাকার জন্য এনআইডি কার্ড বানাবো',
      'মঙ্গল গ্রহে যাওয়ার পাসপোর্ট ফি কত?',
    ];

    for (const q of queries) {
      const records = await retrieveVerifiedRecords(q, 3);
      assert.deepEqual(records, [], `Expected 0 records for: ${q}`);

      const resBn = await answerVerifiedQuestion(q, 'bn');
      assert.equal(resBn.isVerified, false);
      assert.deepEqual(resBn.sources, []);

      const resEn = await answerVerifiedQuestion(q, 'en');
      assert.equal(resEn.isVerified, false);
      assert.deepEqual(resEn.sources, []);
    }
  });

  it('enforces out-of-scope guard across ALL 5 RAG-supported services while returning coming-soon/0 for 6..8 and out-of-scope', async () => {
    const valid5 = [
      { id: 1, q: 'বাচ্চার জন্ম নিবন্ধন করবো' },
      { id: 2, q: 'এনআইডি কার্ড সংশোধন করবো' },
      { id: 3, q: 'নতুন ই-পাসপোর্ট আবেদন করবো' },
      { id: 4, q: 'জমির ই-নামজারি বা খারিজ করবো' },
      { id: 5, q: 'দোকানের নতুন ট্রেড লাইসেন্স করবো' },
    ];
    for (const tc of valid5) {
      const fb = fallbackClassifier(tc.q, 'bn');
      assert.equal(fb.serviceId, tc.id, `Valid query failed for service ${tc.id}`);
      assert.equal(Boolean(fb.outOfScope), false);
    }

    const comingSoonServices = [
      'মৃত্যু নিবন্ধন সনদ করবো',
      'নতুন ড্রাইভিং লাইসেন্স করবো',
      'নতুন ই-টিআইএন নিবন্ধন করবো',
    ];
    for (const q of comingSoonServices) {
      const fb = fallbackClassifier(q, 'bn');
      assert.equal(fb.serviceId, 0, `Unsupported service should return 0: ${q}`);
      assert.equal(fb.outOfScope, true);
      assert.equal(fb.isVerified, false);
    }

    const all8OutOfScope = [
      'চাঁদে জন্ম নিবন্ধন করবো',
      'moon e nid banabo',
      'mars er jonno passport banabo',
      'মঙ্গল গ্রহে জমির নামজারি করবো',
      'chad e dokaner trade license korbo',
      'mars e mrittu nibondhon korbo',
      'mongol grohe driving license korbo',
      'moon e tin registration korbo',
    ];
    for (const q of all8OutOfScope) {
      const fb = fallbackClassifier(q, 'bn');
      assert.equal(fb.serviceId, 0, `Out-of-scope leaked on: ${q}`);
      assert.equal(fb.outOfScope, true);
      assert.equal(fb.isVerified, false);

      const qa = await answerVerifiedQuestion(q, 'bn');
      assert.equal(qa.isVerified, false, `Q&A leaked on: ${q}`);
    }
  });
});
