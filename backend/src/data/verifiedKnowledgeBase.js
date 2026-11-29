// Verified Knowledge Base Records for FR8-FR10 (UC-06: Ask Question)
// Shared by initDb.js (MySQL seeding) and qaService.js (offline fallback)

const VERIFIED_SERVICE_RECORDS = [
  // 1. Birth Registration
  {
    id: 1,
    serviceId: 1,
    caseType: 'new',
    recordType: 'fee',
    keywords: 'জন্ম নিবন্ধন ফি কত টাকা ফ্রি ৪৫ দিন বাচ্চা birth registration fee cost free 45 days bdris',
    contentBn: 'শিশুর জন্মের ৪৫ দিনের মধ্যে জন্ম নিবন্ধন করা সম্পূর্ণ বিনামূল্যে। ৪৫ দিন থেকে ৫ বছর পর্যন্ত ফি ২৫ টাকা এবং ৫ বছরের বেশি বয়সীদের জন্য ফি ৫০ টাকা।',
    contentEn: 'Birth registration is completely free within 45 days of birth. From 45 days to 5 years the fee is BDT 25, and over 5 years the fee is BDT 50.',
    sourceName: 'BDRIS (Office of the Registrar General)',
    officialLink: 'https://bdris.gov.bd',
    verificationDate: '2026-09-15',
  },
  {
    id: 2,
    serviceId: 1,
    caseType: 'correction',
    recordType: 'fee_and_rule',
    keywords: 'জন্ম নিবন্ধন সংশোধন ফি কত নাম জন্ম তারিখ বয়স কাগজপত্র birth certificate correction fee dob name',
    contentBn: 'জন্ম নিবন্ধনে জন্ম তারিখ সংশোধনের সরকারি ফি ১০০ টাকা এবং নাম বা অন্যান্য তথ্য সংশোধনের ফি ৫০ টাকা। আবেদনের সাথে এসএসসি সনদ/এনআইডি এবং অনলাইন জন্ম সনদ জমা দিতে হয়।',
    contentEn: 'Correcting date of birth on a birth certificate costs BDT 100, and correcting name or other info costs BDT 50. Supporting proof like SSC certificate or NID is required.',
    sourceName: 'BDRIS (Office of the Registrar General)',
    officialLink: 'https://bdris.gov.bd',
    verificationDate: '2026-09-15',
  },

  // 2. NID Correction
  {
    id: 3,
    serviceId: 2,
    caseType: 'correction',
    recordType: 'fee',
    keywords: 'এনআইডি ভোটার আইডি সংশোধন ফি কত টাকা স্মার্ট কার্ড বিকাশ nid voter id correction fee smart card cost',
    contentBn: 'জাতীয় পরিচয়পত্র (NID) তথ্য সংশোধনের সাধারণ সরকারি ফি ২৩০ টাকা (ভ্যাটসহ)। জরুরি স্মার্ট কার্ড পুনঃমুদ্রণ ফি ৩৪৫ টাকা। এটি বিকাশ, নগদ, রকেট বা সোনালী ব্যাংকের মাধ্যমে পরিশোধ করা যায়।',
    contentEn: 'The regular government fee for National ID (NID) information correction is BDT 230 (including VAT). Urgent smart card reissue costs BDT 345, payable via bKash, Nagad, Rocket, or Sonali Bank.',
    sourceName: 'Bangladesh Election Commission (NIDW)',
    officialLink: 'https://services.nidw.gov.bd',
    verificationDate: '2026-09-20',
  },
  {
    id: 4,
    serviceId: 2,
    caseType: 'correction',
    recordType: 'address_rule',
    keywords: 'এনআইডি ভোটার আইডি ঠিকানা পরিবর্তন ফরম ১৩ নির্বাচন অফিস nid address change transfer form 13',
    contentBn: 'এনআইডি-র ঠিকানা পরিবর্তনের জন্য অনলাইনে অথবা সংশ্লিষ্ট উপজেলা/থানা নির্বাচন অফিসে ফরম-১৩ পূরণ করে আবেদন করতে হয়। সাথে বর্তমান ঠিকানার বিদ্যুৎ/গ্যাস বিলের কপি বা বাড়িভাড়ার চুক্তিপত্র জমা দিতে হয়।',
    contentEn: 'To change your NID address, submit Form-13 online or at the Upazila/Thana Election Office along with a utility bill copy or tenancy agreement for the new address.',
    sourceName: 'Bangladesh Election Commission (NIDW)',
    officialLink: 'https://services.nidw.gov.bd',
    verificationDate: '2026-09-20',
  },
  {
    id: 5,
    serviceId: 2,
    caseType: 'new',
    recordType: 'eligibility_and_fee',
    keywords: 'নতুন ভোটার নিবন্ধন এনআইডি বয়স ১৮ ফি কত new voter nid registration age 18 fee',
    contentBn: 'বাংলাদেশের ১৮ বছর বা তদূর্ধ্ব নাগরিকগণ বিনামূল্যে নতুন ভোটার ও এনআইডি নিবন্ধন করতে পারেন। এজন্য ১৭-ডিজিট অনলাইন জন্ম নিবন্ধন, পিতা-মাতার এনআইডি ও ঠিকানার প্রমাণ লাগে।',
    contentEn: 'Bangladeshi citizens aged 18 or above can register as a new voter/NID free of charge using a 17-digit online birth certificate, parents NID, and address proof.',
    sourceName: 'Bangladesh Election Commission (NIDW)',
    officialLink: 'https://services.nidw.gov.bd',
    verificationDate: '2026-09-20',
  },

  // 3. Passport Services
  {
    id: 6,
    serviceId: 3,
    caseType: 'new',
    recordType: 'fee',
    keywords: 'ই পাসপোর্ট ফি কত টাকা ৪৮ পাতা ৬৪ পাতা ৫ বছর ১০ বছর সাধারণ এক্সপ্রেস e-passport fee 48 64 pages 5 10 years',
    contentBn: '৪৮ পাতার ৫ বছর মেয়াদি ই-পাসপোর্টের সাধারণ ডেলিভারি ফি ৪,০২৫ টাকা, এক্সপ্রেস ৬,৩২৫ টাকা এবং সুপার এক্সপ্রেস ৮,৬২৫ টাকা (১৫% ভ্যাটসহ)। ১০ বছর মেয়াদি সাধারণ ফি ৫,৭৫০ টাকা।',
    contentEn: 'For a 48-page 5-year e-Passport, the regular fee is BDT 4,025, express is BDT 6,325, and super express is BDT 8,625 (including 15% VAT). A 10-year 48-page regular passport costs BDT 5,750.',
    sourceName: 'Department of Immigration & Passports',
    officialLink: 'https://www.epassport.gov.bd/instructions/passport-fees',
    verificationDate: '2026-09-22',
  },
  {
    id: 7,
    serviceId: 3,
    caseType: 'renewal',
    recordType: 'procedure',
    keywords: 'পাসপোর্ট নবায়ন রিনিউ করতে কি কি লাগে সময় কতদিন passport renewal documents process',
    contentBn: 'ই-পাসপোর্ট নবায়নের জন্য অনলাইনে আবেদন সারসংক্ষেপ (Summary Sheet), পূর্ববর্তী মূল পাসপোর্ট ও ফটোকপি, জাতীয় পরিচয়পত্র (NID) এবং এ-চালান/ফি পরিশোধের রসিদ নিয়ে আঞ্চলিক পাসপোর্ট অফিসে বায়োমেট্রিক দিতে হয়।',
    contentEn: 'For e-Passport renewal, bring your online application summary sheet, previous original passport with photocopy, original NID, and fee payment receipt to the Regional Passport Office for biometrics.',
    sourceName: 'Department of Immigration & Passports',
    officialLink: 'https://www.epassport.gov.bd',
    verificationDate: '2026-09-22',
  },

  // 4. e-Mutation
  {
    id: 8,
    serviceId: 4,
    caseType: 'new',
    recordType: 'fee_and_time',
    keywords: 'ই নামজারি খারিজ ফি কত টাকা সময় কতদিন এসিল্যান্ড ভূমি e-mutation khariz fee 1170 days ac land',
    contentBn: 'ই-নামজারির মোট সরকারি ফি ১,১৭০ টাকা (আবেদন কোর্ট ফি ২০ টাকা, নোটিশ জারি ফি ৫০ টাকা, রেকর্ড সংশোধন ফি ১,০০০ টাকা ও খতিয়ান সরবরাহ ফি ১০০ টাকা)। সাধারণত আবেদন নিষ্পত্তিতে ২৮ কার্যদিবস পর্যন্ত সময় লাগে।',
    contentEn: 'Total official e-Mutation fee is BDT 1,170 (court fee BDT 20, notice fee BDT 50, record correction BDT 1,000, khatian fee BDT 100). Standard processing takes up to 28 working days.',
    sourceName: 'Ministry of Land (e-Mutation)',
    officialLink: 'https://mutation.land.gov.bd',
    verificationDate: '2026-09-18',
  },

  // 5. Trade License
  {
    id: 9,
    serviceId: 5,
    caseType: 'new',
    recordType: 'documents_and_fee',
    keywords: 'ট্রেড লাইসেন্স করতে কি লাগে ফি কত ব্যবসা সিটি কর্পোরেশন trade license documents fee business',
    contentBn: 'নতুন ট্রেড লাইসেন্সের জন্য আবেদনকারীর এনআইডি, ছবি, দোকান বা অফিস ভাড়ার চুক্তিপত্র (বা মালিকানার দলিল) ও হোল্ডিং ট্যাক্স রসিদ লাগে। ব্যবসার ধরন ও সিটি কর্পোরেশন/পৌরসভা ভেদে ফি সাধারণত ৫০০ থেকে ২,৫০০+ টাকা হয়।',
    contentEn: 'A new Trade License requires the applicant NID, photo, shop/office tenancy agreement or ownership deed, and holding tax receipt. Fees typically range from BDT 500 to 2,500+ depending on business category and municipality.',
    sourceName: 'Dhaka North City Corporation / BIDA',
    officialLink: 'https://dncc.gov.bd',
    verificationDate: '2026-09-10',
  },
];

module.exports = {
  VERIFIED_SERVICE_RECORDS,
};
