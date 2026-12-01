const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const pool = require('../src/db');
const { retrieveVerifiedRecords, answerVerifiedQuestion } = require('../src/services/qaService');

// SRS NFR5 (Section 6, p. 9 & Section 7.5.5, p. 21):
// Evaluate RAG on 50 Bangla questions + 10 unanswerable questions.
// Targets: Top-3 retrieval >= 85%, Right source >= 80%, Not Verified on unanswerable >= 90%.

const BANGA_TEST_CASES = [
  // Birth Registration (serviceId: 1) — 10 questions
  { q: '৪৫ দিনের মধ্যে জন্ম নিবন্ধন করতে কত টাকা লাগে?', expectedServiceId: 1, expectedSource: 'BDRIS' },
  { q: 'জন্ম নিবন্ধনের জন্ম তারিখ সংশোধন ফি কত?', expectedServiceId: 1, expectedSource: 'BDRIS' },
  { q: 'নতুন জন্ম নিবন্ধনের অনলাইন আবেদন কোন ওয়েবসাইটে করবো?', expectedServiceId: 1, expectedSource: 'BDRIS' },
  { q: 'নবজাতক শিশুর জন্ম নিবন্ধন করতে কী কী কাগজ লাগে?', expectedServiceId: 1, expectedSource: 'BDRIS' },
  { q: '১৮ বছরের বেশি বয়সীদের জন্ম নিবন্ধন করতে কী লাগে?', expectedServiceId: 1, expectedSource: 'BDRIS' },
  { q: '১৭ ডিজিটের জন্ম সনদ অনলাইনে কীভাবে যাচাই করবো?', expectedServiceId: 1, expectedSource: 'BDRIS' },
  { q: 'জন্ম নিবন্ধনে পিতা মাতার নাম সংশোধনে কী লাগে?', expectedServiceId: 1, expectedSource: 'BDRIS' },
  { q: 'জন্ম সনদ হারিয়ে গেলে দ্বি-নকল কপি পেতে ফি কত?', expectedServiceId: 1, expectedSource: 'BDRIS' },
  { q: 'জন্ম নিবন্ধন সংশোধন আবেদন কে অনুমোদন করেন?', expectedServiceId: 1, expectedSource: 'BDRIS' },
  { q: 'জন্ম নিবন্ধন হাতে পেতে কত দিন সময় লাগে?', expectedServiceId: 1, expectedSource: 'BDRIS' },

  // NID & Voter Services (serviceId: 2) — 10 questions
  { q: 'এনআইডি সংশোধন ফি কত টাকা?', expectedServiceId: 2, expectedSource: 'NIDW' },
  { q: 'এনআইডিতে ঠিকানা পরিবর্তন ফরম ১৩ কীভাবে জমা দেবো?', expectedServiceId: 2, expectedSource: 'NIDW' },
  { q: 'নতুন ভোটার নিবন্ধন করতে কত টাকা ফি লাগে?', expectedServiceId: 2, expectedSource: 'NIDW' },
  { q: 'নতুন ভোটার হতে কী কী কাগজপত্র লাগে?', expectedServiceId: 2, expectedSource: 'NIDW' },
  { q: 'এনআইডি কার্ডে নাম সংশোধন করতে কী কাগজ লাগে?', expectedServiceId: 2, expectedSource: 'NIDW' },
  { q: 'এনআইডিতে জন্ম তারিখ সংশোধনের প্রমাণপত্র কী লাগে?', expectedServiceId: 2, expectedSource: 'NIDW' },
  { q: 'হারানো এনআইডি কার্ড তুলতে জিডি ও ফি কত?', expectedServiceId: 2, expectedSource: 'NIDW' },
  { q: 'এনআইডি হেল্পলাইন নম্বর কত?', expectedServiceId: 2, expectedSource: 'NIDW' },
  { q: 'অনলাইন এনআইডি কপি এনআইডি ওয়ালেট দিয়ে ডাউনলোড করা যায়?', expectedServiceId: 2, expectedSource: 'NIDW' },
  { q: 'স্মার্ট কার্ড পাওয়া গেছে কিনা এসএমএস দিয়ে কীভাবে জানবো?', expectedServiceId: 2, expectedSource: 'NIDW' },

  // e-Passport (serviceId: 3) — 10 questions
  { q: '৪৮ পাতার ৫ বছর মেয়াদি ই পাসপোর্ট ফি কত?', expectedServiceId: 3, expectedSource: 'Passports' },
  { q: '৬৪ পাতার ই পাসপোর্ট ফি কত টাকা?', expectedServiceId: 3, expectedSource: 'Passports' },
  { q: 'ই পাসপোর্ট করতে কী কী কাগজপত্র লাগে?', expectedServiceId: 3, expectedSource: 'Passports' },
  { q: 'ই পাসপোর্ট অনলাইন আবেদন কোন ওয়েবসাইটে করবো?', expectedServiceId: 3, expectedSource: 'Passports' },
  { q: 'পুরোনো পাসপোর্ট নবায়ন বা রিনিউ করতে কী লাগে?', expectedServiceId: 3, expectedSource: 'Passports' },
  { q: '১৮ বছরের নিচে শিশুদের পাসপোর্ট মেয়াদ কত বছর?', expectedServiceId: 3, expectedSource: 'Passports' },
  { q: 'পাসপোর্ট নবায়নে কি পুলিশ ভেরিফিকেশন লাগে?', expectedServiceId: 3, expectedSource: 'Passports' },
  { q: 'সরকারি চাকরিজীবীর পাসপোর্টে কি এনওসি বা জিও লাগে?', expectedServiceId: 3, expectedSource: 'Passports' },
  { q: 'ই পাসপোর্ট স্ট্যাটাস অনলাইনে কীভাবে চেক করবো?', expectedServiceId: 3, expectedSource: 'Passports' },
  { q: 'ই পাসপোর্ট ডেলিভারি পেতে কত কর্মদিবস লাগে?', expectedServiceId: 3, expectedSource: 'Passports' },

  // e-Mutation (serviceId: 4) — 10 questions
  { q: 'ই নামজারি বা খারিজ করতে সরকারি ফি কত টাকা?', expectedServiceId: 4, expectedSource: 'Ministry of Land' },
  { q: 'ই নামজারি করতে কী কী কাগজপত্র ও দলিল লাগে?', expectedServiceId: 4, expectedSource: 'Ministry of Land' },
  { q: 'জমির ই নামজারি অনলাইনে কোন লিংকে আবেদন করবো?', expectedServiceId: 4, expectedSource: 'Ministry of Land' },
  { q: 'নামজারি ডিসিআর ফি ১১০০ টাকা কখন দিতে হয়?', expectedServiceId: 4, expectedSource: 'Ministry of Land' },
  { q: 'ওয়ারিশ সূত্রে জমির নামজারি করতে কী কী লাগে?', expectedServiceId: 4, expectedSource: 'Ministry of Land' },
  { q: 'জমির নামজারি কোন অফিসে ও কে অনুমোদন করেন?', expectedServiceId: 4, expectedSource: 'Ministry of Land' },
  { q: 'জমির খাজনা বকেয়া থাকলে কি নামজারি হয়?', expectedServiceId: 4, expectedSource: 'Ministry of Land' },
  { q: 'নামজারি আবেদন বাতিল হলে কার কাছে আপিল করবো?', expectedServiceId: 4, expectedSource: 'Ministry of Land' },
  { q: 'ভূমি সেবা কল সেন্টার ১৬১২২ নম্বরে কী সেবা পাওয়া যায়?', expectedServiceId: 4, expectedSource: 'Ministry of Land' },
  { q: 'বায়না দলিল দিয়ে কি জমির নামজারি করা যায়?', expectedServiceId: 4, expectedSource: 'Ministry of Land' },

  // Trade License (serviceId: 5) — 10 questions
  { q: 'নতুন ট্রেড লাইসেন্স করতে কী কী কাগজ ও ফি লাগে?', expectedServiceId: 5, expectedSource: 'Trade License' },
  { q: 'ট্রেড লাইসেন্স নবায়ন বা রিনিউ কবে করতে হয়?', expectedServiceId: 5, expectedSource: 'Trade License' },
  { q: 'ট্রেড লাইসেন্স নবায়ন করতে কী কী কাগজ লাগে?', expectedServiceId: 5, expectedSource: 'Trade License' },
  { q: 'লিমিটেড কোম্পানির ট্রেড লাইসেন্সে কী লাগে?', expectedServiceId: 5, expectedSource: 'Trade License' },
  { q: 'ই কমার্স অনলাইন ব্যবসার ট্রেড লাইসেন্স করা যায়?', expectedServiceId: 5, expectedSource: 'Trade License' },
  { q: 'ইউনিয়ন পরিষদ বা পৌরসভা থেকে ট্রেড লাইসেন্স কীভাবে নেবো?', expectedServiceId: 5, expectedSource: 'Trade License' },
  { q: 'ট্রেড লাইসেন্সের ঠিকানা বা ব্যবসার ধরন পরিবর্তন করবো কীভাবে?', expectedServiceId: 5, expectedSource: 'Trade License' },
  { q: 'নতুন ট্রেড লাইসেন্স পেতে কত দিন সময় লাগে?', expectedServiceId: 5, expectedSource: 'Trade License' },
  { q: 'ট্রেড লাইসেন্স করতে কি ই টিন বাধ্যতামূলক?', expectedServiceId: 5, expectedSource: 'Trade License' },
  { q: 'ট্রেড লাইসেন্স হারিয়ে গেলে ডুপ্লিকেট কপি কীভাবে পাবো?', expectedServiceId: 5, expectedSource: 'Trade License' },
];

const UNANSWERABLE_TEST_CASES = [
  'মঙ্গল গ্রহে যাওয়ার ভিসা ফি কত?',
  'চাঁদে জমি কেনার নামজারি ফি কত?',
  'আজ ঢাকায় আবহাওয়া কেমন থাকবে?',
  'ক্রিকেট বিশ্বকাপ কবে শুরু হবে?',
  'আইফোন ১৬ প্রো এর দাম কত টাকা?',
  'বিটকয়েন মাইনিং কীভাবে শুরু করবো?',
  'আমেরিকার গ্রিন কার্ড লটারি কবে?',
  'পাইথন প্রোগ্রামিং শেখার সেরা বই কোনটি?',
  'রকেট লঞ্চ করতে কত টাকা খরচ হয়?',
  'একটা নতুন কম্পিউটার কিনতে কোন প্রসেসর ভালো?',
];

describe('SRS NFR5: 50 Bangla Questions + 10 Unanswerable RAG Evaluation', () => {
  const originalExecute = pool.execute;
  const originalUseAi = process.env.USE_AI_SERVICE;

  beforeEach(() => {
    process.env.USE_AI_SERVICE = 'false';
    pool.execute = async () => {
      throw new Error('Offline evaluation mode');
    };
  });

  afterEach(() => {
    pool.execute = originalExecute;
    if (originalUseAi === undefined) delete process.env.USE_AI_SERVICE;
    else process.env.USE_AI_SERVICE = originalUseAi;
  });

  it('meets SRS NFR5 targets: >=85% top-3 retrieval, >=80% right source, >=90% Not Verified', async () => {
    let top3Hits = 0;
    let sourceHits = 0;

    for (const tc of BANGA_TEST_CASES) {
      const records = await retrieveVerifiedRecords(tc.q, 3);
      if (records.some((r) => r.serviceId === tc.expectedServiceId)) {
        top3Hits++;
      }
      const res = await answerVerifiedQuestion(tc.q, 'bn');
      if (
        res.isVerified &&
        res.sources.some((s) => s.sourceName.includes(tc.expectedSource))
      ) {
        sourceHits++;
      }
    }

    let notVerifiedHits = 0;
    for (const q of UNANSWERABLE_TEST_CASES) {
      const res = await answerVerifiedQuestion(q, 'bn');
      if (res.isVerified === false && res.sources.length === 0) {
        notVerifiedHits++;
      }
    }

    const top3Rate = top3Hits / BANGA_TEST_CASES.length;
    const sourceRate = sourceHits / BANGA_TEST_CASES.length;
    const notVerifiedRate = notVerifiedHits / UNANSWERABLE_TEST_CASES.length;

    console.log(
      `[NFR5 Evaluation] Top-3: ${(top3Rate * 100).toFixed(1)}% (${top3Hits}/50), ` +
        `Right Source: ${(sourceRate * 100).toFixed(1)}% (${sourceHits}/50), ` +
        `Not Verified: ${(notVerifiedRate * 100).toFixed(1)}% (${notVerifiedHits}/10)`
    );

    assert.ok(top3Rate >= 0.85, `Expected top-3 >= 85%, got ${(top3Rate * 100).toFixed(1)}%`);
    assert.ok(sourceRate >= 0.80, `Expected right source >= 80%, got ${(sourceRate * 100).toFixed(1)}%`);
    assert.ok(notVerifiedRate >= 0.90, `Expected Not Verified >= 90%, got ${(notVerifiedRate * 100).toFixed(1)}%`);
  });
});
