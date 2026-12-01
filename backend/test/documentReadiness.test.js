const test = require('node:test');
const assert = require('node:assert/strict');
const { evaluateReadiness } = require('../src/services/readinessService');
const { parseBasicFieldsFromText, computeReadability, cleanOcrText } = require('../src/services/ocrService');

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

test('cleanOcrText strips logo/photo symbol noise and parseBasicFieldsFromText extracts card name/ID/dates', () => {
  const cleaned = cleanOcrText(': _-\n| :\nwe = উল MITHILA MAHBUB BUSHRA |\n- . No : 252-59-048 -- pe\n" পা | 01-May-2025 -cate\nE> 30-Apr-2029');
  assert.equal(cleaned.includes(': _-'), false);
  const fields = parseBasicFieldsFromText(cleaned);
  assert.equal(fields.fullNameEn, 'MITHILA MAHBUB BUSHRA');
  assert.equal(fields.documentNumber, '252-59-048');
  assert.equal(fields.issueDate, '01-May-2025');
  assert.equal(fields.expiryDate, '30-Apr-2029');
});

test('parseBasicFieldsFromText extracts e-Passport, e-TIN, Trade License, and unreadable check', () => {
  const passport = parseBasicFieldsFromText(
    "PEOPLE'S REPUBLIC OF BANGLADESH\nt / Passport No.\nA12345678\nBGD\n/Name\nMAHMUD AKASH\ne arfire/ Date of Birth\n01 JAN 2001\nofe arfare / Date of lssue\nCoqua\n01 JAN 2022\ncwem m / Date of Expiry\n31 DEC 2031"
  );
  assert.equal(passport.documentNumber, 'A12345678');
  assert.equal(passport.fullNameEn, 'MAHMUD AKASH');
  assert.equal(passport.dateOfBirth, '01 JAN 2001');
  assert.equal(passport.issueDate, '01 JAN 2022');
  assert.equal(passport.expiryDate, '31 DEC 2031');

  const tin = parseBasicFieldsFromText('National Board of Revenue\ne-TIN Certificate\nTIN: 123456789012\nName: Mahmud Akash\nAddress: Mirpur-10, Dhaka');
  assert.equal(tin.documentNumber, '123456789012');
  assert.equal(tin.fullNameEn, 'Mahmud Akash');
  assert.equal(tin.address, 'Mirpur-10, Dhaka');

  const trade = parseBasicFieldsFromText('Dhaka North City Corporation\nTrade License No: TRAD-2026-00912\nName: Akash Enterprise\nIssue Date: 01-07-2026\nExpiry Date: 30-06-2027');
  assert.equal(trade.documentNumber, 'TRAD-2026-00912');
  assert.equal(trade.issueDate, '01-07-2026');
  assert.equal(trade.expiryDate, '30-06-2027');

  assert.equal(computeReadability({ ocrEngine: 'tesseract', confidence: 0.34, fullName: 'ACR UNA', rawText: 'noise' }, 'OTHER'), false);
});

test('parseBasicFieldsFromText extracts BRTA e-Driving License fields from PaddleOCR', () => {
  const fields = parseBasicFieldsFromText(
    'Professional E-Driving License\n/Name\nSHAHADAT HOSSAIN\nws wifat / Dato of Birth\n03-JUN-2002\n/ Blood Group\nO(+)VE\nPret// Pather/Husband\nNURUL ISLAM\nc / Validity\n13-MAY-2025\n12-MAY-2030\ncrvic / Rf. No.\ndua /Issuing Authority\nCM025040P178\nCHATTOGRAM METRO-2, BRTA'
  );
  assert.equal(fields.fullNameEn, 'SHAHADAT HOSSAIN');
  assert.equal(fields.dateOfBirth, '03-JUN-2002');
  assert.equal(fields.bloodGroup, 'O+');
  assert.equal(fields.fatherName, 'NURUL ISLAM');
  assert.equal(fields.documentNumber, 'CM025040P178');
  assert.equal(fields.issueDate, '13-MAY-2025');
  assert.equal(fields.expiryDate, '12-MAY-2030');
});

test('parseBasicFieldsFromText extracts all PaddleOCR student ID fields', () => {
  const fields = parseBasicFieldsFromText(
    'Daffodil\nInternational\nUniversity\nMITHILA MAHBUB BUSHRA\nBGEB\nID:02425203051048\nReg.No:252-59-048\n01882474780\nIssue On\n01-May-2025\nA+\nExpire On\n30-Apr-2029\nRegistrar'
  );
  assert.equal(fields.fullNameEn, 'MITHILA MAHBUB BUSHRA');
  assert.equal(fields.department, 'BGEB');
  assert.equal(fields.documentNumber, '02425203051048');
  assert.equal(fields.registrationNumber, '252-59-048');
  assert.equal(fields.phone, '01882474780');
  assert.equal(fields.bloodGroup, 'A+');
  assert.equal(fields.issueDate, '01-May-2025');
  assert.equal(fields.expiryDate, '30-Apr-2029');
});

test('parseBasicFieldsFromText extracts e-Passport, e-TIN, Trade License, and unreadable check', () => {
  const passport = parseBasicFieldsFromText(
    "PEOPLE'S REPUBLIC OF BANGLADESH\nt / Passport No.\nA12345678\nBGD\n/Name\nMAHMUD AKASH\ne arfire/ Date of Birth\n01 JAN 2001\nofe arfare / Date of lssue\nCoqua\n01 JAN 2022\ncwem m / Date of Expiry\n31 DEC 2031"
  );
  assert.equal(passport.documentNumber, 'A12345678');
  assert.equal(passport.fullNameEn, 'MAHMUD AKASH');
  assert.equal(passport.dateOfBirth, '01 JAN 2001');
  assert.equal(passport.issueDate, '01 JAN 2022');
  assert.equal(passport.expiryDate, '31 DEC 2031');

  const tin = parseBasicFieldsFromText('National Board of Revenue\ne-TIN Certificate\nTIN: 123456789012\nName: Mahmud Akash\nAddress: Mirpur-10, Dhaka');
  assert.equal(tin.documentNumber, '123456789012');
  assert.equal(tin.fullNameEn, 'Mahmud Akash');
  assert.equal(tin.address, 'Mirpur-10, Dhaka');

  const trade = parseBasicFieldsFromText('Dhaka North City Corporation\nTrade License No: TRAD-2026-00912\nName: Akash Enterprise\nIssue Date: 01-07-2026\nExpiry Date: 30-06-2027');
  assert.equal(trade.documentNumber, 'TRAD-2026-00912');
  assert.equal(trade.issueDate, '01-07-2026');
  assert.equal(trade.expiryDate, '30-06-2027');

  assert.equal(computeReadability({ ocrEngine: 'tesseract', confidence: 0.34, fullName: 'ACR UNA', rawText: 'noise' }, 'OTHER'), false);
});

test('parseBasicFieldsFromText extracts BRTA e-Driving License fields from PaddleOCR', () => {
  const fields = parseBasicFieldsFromText(
    'Professional E-Driving License\n/Name\nSHAHADAT HOSSAIN\nws wifat / Dato of Birth\n03-JUN-2002\n/ Blood Group\nO(+)VE\nPret// Pather/Husband\nNURUL ISLAM\nc / Validity\n13-MAY-2025\n12-MAY-2030\ncrvic / Rf. No.\ndua /Issuing Authority\nCM025040P178\nCHATTOGRAM METRO-2, BRTA'
  );
  assert.equal(fields.fullNameEn, 'SHAHADAT HOSSAIN');
  assert.equal(fields.dateOfBirth, '03-JUN-2002');
  assert.equal(fields.bloodGroup, 'O+');
  assert.equal(fields.fatherName, 'NURUL ISLAM');
  assert.equal(fields.documentNumber, 'CM025040P178');
  assert.equal(fields.issueDate, '13-MAY-2025');
  assert.equal(fields.expiryDate, '12-MAY-2030');
});
