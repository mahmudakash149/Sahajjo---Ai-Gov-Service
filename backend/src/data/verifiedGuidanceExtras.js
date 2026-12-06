// Verified Cross-Service Prerequisites (FR28) & Official Payment Guidance (FR29)
// Works 100% offline as fallback store and seeds MySQL tables in initDb.js.

const VERIFIED_PREREQUISITES = [
  // 1. Birth Registration
  {
    id: 1,
    serviceId: 1,
    caseType: 'new',
    prerequisiteServiceId: 2,
    stepOrder: 1,
    titleBn: 'পিতা-মাতার অনলাইন জন্ম নিবন্ধন ও এনআইডি যাচাই',
    titleEn: "Verify Parents' Online Birth Certificate & NID First",
    reasonBn: 'সন্তানের নতুন জন্ম নিবন্ধনের জন্য পিতা ও মাতার ১৭-ডিজিটের অনলাইন জন্ম সনদ এবং এনআইডি নম্বর সিস্টেমে থাকা বাধ্যতামূলক।',
    reasonEn: "Both parents' 17-digit online birth certificates and NID numbers are mandatory before registering a newborn or child.",
    requiredDocBn: 'পিতা-মাতার ১৭-ডিজিট জন্ম সনদ ও এনআইডি কপি',
    requiredDocEn: "Parents' 17-digit Birth Certificates & NID copies",
    officialLink: 'https://bdris.gov.bd',
    stepsBn: [
      'bdris.gov.bd থেকে পিতা ও মাতার ১৭-ডিজিট জন্ম নিবন্ধন নম্বর অনলাইনে যাচাই করুন।',
      'যদি পিতা বা মাতার জন্ম সনদ অনলাইন না হয়ে থাকে, তবে নিজ ইউনিয়ন পরিষদ/পৌরসভা/সিটি কর্পোরেশনে আগে তা অনলাইন নিবন্ধন করুন।',
      'পিতা-মাতার এনআইডি ও জন্ম সনদের নামের বানান মিলিয়ে কপি প্রস্তুত রাখুন, তারপর সন্তানের আবেদন শুরু করুন।',
    ],
    stepsEn: [
      "Verify both parents' 17-digit birth registration numbers online at bdris.gov.bd.",
      'If either parent lacks an online 17-digit certificate, complete their registration at the local Union Parishad/Pourashava/City Corporation first.',
      "Match spelling across parents' NIDs and birth certificates before starting the child's application.",
    ],
  },
  {
    id: 2,
    serviceId: 1,
    caseType: 'correction',
    prerequisiteServiceId: 2,
    stepOrder: 1,
    titleBn: 'প্রমাণপত্র (এসএসসি / পিতা-মাতার এনআইডি) প্রস্তুত রাখা',
    titleEn: 'Ensure Supporting Proof (SSC / Parents NID) Is Ready',
    reasonBn: 'জন্ম সনদ সংশোধনের আগে পিতা-মাতার এনআইডি বা শিক্ষাগত সনদের বানান ও তারিখ সঠিক থাকা জরুরি।',
    reasonEn: "Parents' NID or educational certificate details must already be accurate before applying for birth certificate correction.",
    requiredDocBn: 'এসএসসি/সমমান সনদ বা পিতা-মাতার সংশোধিত এনআইডি',
    requiredDocEn: "SSC certificate or parents' corrected NID",
    officialLink: 'https://services.nidw.gov.bd',
    stepsBn: [
      'জন্ম সনদে যে তথ্য সংশোধন করবেন, তার সপক্ষে এসএসসি সনদ বা পিতা-মাতার এনআইডির সঠিক তথ্য যাচাই করুন।',
      'প্রমাণপত্রে ভুল থাকলে আগে services.nidw.gov.bd বা সংশ্লিষ্ট শিক্ষা বোর্ড থেকে সেটি সংশোধন করুন।',
      'সঠিক মূল প্রমাণপত্রের স্ক্যান কপি নিয়ে bdris.gov.bd-এ জন্ম সনদ সংশোধনের আবেদন করুন।',
    ],
    stepsEn: [
      "Check your SSC certificate or parents' NID to confirm the exact spelling/date you want on the birth certificate.",
      'If the supporting NID itself has errors, correct it first via services.nidw.gov.bd.',
      'Scan the verified supporting proof and submit the birth certificate correction on bdris.gov.bd.',
    ],
  },

  // 2. NID Registration & Correction
  {
    id: 3,
    serviceId: 2,
    caseType: 'new',
    prerequisiteServiceId: 1,
    stepOrder: 1,
    titleBn: 'আগে ১৭-ডিজিটের অনলাইন জন্ম নিবন্ধন সনদ সংগ্রহ করুন',
    titleEn: 'Obtain 17-Digit Online Birth Registration First',
    reasonBn: 'নতুন ভোটার ও এনআইডি নিবন্ধনের জন্য ১৭-ডিজিটের অনলাইন যাচাইকৃত জন্ম নিবন্ধন সনদ প্রথম পূর্বশর্ত।',
    reasonEn: 'A verified 17-digit online birth registration certificate from BDRIS is mandatory before registering as a new voter/NID.',
    requiredDocBn: '১৭-ডিজিট অনলাইন জন্ম নিবন্ধন সনদ',
    requiredDocEn: '17-digit Online Birth Registration Certificate',
    officialLink: 'https://bdris.gov.bd',
    stepsBn: [
      'আপনার ১৭-ডিজিটের জন্ম নিবন্ধন নম্বর bdris.gov.bd/br/application-এ যাচাই করে নিন।',
      'হাতে লেখা বা ১৫-ডিজিটের সনদ থাকলে স্থানীয় নিবন্ধকের কার্যালয় থেকে ১৭-ডিজিটে অনলাইন করে নিন।',
      'সনদের নাম, জন্ম তারিখ ও পিতা-মাতার তথ্য নির্ভুল থাকলে নিচে দেওয়া বাটনে ক্লিক করে নতুন এনআইডি আবেদন শুরু করুন।',
    ],
    stepsEn: [
      'Verify your 17-digit birth registration number online on bdris.gov.bd.',
      'If you only have a handwritten or older certificate, digitize it to 17 digits at your local registrar office.',
      'Once all details are accurate, proceed to submit your new NID/voter registration application.',
    ],
  },
  {
    id: 4,
    serviceId: 2,
    caseType: 'correction',
    prerequisiteServiceId: 1,
    stepOrder: 1,
    titleBn: 'জন্ম নিবন্ধন ও শিক্ষা সনদের তথ্য মিলিয়ে নিন',
    titleEn: 'Align Birth Certificate & Board Certificate First',
    reasonBn: 'এনআইডি সংশোধনের প্রমাণ হিসেবে জন্ম সনদ বা এসএসসি সনদের সাথে হুবহু মিল থাকতে হয়; সেখানে ভুল থাকলে আগে সেটি সংশোধন করুন।',
    reasonEn: 'NID correction requires matching verified proof such as a birth certificate or SSC certificate.',
    requiredDocBn: 'সংশোধিত ১৭-ডিজিট জন্ম সনদ বা এসএসসি সনদ',
    requiredDocEn: 'Verified 17-digit Birth Certificate or SSC Certificate',
    officialLink: 'https://bdris.gov.bd',
    stepsBn: [
      'আপনার ১৭-ডিজিট জন্ম সনদ ও এসএসসি সনদের নাম, পিতা-মাতার নাম ও জন্ম তারিখ একই আছে কি না মিলিয়ে নিন।',
      'জন্ম সনদে ভুল থাকলে আগে bdris.gov.bd থেকে জন্ম নিবন্ধন সংশোধন সম্পন্ন করুন।',
      'সংশোধিত জন্ম সনদ ও বোর্ড সনদের স্ক্যান কপি প্রস্তুত হলে services.nidw.gov.bd-এ এনআইডি সংশোধনের আবেদন করুন।',
    ],
    stepsEn: [
      'Compare your name, parents’ names, and date of birth across your 17-digit birth certificate and SSC certificate.',
      'If the birth certificate has an error, complete its correction first at bdris.gov.bd.',
      'Once your supporting proof matches, upload the scanned documents on services.nidw.gov.bd for NID correction.',
    ],
  },

  // 3. e-Passport Services
  {
    id: 5,
    serviceId: 3,
    caseType: 'new',
    prerequisiteServiceId: 1,
    stepOrder: 1,
    titleBn: 'ধাপ ১: অনলাইন জন্ম নিবন্ধন (অপ্রাপ্তবয়স্ক / এনআইডি না থাকলে)',
    titleEn: 'Step 1: Online Birth Registration (Minors / Before NID)',
    reasonBn: '১৮ বছরের কম বয়সীদের ই-পাসপোর্টের জন্য ১৭-ডিজিটের অনলাইন জন্ম নিবন্ধন (ইংরেজি কপি) বাধ্যতামূলক; এবং এনআইডি করার প্রথম ধাপও এটি।',
    reasonEn: 'Applicants under 18 must have a 17-digit English online birth certificate; it is also required to obtain an NID.',
    requiredDocBn: '১৭-ডিজিট অনলাইন জন্ম সনদ (ইংরেজি ভার্সন)',
    requiredDocEn: '17-digit Online Birth Certificate (English version)',
    officialLink: 'https://bdris.gov.bd',
    stepsBn: [
      'bdris.gov.bd থেকে বাংলা ও ইংরেজি উভয় ভার্সনে ১৭-ডিজিটের অনলাইন জন্ম সনদ সংগ্রহ করুন।',
      'পাসপোর্ট আবেদনের সাথে ইংরেজি বানান ও পিতা-মাতার এনআইডি নম্বর হুবহু মিলিয়ে নিন।',
      'বয়স ১৮ বছরের নিচে হলে এই সনদ ও পিতা-মাতার এনআইডি নিয়ে সরাসরি ই-পাসপোর্ট আবেদন শুরু করুন।',
    ],
    stepsEn: [
      'Obtain a 17-digit online birth certificate with an English version from bdris.gov.bd.',
      "Ensure English spelling and parents' NID numbers match your supporting records.",
      'If the applicant is under 18, proceed to e-Passport application using this birth certificate and parents’ NIDs.',
    ],
  },
  {
    id: 6,
    serviceId: 3,
    caseType: 'new',
    prerequisiteServiceId: 2,
    stepOrder: 2,
    titleBn: 'ধাপ ২: জাতীয় পরিচয়পত্র (NID) প্রস্তুত রাখুন (১৮+ বয়সীদের জন্য)',
    titleEn: 'Step 2: Valid National ID (NID) Required for Age 18+',
    reasonBn: 'বাংলাদেশে ১৮ বছর বা তার বেশি বয়সী নাগরিকদের নতুন ই-পাসপোর্ট আবেদনের ক্ষেত্রে এনআইডি কার্ড (মূল/স্মার্ট কার্ড) থাকা বাধ্যতামূলক।',
    reasonEn: 'Citizens aged 18+ must possess an active National ID card before applying for an e-Passport.',
    requiredDocBn: 'মূল জাতীয় পরিচয়পত্র (NID) / স্মার্ট কার্ড',
    requiredDocEn: 'Original National ID (NID) / Smart Card',
    officialLink: 'https://services.nidw.gov.bd',
    stepsBn: [
      'আপনার বয়স ১৮+ হলে services.nidw.gov.bd থেকে এনআইডি কার্ড বা অনলাইন কপি সংগ্রহ করুন।',
      'এনআইডির নাম, জন্ম তারিখ ও ঠিকানা সঠিক আছে কি না যাচাই করুন; ভুল থাকলে আগে এনআইডি সংশোধন করুন।',
      'মূল এনআইডি হাতে পেলে epassport.gov.bd-এ ই-পাসপোর্ট আবেদন ও বায়োমেট্রিক অ্যাপয়েন্টমেন্ট নিন।',
    ],
    stepsEn: [
      'If aged 18+, obtain your NID card or verified online copy from services.nidw.gov.bd.',
      'Check that your name, date of birth, and address on the NID are accurate (correct NID first if needed).',
      'Once your valid NID is ready, proceed to epassport.gov.bd for application and biometric appointment.',
    ],
  },
  {
    id: 7,
    serviceId: 3,
    caseType: 'correction',
    prerequisiteServiceId: 2,
    stepOrder: 1,
    titleBn: 'আগে এনআইডি / জন্ম সনদের তথ্য সংশোধন করুন',
    titleEn: 'Update NID / Birth Registration Details First',
    reasonBn: 'পাসপোর্টের নাম বা জন্ম তারিখ সংশোধন করতে চাইলে আগে এনআইডি (১৮+) বা জন্ম সনদে (১৮-) তথ্য সংশোধন থাকতে হবে।',
    reasonEn: 'Before amending personal details in your passport, your NID (18+) or Birth Certificate (<18) must reflect the corrected data.',
    requiredDocBn: 'সংশোধিত এনআইডি কার্ড ও পূর্ববর্তী পাসপোর্ট',
    requiredDocEn: 'Corrected NID Card & Previous Passport',
    officialLink: 'https://services.nidw.gov.bd',
    stepsBn: [
      'আগে services.nidw.gov.bd (১৮+) অথবা bdris.gov.bd (১৮-) থেকে আপনার ব্যক্তিগত তথ্য সংশোধন অনুমোদন করান।',
      'সংশোধিত নতুন এনআইডি কার্ড বা স্মার্ট কার্ড ডাউনলোড/সংগ্রহ করুন।',
      'পুরোনো পাসপোর্ট ও সংশোধিত এনআইডি নিয়ে ই-পাসপোর্ট রি-ইস্যু/সংশোধন আবেদন করুন।',
    ],
    stepsEn: [
      'First complete and approve your personal data correction on services.nidw.gov.bd (18+) or bdris.gov.bd (<18).',
      'Download or collect the updated NID card reflecting the corrected details.',
      'Submit the passport re-issue/correction application along with your previous passport and updated NID.',
    ],
  },
  {
    id: 8,
    serviceId: 3,
    caseType: 'renewal',
    prerequisiteServiceId: 2,
    stepOrder: 1,
    titleBn: 'এনআইডি ও পূর্ববর্তী পাসপোর্টের তথ্য যাচাই',
    titleEn: 'Ensure NID Matches Existing Passport',
    reasonBn: 'পাসপোর্ট নবায়নের সময় মূল এনআইডি ও পুরোনো পাসপোর্টের তথ্য মিলিয়ে বায়োমেট্রিক যাচাই করা হয়।',
    reasonEn: 'During renewal, your original NID must match your previous passport details.',
    requiredDocBn: 'মূল এনআইডি ও পূর্ববর্তী পাসপোর্ট',
    requiredDocEn: 'Original NID & Previous Passport',
    officialLink: 'https://services.nidw.gov.bd',
    stepsBn: [
      'আপনার মূল এনআইডি ও মেয়াদোত্তীর্ণ/পুরোনো পাসপোর্টের নাম, পিতা-মাতার নাম ও জন্ম তারিখ মিলিয়ে দেখুন।',
      'কোনো অমিল থাকলে আগে এনআইডি সংশোধন করুন অথবা পাসপোর্ট অফিসে নথিপত্র যাচাই করুন।',
      'সব তথ্য মিল থাকলে epassport.gov.bd থেকে নবায়ন (Re-issue) ফরম পূরণ করুন।',
    ],
    stepsEn: [
      'Cross-check your original NID and previous passport for exact match on name, parents’ names, and DOB.',
      'Resolve any mismatch via NID correction before booking your biometric appointment.',
      'Once aligned, fill out the e-Passport Re-issue application at epassport.gov.bd.',
    ],
  },

  // 4. e-Mutation
  {
    id: 9,
    serviceId: 4,
    caseType: 'all',
    prerequisiteServiceId: 2,
    stepOrder: 1,
    titleBn: 'আবেদনকারীর জাতীয় পরিচয়পত্র (NID) ও সিম নিবন্ধন',
    titleEn: 'Valid Applicant NID & Registered Mobile Number',
    reasonBn: 'ই-নামজারি (mutation.land.gov.bd) পোর্টালে নাগরিক অ্যাকাউন্ট খোলা ও শুনানির পরিচয় যাচাইয়ে এনআইডি বাধ্যতামূলক।',
    reasonEn: 'An active NID is mandatory to register on mutation.land.gov.bd and verify ownership at the AC Land hearing.',
    requiredDocBn: 'আবেদনকারীর এনআইডি, নিবন্ধিত দলিল, খতিয়ান ও হালনাগাদ খাজনা দাখিলা',
    requiredDocEn: 'Applicant NID, registered deed, latest Khatian & Khajna receipt',
    officialLink: 'https://mutation.land.gov.bd',
    stepsBn: [
      'আবেদনকারীর এনআইডি ও এনআইডি-নিবন্ধিত সচল মোবাইল নম্বর প্রস্তুত রাখুন।',
      'mutation.land.gov.bd-এ নাগরিক অ্যাকাউন্ট লগইন/নিবন্ধন করে এনআইডি যাচাই সম্পন্ন করুন।',
      'দলিল, সর্বশেষ খতিয়ান ও হালনাগাদ ভূমি উন্নয়ন কর (খাজনা) রশিদের স্পষ্ট PDF স্ক্যান করে ই-নামজারি আবেদন করুন।',
    ],
    stepsEn: [
      "Keep the applicant's NID and biometrically registered mobile number ready for OTP login.",
      'Register/sign in on mutation.land.gov.bd and complete NID verification.',
      'Scan the registered deed, latest Khatian, and updated Khajna receipt as clear PDFs before filing e-Mutation.',
    ],
  },

  // 5. Trade License
  {
    id: 10,
    serviceId: 5,
    caseType: 'new',
    prerequisiteServiceId: 2,
    stepOrder: 1,
    titleBn: 'ধাপ ১: মালিকের জাতীয় পরিচয়পত্র (NID)',
    titleEn: "Step 1: Proprietor's National ID (NID)",
    reasonBn: 'ট্রেড লাইসেন্স আবেদনের জন্য ব্যবসার মালিকের এনআইডি নম্বর ও বায়োমেট্রিক ভেরিফায়েড মোবাইল নম্বর আবশ্যক।',
    reasonEn: 'The business owner must have a valid NID before applying for a Trade License.',
    requiredDocBn: 'মালিকের মূল এনআইডি ও ভাড়ার চুক্তিপত্র',
    requiredDocEn: "Owner's NID & commercial tenancy agreement",
    officialLink: 'https://services.nidw.gov.bd',
    stepsBn: [
      'ব্যবসার মালিকের বৈধ এনআইডি ও এনআইডি-নিবন্ধিত মোবাইল নম্বর নিশ্চিত করুন।',
      'প্রতিষ্ঠানের ঠিকানার সপক্ষে স্ট্যাম্পে ভাড়ার চুক্তিপত্র (বা নিজস্ব মালিকানার খতিয়ান/দলিল) সংগ্রহ করুন।',
      'এনআইডি ও ঠিকানার কাগজ প্রস্তুত হলে সিটি কর্পোরেশন/পৌরসভা/ইউনিয়ন পোর্টালে ট্রেড লাইসেন্স আবেদন শুরু করুন।',
    ],
    stepsEn: [
      "Confirm the proprietor's valid NID and biometrically registered mobile number.",
      'Prepare a stamped commercial tenancy agreement (or property ownership deed) for the business address.',
      'Proceed to your City Corporation/Pourashava/Union portal to apply for the Trade License.',
    ],
  },
  {
    id: 11,
    serviceId: 5,
    caseType: 'new',
    prerequisiteServiceId: 8,
    stepOrder: 2,
    titleBn: 'ধাপ ২: ই-টিআইএন (TIN) সনদ (লিমিটেড কোম্পানি / বড় ব্যবসার ক্ষেত্রে)',
    titleEn: 'Step 2: e-TIN Certificate (For Companies / Taxed Entities)',
    reasonBn: 'সিটি কর্পোরেশনের বেশিরভাগ বড় ব্যবসা ও লিমিটেড কোম্পানির ট্রেড লাইসেন্সের আগে ১২-ডিজিটের ই-টিআইএন নিতে হয়।',
    reasonEn: 'City Corporations and limited companies require an e-TIN certificate prior to Trade License issuance.',
    requiredDocBn: '১২-ডিজিট ই-টিআইএন সনদপত্র',
    requiredDocEn: '12-digit e-TIN Certificate',
    officialLink: 'https://secure.incometax.gov.bd',
    stepsBn: [
      'secure.incometax.gov.bd পোর্টালে এনআইডি ও মোবাইল নম্বর দিয়ে লগইন/রেজিস্ট্রেশন করুন।',
      'ব্যবসা/পেশার তথ্য পূরণ করে ১২-ডিজিটের ই-টিআইএন সনদ তাৎক্ষণিকভাবে জেনারেট ও ডাউনলোড করুন।',
      'ডাউনলোডকৃত ই-টিআইএন সনদ ট্রেড লাইসেন্স আবেদনের সাথে সংযুক্ত করুন।',
    ],
    stepsEn: [
      'Register/sign in on secure.incometax.gov.bd using your NID and registered mobile number.',
      'Fill in your business/income details to generate and download your 12-digit e-TIN certificate.',
      'Attach the downloaded e-TIN certificate to your Trade License application.',
    ],
  },

  // 6. Death Registration
  {
    id: 12,
    serviceId: 6,
    caseType: 'all',
    prerequisiteServiceId: 2,
    stepOrder: 1,
    titleBn: 'মৃত ব্যক্তির এনআইডি/জন্ম সনদ ও আবেদনকারীর এনআইডি',
    titleEn: "Deceased's NID/Birth Cert & Applicant's NID",
    reasonBn: 'মৃত্যু নিবন্ধনের আগে মৃত ব্যক্তির ১৭-ডিজিট জন্ম সনদ বা এনআইডি নম্বর এবং আবেদনকারী উত্তরাধিকারীর এনআইডি প্রস্তুত রাখতে হয়।',
    reasonEn: "The deceased person's NID or 17-digit birth certificate and the applicant's NID are needed before filing death registration.",
    requiredDocBn: 'মৃত ব্যক্তির এনআইডি/জন্ম সনদ ও হাসপাতালের ডেথ স্লিপ',
    requiredDocEn: "Deceased's NID/Birth Cert & hospital death slip",
    officialLink: 'https://bdris.gov.bd',
    stepsBn: [
      'মৃত ব্যক্তির ১৭-ডিজিট জন্ম সনদ বা এনআইডি নম্বর এবং আবেদনকারী পরিবারের সদস্যের এনআইডি সংগ্রহ করুন।',
      'হাসপাতাল বা চিকিৎসকের দেওয়া মৃত্যুর প্রমাণপত্র / কবরস্থান বা শ্মশানের রশিদ সংগ্রহ করুন।',
      'সব নথি নিয়ে bdris.gov.bd-এ অনলাইন মৃত্যু নিবন্ধনের আবেদন সম্পন্ন করুন।',
    ],
    stepsEn: [
      "Collect the deceased's 17-digit birth certificate or NID along with the applicant relative's NID.",
      'Obtain the hospital/physician death certificate or burial/cremation receipt.',
      'Submit the online death registration application on bdris.gov.bd with these documents.',
    ],
  },

  // 7. Driving License
  {
    id: 13,
    serviceId: 7,
    caseType: 'all',
    prerequisiteServiceId: 2,
    stepOrder: 1,
    titleBn: 'আগে বৈধ জাতীয় পরিচয়পত্র (NID) থাকা আবশ্যক',
    titleEn: 'Valid National ID (NID) Must Be Obtained First',
    reasonBn: 'বিআরটিএ সার্ভিস পোর্টালে (bsp.brta.gov.bd) লার্নার ও স্মার্ট ড্রাইভিং লাইসেন্সের আবেদন করতে এনআইডি নম্বর বাধ্যতামূলক (ন্যূনতম বয়স ১৮ বছর)।',
    reasonEn: 'A valid NID (age 18+) is mandatory to create an account and apply for a Learner/Smart Driving License on BSP.',
    requiredDocBn: 'জাতীয় পরিচয়পত্র (NID) ও মেডিকেল ফিটনেস সনদ',
    requiredDocEn: 'National ID (NID) & Medical Fitness Certificate',
    officialLink: 'https://services.nidw.gov.bd',
    stepsBn: [
      'ন্যূনতম ১৮ বছর বয়স হলে services.nidw.gov.bd থেকে আপনার বৈধ এনআইডি নিশ্চিত করুন।',
      'রেজিস্টার্ড এমবিবিএস চিকিৎসক থেকে নির্ধারিত ফরমে মেডিকেল ফিটনেস সনদ ও রক্তের গ্রুপ রিপোর্ট সংগ্রহ করুন।',
      'এরপর bsp.brta.gov.bd পোর্টালে এনআইডি দিয়ে অ্যাকাউন্ট খুলে লার্নার লাইসেন্স আবেদন শুরু করুন।',
    ],
    stepsEn: [
      'Ensure you are 18+ and hold a valid NID via services.nidw.gov.bd.',
      'Obtain a signed Medical Fitness Certificate from a registered MBBS doctor and a blood group report.',
      'Create an account on bsp.brta.gov.bd using your NID to apply for your Learner Driving License.',
    ],
  },

  // 8. TIN Registration
  {
    id: 14,
    serviceId: 8,
    caseType: 'all',
    prerequisiteServiceId: 2,
    stepOrder: 1,
    titleBn: 'জাতীয় পরিচয়পত্র (NID) ও এনআইডি-নিবন্ধিত মোবাইল নম্বর',
    titleEn: 'National ID (NID) & Biometrically Linked SIM',
    reasonBn: 'ই-টিআইএন পোর্টাল সরাসরি নির্বাচন কমিশনের এনআইডি ডাটাবেজ থেকে তথ্য ও মোবাইল ওটিপি যাচাই করে।',
    reasonEn: 'The NBR e-TIN portal validates your identity directly against the Election Commission NID registry.',
    requiredDocBn: '১০ বা ১৭ ডিজিটের এনআইডি ও সচল মোবাইল নম্বর',
    requiredDocEn: '10 or 17 digit NID & active registered mobile number',
    officialLink: 'https://services.nidw.gov.bd',
    stepsBn: [
      'আপনার ১০ বা ১৭ ডিজিটের এনআইডি নম্বর ও জন্ম তারিখ যাচাই করে নিন।',
      'এনআইডির বিপরীতে বায়োমেট্রিক নিবন্ধিত সচল একটি মোবাইল নম্বর হাতে রাখুন (OTP যাচাইয়ের জন্য)।',
      'তথ্য প্রস্তুত থাকলে secure.incometax.gov.bd-এ রেজিস্ট্রেশন করে ই-টিআইএন সনদ নিন।',
    ],
    stepsEn: [
      'Confirm your 10- or 17-digit NID number and exact date of birth.',
      'Keep an active SIM card biometrically registered under your NID ready for OTP verification.',
      'Proceed to secure.incometax.gov.bd to register and download your e-TIN certificate.',
    ],
  },
];

const VERIFIED_PAYMENT_GUIDANCE = [
  // 1. Birth Registration
  {
    serviceId: 1,
    caseType: 'all',
    feeBreakdownBn: [
      'শিশুর জন্মের ৪৫ দিনের মধ্যে নতুন জন্ম নিবন্ধন: সম্পূর্ণ বিনামূল্যে (০ টাকা)',
      '৪৫ দিন থেকে ৫ বছর বয়স পর্যন্ত: সরকারি ফি ২৫ টাকা',
      '৫ বছরের বেশি বয়সীদের নতুন নিবন্ধন: সরকারি ফি ৫০ টাকা',
      'জন্ম তারিখ ব্যতীত তথ্য সংশোধন: ৫০ টাকা; জন্ম তারিখ সংশোধন: ১০০ টাকা',
    ],
    feeBreakdownEn: [
      'New birth registration within 45 days of birth: Completely Free (BDT 0)',
      '45 days to 5 years old: Official fee BDT 25',
      'Over 5 years old (new application): Official fee BDT 50',
      'Name/other info correction: BDT 50; Date of birth correction: BDT 100',
    ],
    paymentMethods: ['এ-চালান (A-Challan)', 'ইউনিয়ন/পৌরসভা ক্যাশ রসিদ', 'সোনালী ব্যাংক'],
    paymentMethodsEn: ['A-Challan', 'Union Parishad / Municipality Official Receipt', 'Sonali Bank'],
    paymentStepsBn: [
      'bdris.gov.bd পোর্টালে আবেদন সাবমিট করে আবেদন নম্বর ও প্রিন্ট কপি সংগ্রহ করুন।',
      'সংশ্লিষ্ট ইউনিয়ন পরিষদ, পৌরসভা বা সিটি কর্পোরেশন অফিসে সরকারি ফি জমা দিয়ে অফিশিয়াল রসিদ (বা এ-চালান) নিন।',
      'স্লিপে অবশ্যই আপনার আবেদন আইডি ও টাকার পরিমাণ মিলিয়ে নিন; অতিরিক্ত কোনো অর্থ দেবেন না।',
    ],
    paymentStepsEn: [
      'Submit your application on bdris.gov.bd and print the application copy with the tracking ID.',
      'Pay the official fee at your Union Parishad, Municipality, City Corporation counter, or via A-Challan.',
      'Keep the printed official receipt and verify that the exact fee amount matches the government gazette.',
    ],
    statusCheckLabelBn: 'bdris.gov.bd আবেদনের অবস্থা ও এ-চালান যাচাই করুন',
    statusCheckLabelEn: 'Verify application status on bdris.gov.bd or A-Challan',
    statusCheckUrl: 'https://bdris.gov.bd/application/status',
    troubleshootingBn:
      'ফি জমা দেওয়ার পরও অফিসে আপডেট না দেখালে মূল রসিদ/চালান কপি নিয়ে সংশ্লিষ্ট নিবন্ধক অফিসে যোগাযোগ করুন অথবা হেল্পলাইন ১৬১৬৩ নম্বরে কল করুন।',
    troubleshootingEn:
      'If payment is not reflected, present your original fee receipt or A-Challan copy at the registrar office or call helpline 16163.',
    sourceName: 'BDRIS (Office of the Registrar General)',
    sourceLink: 'https://bdris.gov.bd',
    lastVerifiedAt: '2026-09-15',
  },

  // 2. NID Registration & Correction
  {
    serviceId: 2,
    caseType: 'all',
    feeBreakdownBn: [
      'নতুন ভোটার নিবন্ধন: সম্পূর্ণ বিনামূল্যে (০ টাকা)',
      'তথ্য সংশোধন (সাধারণ): ২৩০ টাকা (১৫% ভ্যাটসহ)',
      'একইসাথে তথ্য ও ঠিকানা/অন্যান্য একাধিক সংশোধন: ৩৪৫ টাকা (ভ্যাটসহ)',
      'হারানো কার্ড পুনঃমুদ্রণ (সাধারণ): ২৩০ টাকা; জরুরি (Urgent): ৩৪৫ টাকা',
    ],
    feeBreakdownEn: [
      'New Voter / NID registration: Completely Free (BDT 0)',
      'Information correction (Regular): BDT 230 (incl. 15% VAT)',
      'Combined info + address/multiple corrections: BDT 345 (incl. VAT)',
      'Lost card re-issue (Regular): BDT 230; Urgent: BDT 345',
    ],
    paymentMethods: ['bKash', 'Nagad', 'Rocket', 'Upay', 'Sonali Bank (Sonali e-Sheba)'],
    paymentMethodsEn: ['bKash', 'Nagad', 'Rocket', 'Upay', 'Sonali Bank (Sonali e-Sheba)'],
    paymentStepsBn: [
      'প্রথমে services.nidw.gov.bd পোর্টালে লগইন করে সংশোধনের ধরন অনুযায়ী নির্ধারিত ফি পরিমাণ দেখে নিন।',
      'bKash/Nagad/Rocket অ্যাপে Pay Bill → "NID Service / Election Commission" বেছে ১০ বা ১৭ ডিজিটের NID নম্বর দিয়ে টাকা জমা দিন।',
      'ফি জমা দেওয়ার ৫–১০ মিনিট পর services.nidw.gov.bd পোর্টালে ফিরে গিয়ে "পরবর্তী" ধাপ সম্পন্ন করুন ও আবেদন সাবমিট করুন।',
    ],
    paymentStepsEn: [
      'Log in to services.nidw.gov.bd and confirm the exact fee required for your correction/re-issue type.',
      'Open bKash/Nagad/Rocket → Pay Bill → select "NID Service / EC", enter your 10/17-digit NID number, and complete payment.',
      'Wait 5–10 minutes, refresh services.nidw.gov.bd to verify balance deposit, then submit your correction application.',
    ],
    statusCheckLabelBn: 'NID পোর্টালে পেমেন্ট ব্যালেন্স ও আবেদন স্ট্যাটাস দেখুন',
    statusCheckLabelEn: 'Check NID payment balance & status on NIDW portal',
    statusCheckUrl: 'https://services.nidw.gov.bd',
    troubleshootingBn:
      'টাকা কেটে নেওয়ার পরও পোর্টালে ০ টাকা দেখালে ৩০ মিনিট অপেক্ষা করে রিফ্রেশ করুন। সমস্যা থাকলে TrxID ও NID নম্বরসহ হেল্পলাইন ১০৫-এ কল করুন।',
    troubleshootingEn:
      'If balance shows 0 after deduction, wait 30 minutes and refresh the portal. If unresolved, call NID Helpline 105 with your TrxID and NID number.',
    sourceName: 'Bangladesh Election Commission (NIDW)',
    sourceLink: 'https://services.nidw.gov.bd',
    lastVerifiedAt: '2026-09-20',
  },

  // 3. e-Passport Services
  {
    serviceId: 3,
    caseType: 'all',
    feeBreakdownBn: [
      '৪৮ পাতা, ৫ বছর — সাধারণ: ৪,০২৫ টাকা | জরুরি: ৬,৩২৫ টাকা | অতি জরুরি: ৮,৬২৫ টাকা',
      '৪৮ পাতা, ১০ বছর — সাধারণ: ৫,৭৫০ টাকা | জরুরি: ৮,০৫০ টাকা | অতি জরুরি: ১০,৩৫০ টাকা',
      '৬৪ পাতা, ৫ বছর — সাধারণ: ৬,৩২৫ টাকা | জরুরি: ৮,৬২৫ টাকা | অতি জরুরি: ১২,০৭৫ টাকা',
      '৬৪ পাতা, ১০ বছর — সাধারণ: ৮,০৫০ টাকা | জরুরি: ১০,৩৫০ টাকা | অতি জরুরি: ১৩,৮০০ টাকা (১৫% ভ্যাটসহ)',
    ],
    feeBreakdownEn: [
      '48 Pages, 5 Years — Regular: BDT 4,025 | Express: BDT 6,325 | Super Express: BDT 8,625',
      '48 Pages, 10 Years — Regular: BDT 5,750 | Express: BDT 8,050 | Super Express: BDT 10,350',
      '64 Pages, 5 Years — Regular: BDT 6,325 | Express: BDT 8,625 | Super Express: BDT 12,075',
      '64 Pages, 10 Years — Regular: BDT 8,050 | Express: BDT 10,350 | Super Express: BDT 13,800 (incl. 15% VAT)',
    ],
    paymentMethods: ['এ-চালান (A-Challan)', 'সোনালী ব্যাংক (কাউন্টার)', 'EkPay / bKash / Nagad / Visa-MasterCard'],
    paymentMethodsEn: ['A-Challan', 'Sonali Bank Counter', 'EkPay / bKash / Nagad / Card'],
    paymentStepsBn: [
      'epassport.gov.bd-এ অনলাইন ফরম সাবমিট করার পর পেমেন্ট ধাপে "Online Payment (EkPay/A-Challan)" অথবা "Offline Payment" বেছে নিন।',
      'অনলাইন পেমেন্টে সরাসরি EkPay বা A-Challan দিয়ে মোবাইল ব্যাংকিং/কার্ডে পরিশোধ করে E-Challan কপি ডাউনলোড করুন।',
      'অফলাইন পেমেন্ট হলে সিস্টেম জেনারেটেড পেমেন্ট স্লিপসহ সোনালী ব্যাংক বা অনুমোদিত ব্যাংকে জমা দিয়ে সিলযুক্ত রসিদ নিন।',
    ],
    paymentStepsEn: [
      'After submitting the form on epassport.gov.bd, select either Online Payment (EkPay / A-Challan) or Offline Bank Payment.',
      'For online payment, pay via mobile banking or card and immediately download your verified A-Challan PDF.',
      'For offline payment, print the payment slip and deposit the fee at Sonali Bank or any listed bank branch.',
    ],
    statusCheckLabelBn: 'ই-পাসপোর্ট পোর্টাল ও এ-চালান ভেরিফিকেশন চেক করুন',
    statusCheckLabelEn: 'Verify A-Challan & e-Passport payment status',
    statusCheckUrl: 'https://www.epassport.gov.bd/authorization/application-status',
    troubleshootingBn:
      'অর্থ কেটে যাওয়ার পর পেমেন্ট Pending থাকলে echallan.gov.bd থেকে চালান নম্বর দিয়ে যাচাই করুন এবং প্রয়োজনে ১৬৪৪৫ হেল্পলাইনে বা রিজিওনাল পাসপোর্ট অফিসে চালান কপি দেখান।',
    troubleshootingEn:
      'If payment stays Pending after deduction, verify your challan number on echallan.gov.bd or contact helpline 16445 / your Regional Passport Office with the receipt.',
    sourceName: 'Department of Immigration & Passports',
    sourceLink: 'https://www.epassport.gov.bd/instructions/passport-fees',
    lastVerifiedAt: '2026-09-22',
  },

  // 4. e-Mutation
  {
    serviceId: 4,
    caseType: 'all',
    feeBreakdownBn: [
      'আবেদনের সাথে প্রাথমিক ফি: কোর্ট ফি ২০ টাকা + নোটিশ জারি ফি ৫০ টাকা = ৭০ টাকা',
      'নামজারি অনুমোদনের পর ডিসিআর (DCR) ফি: রেকর্ড সংশোধন ১,০০০ টাকা + খতিয়ান সরবরাহ ১০০ টাকা = ১,১০০ টাকা',
      'মোট সরকারি ফি: ১,১৭০ টাকা (এর বাইরে কোনো দালাল বা অতিরিক্ত ফি প্রযোজ্য নয়)',
    ],
    feeBreakdownEn: [
      'Initial fee at submission: Court fee BDT 20 + Notice issuance fee BDT 50 = BDT 70',
      'DCR fee after AC Land approval: Record correction BDT 1,000 + Khatian supply BDT 100 = BDT 1,100',
      'Total official government fee: BDT 1,170 (no extra informal fees apply)',
    ],
    paymentMethods: ['EkPay', 'bKash', 'Nagad', 'Rocket', 'Upay', 'Visa / MasterCard'],
    paymentMethodsEn: ['EkPay', 'bKash', 'Nagad', 'Rocket', 'Upay', 'Visa / MasterCard'],
    paymentStepsBn: [
      'mutation.land.gov.bd-এ আবেদন সাবমিট করার সাথে সাথে অনলাইন গেটওয়ে (EkPay / মোবাইল ব্যাংকিং)-এ ৭০ টাকা পরিশোধ করুন।',
      'এসিল্যান্ড কর্তৃক নামজারি আবেদন মঞ্জুর হলে মোবাইলে এসএমএস আসবে; এরপর পোর্টালে লগইন করে "ডিসিআর ফি পরিশোধ (১,১০০ টাকা)" সম্পন্ন করুন।',
      'ফি পরিশোধের সাথে সাথেই কিউআর কোডযুক্ত অনলাইন ডিসিআর ও নামজারি খতিয়ান ডাউনলোড করতে পারবেন।',
    ],
    paymentStepsEn: [
      'Upon submitting your application on mutation.land.gov.bd, pay the initial BDT 70 fee online via EkPay / mobile banking.',
      'Once approved by the AC (Land) via SMS notification, log in and pay the BDT 1,100 DCR fee online.',
      'Download your QR-coded official DCR receipt and Mutation Khatian directly from the portal.',
    ],
    statusCheckLabelBn: 'mutation.land.gov.bd-এ আবেদনের অবস্থা ও ডিসিআর যাচাই করুন',
    statusCheckLabelEn: 'Check e-Mutation status & DCR verification',
    statusCheckUrl: 'https://mutation.land.gov.bd',
    troubleshootingBn:
      'অনলাইন পেমেন্ট আটকে গেলে ৩০ মিনিট পর "পেমেন্ট যাচাই" বাটনে ক্লিক করুন; সমস্যা সমাধান না হলে ট্র্যাকিং নম্বরসহ ভূমি সেবা কল সেন্টার ১৬১২২ নম্বরে যোগাযোগ করুন।',
    troubleshootingEn:
      'If payment hangs, click "Verify Payment" after 30 minutes; for unresolved issues, call the Land Service Call Center 16122 with your tracking ID.',
    sourceName: 'Ministry of Land (e-Mutation)',
    sourceLink: 'https://mutation.land.gov.bd',
    lastVerifiedAt: '2026-09-18',
  },

  // 5. Trade License
  {
    serviceId: 5,
    caseType: 'all',
    feeBreakdownBn: [
      'ব্যবসার শ্রেণি অনুযায়ী মূল লাইসেন্স ফি: ৫০০ – ২,৫০০+ টাকা (সিটি কর্পোরেশন/পৌরসভা/ইউপি ভেদে)',
      'সাইনবোর্ড কর: সাইনবোর্ডের আকার (বর্গফুট) অনুযায়ী নির্ধারিত কর + ১৫% ভ্যাট',
      'ফরম ও নবায়ন প্রক্রিয়াকরণ ফি: সংশ্লিষ্ট স্থানীয় সরকার তফসিল অনুযায়ী প্রযোজ্য',
    ],
    feeBreakdownEn: [
      'Base license fee by business category: BDT 500 – 2,500+ (varies by City Corp / Pourashava / UP)',
      'Signboard tax: Calculated per sq.ft. + 15% VAT on total fee',
      'Application/renewal processing fee as per local authority schedule',
    ],
    paymentMethods: ['EkPay', 'bKash / Nagad', 'অনুমোদিত ব্যাংক চালান (সিটি কর্পোরেশন পোর্টাল)'],
    paymentMethodsEn: ['EkPay', 'bKash / Nagad', 'Designated Bank Challan'],
    paymentStepsBn: [
      'etradelicense.gov.bd অথবা সংশ্লিষ্ট সিটি কর্পোরেশনের (DNCC/DSCC) ই-ট্রেড লাইসেন্স পোর্টালে আবেদন পূরণ করুন।',
      'সিস্টেম কর্তৃক স্বয়ংক্রিয়ভাবে হিসাবকৃত ফি ও ভ্যাট পোর্টালের অনলাইন পেমেন্ট গেটওয়ে (EkPay/ব্যাংক)-এ জমা দিন।',
      'পেমেন্ট কনফার্ম হওয়ার পর পোর্টাল থেকে কিউআর কোডযুক্ত ডিজিটাল ট্রেড লাইসেন্স ডাউনলোড করুন।',
    ],
    paymentStepsEn: [
      'Complete the application on etradelicense.gov.bd or your City Corporation e-Trade License portal.',
      'Pay the system-calculated fee, signboard tax, and 15% VAT via EkPay, mobile banking, or listed bank.',
      'Once confirmed, download the QR-verified digital Trade License directly.',
    ],
    statusCheckLabelBn: 'ই-ট্রেড লাইসেন্স পোর্টালে পেমেন্ট ও সনদ যাচাই করুন',
    statusCheckLabelEn: 'Verify Trade License payment & status',
    statusCheckUrl: 'https://etradelicense.gov.bd',
    troubleshootingBn:
      'ফি দেওয়ার পর লাইসেন্স ডাউনলোড না হলে পেমেন্ট ট্রানজেকশন আইডি (TrxID) সংরক্ষণ করে সংশ্লিষ্ট আঞ্চলিক রাজস্ব বিভাগে যোগাযোগ করুন বা ৩৩৩ নম্বরে কল করুন।',
    troubleshootingEn:
      'If the license does not unlock after payment, keep your TrxID and contact your local City Corporation / Pourashava revenue desk or call 333.',
    sourceName: 'Dhaka North City Corporation / BIDA',
    sourceLink: 'https://etradelicense.gov.bd',
    lastVerifiedAt: '2026-09-10',
  },

  // 6. Death Registration
  {
    serviceId: 6,
    caseType: 'all',
    feeBreakdownBn: [
      'মৃত্যুর ৪৫ দিনের মধ্যে নিবন্ধন: সম্পূর্ণ বিনামূল্যে (০ টাকা)',
      '৪৫ দিন থেকে ৫ বছর: সরকারি ফি ২৫ টাকা; ৫ বছরের বেশি: ৫০ টাকা',
    ],
    feeBreakdownEn: [
      'Death registration within 45 days: Completely Free (BDT 0)',
      '45 days to 5 years: BDT 25; Over 5 years: BDT 50',
    ],
    paymentMethods: ['ইউনিয়ন/পৌরসভা রসিদ', 'এ-চালান (A-Challan)'],
    paymentMethodsEn: ['Union Parishad / Municipality Counter Receipt', 'A-Challan'],
    paymentStepsBn: [
      'bdris.gov.bd-এ আবেদন করে প্রিন্ট কপি নিন।',
      '৪৫ দিন পার হলে নির্ধারিত ২৫/৫০ টাকা সংশ্লিষ্ট অফিসে জমা দিয়ে রসিদ সংগ্রহ করুন।',
    ],
    paymentStepsEn: [
      'Submit online on bdris.gov.bd and print the application summary.',
      'If past 45 days, pay the BDT 25/50 fee at the local registrar office and collect the receipt.',
    ],
    statusCheckLabelBn: 'bdris.gov.bd-এ আবেদনের অবস্থা দেখুন',
    statusCheckLabelEn: 'Check status on bdris.gov.bd',
    statusCheckUrl: 'https://bdris.gov.bd',
    troubleshootingBn: 'কোনো সমস্যা হলে ১৬১৬৩ হেল্পলাইনে কল করুন অথবা নিবন্ধক কার্যালয়ে রসিদসহ যোগাযোগ করুন।',
    troubleshootingEn: 'For payment or status issues, call helpline 16163 or contact the local registrar office.',
    sourceName: 'BDRIS (Office of the Registrar General)',
    sourceLink: 'https://bdris.gov.bd',
    lastVerifiedAt: '2026-09-15',
  },

  // 7. Driving License
  {
    serviceId: 7,
    caseType: 'all',
    feeBreakdownBn: [
      'লার্নার (শিক্ষানবিশ) ফি: ১ ক্যাটাগরি ৫১৮ টাকা (২ ক্যাটাগরি ৭৪৮ টাকা)',
      'স্মার্ট কার্ড ড্রাইভিং লাইসেন্স: অপেশাদার ~৪,৫৫৭ টাকা | পেশাদার ~২,৮৩০ টাকা (ভ্যাট ও ডেলিভারি চার্জসহ পরিবর্তনশীল)',
    ],
    feeBreakdownEn: [
      'Learner Permit Fee: BDT 518 (single vehicle class) / BDT 748 (dual class)',
      'Smart Card Driving License: Non-professional ~BDT 4,557 | Professional ~BDT 2,830 (incl. VAT, check BSP portal for exact challan)',
    ],
    paymentMethods: ['বিআরটিএ সার্ভিস পোর্টাল (BSP) অনলাইন পেমেন্ট', 'EkPay / bKash / Nagad / ব্যাংক কার্ড'],
    paymentMethodsEn: ['BRTA Service Portal (BSP) Online Gateway', 'EkPay / bKash / Nagad / Card'],
    paymentStepsBn: [
      'bsp.brta.gov.bd-এ লগইন করে লার্নার বা স্মার্ট কার্ড আবেদন ধাপে "ফি জমা দিন" ক্লিক করুন।',
      'নির্ধারিত মোবাইল ব্যাংকিং/কার্ডে ফি পরিশোধ করে সাথে সাথে ই-রসিদ ও লার্নার কার্ড প্রিন্ট করুন।',
    ],
    paymentStepsEn: [
      'Log in to bsp.brta.gov.bd and click "Pay Fee" during Learner or Smart Card submission.',
      'Complete payment via mobile banking/card and print your e-Receipt and Learner Permit.',
    ],
    statusCheckLabelBn: 'BSP পোর্টালে পেমেন্ট রসিদ ও লাইসেন্স স্ট্যাটাস দেখুন',
    statusCheckLabelEn: 'Check BSP payment & license status',
    statusCheckUrl: 'https://bsp.brta.gov.bd',
    troubleshootingBn:
      'টাকা কাটার পরও রসিদ না এলে BSP পোর্টালের "Payment Verification" অপশন ব্যবহার করুন অথবা বিআরটিএ হেল্পলাইন ১৬১০৭ / স্থানীয় বিআরটিএ সার্কেলে যোগাযোগ করুন।',
    troubleshootingEn:
      'Use "Payment Verification" on BSP if the receipt does not appear, or contact BRTA helpline 16107 / your local BRTA circle.',
    sourceName: 'Bangladesh Road Transport Authority (BRTA)',
    sourceLink: 'https://bsp.brta.gov.bd',
    lastVerifiedAt: '2026-09-20',
  },

  // 8. TIN Registration
  {
    serviceId: 8,
    caseType: 'all',
    feeBreakdownBn: ['নতুন ই-টিআইএন নিবন্ধন ও সনদ ডাউনলোড: সম্পূর্ণ বিনামূল্যে (০ টাকা — কোনো সরকারি ফি নেই)'],
    feeBreakdownEn: ['New e-TIN registration & certificate download: Completely Free (BDT 0 — no government fee)'],
    paymentMethods: ['বিনামূল্যে অনলাইন সেবা (কোনো পেমেন্ট গেটওয়ে প্রয়োজন নেই)'],
    paymentMethodsEn: ['Free Online Service (No payment required)'],
    paymentStepsBn: [
      'secure.incometax.gov.bd-এ রেজিস্ট্রেশন ও এনআইডি যাচাই সম্পন্ন করলেই সরাসরি সনদ তৈরি হবে — কাউকে কোনো টাকা দেবেন না।',
    ],
    paymentStepsEn: [
      'Complete registration and NID OTP verification on secure.incometax.gov.bd to get your e-TIN instantly at zero cost.',
    ],
    statusCheckLabelBn: 'জাতীয় রাজস্ব বোর্ড ই-টিআইএন পোর্টাল',
    statusCheckLabelEn: 'Visit NBR e-TIN Portal',
    statusCheckUrl: 'https://secure.incometax.gov.bd',
    troubleshootingBn: 'ওটিপি বা এনআইডি ম্যাচ না হলে এনবিআর হেল্পলাইন ১৬৫৫৫ বা সংশ্লিষ্ট কর অঞ্চলে যোগাযোগ করুন।',
    troubleshootingEn: 'If OTP or NID verification fails, contact NBR helpline 16555 or your local tax circle.',
    sourceName: 'National Board of Revenue (NBR)',
    sourceLink: 'https://secure.incometax.gov.bd',
    lastVerifiedAt: '2026-09-20',
  },
];

module.exports = {
  VERIFIED_PREREQUISITES,
  VERIFIED_PAYMENT_GUIDANCE,
};
