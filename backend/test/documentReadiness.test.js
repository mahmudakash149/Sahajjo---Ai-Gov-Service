const test = require('node:test');
const assert = require('node:assert/strict');
const { evaluateReadiness } = require('../src/services/readinessService');
const { parseBasicFieldsFromText, computeReadability } = require('../src/services/ocrService');

test('evaluateReadiness detects missing documents and name mismatches (FR13-FR15)', () => {
  const report = evaluateReadiness({
    requiredDocuments: [
      'National ID (NID)',
      '17-digit online birth certificate',
      'SSC / Educational qualification certificate',
    ],
    uploadedDocs: [
      {
        docType: 'NID',
        ocrData: { fullName: 'Md. Akash Mahmud', dateOfBirth: '1998-05-12' },
      },
      {
        docType: 'EDUCATIONAL',
        ocrData: { fullName: 'Akash Mahmud', dateOfBirth: '1998-05-12' },
      },
    ],
  });

  assert.equal(report.isReady, false);
  assert.equal(report.status, 'action_needed');
  assert.deepEqual(report.missingDocuments, ['17-digit online birth certificate']);
  assert.equal(report.mismatches.length, 1);
  assert.equal(report.mismatches[0].field, 'fullName');
});

test('evaluateReadiness returns ready when all required docs match across Bangla/English and DD-MM-YYYY', () => {
  const report = evaluateReadiness({
    requiredDocuments: ['National ID (NID)', 'Online Birth Certificate'],
    uploadedDocs: [
      {
        docType: 'NID',
        ocrData: { fullName: 'Mahmud Akash', fullNameEn: 'Mahmud Akash', dateOfBirth: '2001-01-01' },
      },
      {
        docType: 'BIRTH_CERT',
        ocrData: { fullName: 'মাহমুদ আকাশ', fullNameBn: 'মাহমুদ আকাশ', dateOfBirth: '01-01-2001' },
      },
    ],
  });

  assert.equal(report.isReady, true);
  assert.equal(report.status, 'ready');
  assert.equal(report.missingDocuments.length, 0);
  assert.equal(report.mismatches.length, 0);
});

test('evaluateReadiness matches PHOTO and CHALLAN against passport-size photo and receipt requirements', () => {
  const report = evaluateReadiness({
    requiredDocuments: [
      'National ID / Birth Certificate',
      'Passport size photographs',
      'Payment receipt/challan',
    ],
    uploadedDocs: [
      { docType: 'NID', ocrData: { fullNameEn: 'Mahmud Akash', dateOfBirth: '2001-01-01' } },
      { docType: 'PHOTO', ocrData: {} },
      { docType: 'CHALLAN', ocrData: {} },
    ],
  });

  assert.equal(report.isReady, true);
  assert.equal(report.missingDocuments.length, 0);
  assert.equal(report.mismatches.length, 0);
});

test('computeReadiness flags unreadable text-bearing docs but allows PHOTO', () => {
  assert.equal(computeReadability({ ocrEngine: 'unavailable', rawText: '' }, 'NID'), false);
  assert.equal(computeReadability({ ocrEngine: 'tesseract', confidence: 0.25, rawText: 'blur' }, 'NID'), false);
  assert.equal(computeReadability({ ocrEngine: 'gemini-vision', fullName: 'Mahmud Akash' }, 'NID'), true);
  assert.equal(computeReadability({ ocrEngine: 'unavailable', rawText: '' }, 'PHOTO'), true);
});

test('parseBasicFieldsFromText extracts bilingual names, father/mother, DOB (ignoring Issue Date), and ID', () => {
  const fields = parseBasicFieldsFromText(
    'Government of Bangladesh\nনাম: মাহমুদ আকাশ\nName:\nMahmud Akash\nপিতা: আব্দুল করিম\nMother: রোকসানা বেগম\nDate of Issue: 15-02-2021\nDate of Bith: 01 Jan 2001\nNID No: 19981012012345678'
  );
  assert.equal(fields.fullNameEn, 'Mahmud Akash');
  assert.equal(fields.fullNameBn, 'মাহমুদ আকাশ');
  assert.equal(fields.fatherName, 'আব্দুল করিম');
  assert.equal(fields.motherName, 'রোকসানা বেগম');
  assert.equal(fields.dateOfBirth, '01 Jan 2001');
  assert.equal(fields.documentNumber, '19981012012345678');
});

test('parseBasicFieldsFromText extracts Bangla Birth Certificate fields even without colons', () => {
  const fields = parseBasicFieldsFromText(
    'গণপ্রজাতন্ত্রী বাংলাদেশ সরকার\nজন্ম নিবন্ধন সনদ\nনিবন্ধন নং: 202101234567\nনাম মাহমুদ আকাশ\nজন্ম তারিখ 01-01-2001\nপিতার নাম আব্দুল করিম\nমাতার নাম রোকসানা বেগম\nজারি তারিখ: 15-02-2021'
  );
  assert.equal(fields.fullNameBn, 'মাহমুদ আকাশ');
  assert.equal(fields.fatherName, 'আব্দুল করিম');
  assert.equal(fields.motherName, 'রোকসানা বেগম');
  assert.equal(fields.dateOfBirth, '01-01-2001');
  assert.equal(fields.documentNumber, '202101234567');
});

test('parseBasicFieldsFromText handles leading OCR bullet/dash before Bangla name and extracts blood group, issue/expiry dates', () => {
  const fields = parseBasicFieldsFromText(
    'Driving Licence\nbd লাইসেন্দ নং : DL-1234567890\n- নাম : মাহমুদ আকাশ\nসাল জন্ম তারিখ : 01-01-2001\n- রকভেজর গ্রল্প : B+\n% ইস্যু তারিখ : 10-03-2023\nমেয়াদ শেষ : 09-03-2033'
  );
  assert.equal(fields.fullNameBn, 'মাহমুদ আকাশ');
  assert.equal(fields.dateOfBirth, '01-01-2001');
  assert.equal(fields.bloodGroup, 'B+');
  assert.equal(fields.issueDate, '10-03-2023');
  assert.equal(fields.expiryDate, '09-03-2033');
});
