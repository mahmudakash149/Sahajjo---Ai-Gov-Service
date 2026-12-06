const SERVICE_WORKFLOWS = {
  1: {
    nameBn: 'জন্ম নিবন্ধন',
    nameEn: 'Birth Registration',
    portalUrl: 'https://bdris.gov.bd',
    steps: [
      {
        titleBn: 'অনলাইন আবেদন ফর্ম পূরণ (BDRIS)',
        titleEn: 'Fill Online BDRIS Application',
        descriptionBn: 'bdris.gov.bd পোর্টালে গিয়ে সঠিক তথ্য দিয়ে জন্ম নিবন্ধনের আবেদন ফর্ম পূরণ ও প্রিন্ট করুন।',
        descriptionEn: 'Complete and print the birth registration form on bdris.gov.bd with accurate details.',
        portalUrl: 'https://bdris.gov.bd',
        daysOffset: 3,
      },
      {
        titleBn: 'সরকারি ফি / চালান পরিশোধ',
        titleEn: 'Pay Official Registration Fee',
        descriptionBn: 'প্রযোজ্য সরকারি ফি (৪৫ দিনের মধ্যে ফ্রি, এরপর ২৫–১০০ টাকা) পরিশোধ করে রশিদ সংগ্রহ করুন।',
        descriptionEn: 'Pay the applicable official fee (free within 45 days, otherwise BDT 25–100) and keep the receipt.',
        portalUrl: 'https://bdris.gov.bd',
        daysOffset: 5,
      },
      {
        titleBn: 'স্থানীয় কার্যালয়ে নথি জমা ও সনদ সংগ্রহ',
        titleEn: 'Submit Documents & Collect Certificate',
        descriptionBn: 'ইউনিয়ন পরিষদ, পৌরসভা বা সিটি কর্পোরেশন কার্যালয়ে মূল কাগজপত্র জমা দিয়ে জন্ম সনদ সংগ্রহ করুন।',
        descriptionEn: 'Submit original documents at your Union Parishad, Municipality, or City Corporation office to collect the certificate.',
        portalUrl: null,
        daysOffset: 10,
      },
    ],
  },
  2: {
    nameBn: 'এনআইডি তথ্য সংশোধন',
    nameEn: 'NID Correction',
    portalUrl: 'https://services.nidw.gov.bd',
    steps: [
      {
        titleBn: 'NIDW পোর্টালে লগইন ও আবেদন দাখিল',
        titleEn: 'Log in to NIDW Portal & Submit Request',
        descriptionBn: 'services.nidw.gov.bd-এ লগইন করে সংশোধন বা সেবা ফর্ম পূরণ করুন ও প্রিন্ট কপি রাখুন।',
        descriptionEn: 'Log in to services.nidw.gov.bd, submit your correction/service form, and save the application copy.',
        portalUrl: 'https://services.nidw.gov.bd',
        daysOffset: 3,
      },
      {
        titleBn: 'সংশোধন ফি পরিশোধ (বিকাশ/নগদ/রকেট)',
        titleEn: 'Pay Official NID Fee',
        descriptionBn: 'নির্ধারিত সরকারি ফি (সাধারণ ২৩০ টাকা / স্মার্ট কার্ড ৩৪৫ টাকা) পরিশোধ করে ট্রানজেকশন আইডি সংরক্ষণ করুন।',
        descriptionEn: 'Pay the official fee (BDT 230 regular / BDT 345 smart card) via MFS or bank and save the transaction ID.',
        portalUrl: 'https://services.nidw.gov.bd',
        daysOffset: 5,
      },
      {
        titleBn: 'নির্বাচন অফিসে যাচাই ও এনআইডি গ্রহণ',
        titleEn: 'Election Office Verification & Collection',
        descriptionBn: 'প্রয়োজন হলে উপজেলা/থানা নির্বাচন অফিসে মূল সনদপত্র প্রদর্শন করে অনুমোদিত এনআইডি ডাউনলোড বা সংগ্রহ করুন।',
        descriptionEn: 'Present original supporting certificates at the Upazila/Thana Election Office if called, then download/collect your updated NID.',
        portalUrl: 'https://services.nidw.gov.bd',
        daysOffset: 14,
      },
    ],
  },
  3: {
    nameBn: 'পাসপোর্ট সেবা',
    nameEn: 'Passport Services',
    portalUrl: 'https://www.epassport.gov.bd',
    steps: [
      {
        titleBn: 'ই-পাসপোর্ট অনলাইন আবেদন ও Summary Sheet প্রিন্ট',
        titleEn: 'Complete Online e-Passport Form & Print Summary',
        descriptionBn: 'epassport.gov.bd-এ আবেদন জমা দিয়ে Application Summary Sheet ও ফর্ম প্রিন্ট করুন।',
        descriptionEn: 'Submit your online application at epassport.gov.bd and print the Application Summary Sheet.',
        portalUrl: 'https://www.epassport.gov.bd',
        daysOffset: 3,
      },
      {
        titleBn: 'এ-চালান / ব্যাংকের মাধ্যমে পাসপোর্ট ফি পরিশোধ',
        titleEn: 'Pay e-Passport Fee via A-Challan / Bank',
        descriptionBn: 'পৃষ্ঠা ও মেয়াদ অনুযায়ী নির্ধারিত ফি (৪,০২৫–১৩,৮০০ টাকা) পরিশোধ করে রশিদ সংগ্রহ করুন।',
        descriptionEn: 'Pay the exact passport fee based on pages/validity and retain the payment slip.',
        portalUrl: 'https://www.epassport.gov.bd/instructions/passport-fees',
        daysOffset: 5,
      },
      {
        titleBn: 'আঞ্চলিক পাসপোর্ট অফিসে বায়োমেট্রিক এনরোলমেন্ট',
        titleEn: 'Biometric Appointment at Passport Office',
        descriptionBn: 'নির্ধারিত তারিখে মূল এনআইডি, পুরোনো পাসপোর্ট (নবায়নের ক্ষেত্রে) ও চালান কপিসহ ছবি ও আঙুলের ছাপ দিন।',
        descriptionEn: 'Attend your biometric appointment with original NID, old passport (if renewal), and payment slip.',
        portalUrl: 'https://www.epassport.gov.bd',
        daysOffset: 10,
      },
      {
        titleBn: 'পুলিশ ভেরিফিকেশন ও পাসপোর্ট সংগ্রহ',
        titleEn: 'Police Verification & Passport Collection',
        descriptionBn: 'ভেরিফিকেশন সম্পন্ন হওয়ার এসএমএস পেলে ডেলিভারি স্লিপ দেখিয়ে পাসপোর্ট সংগ্রহ করুন।',
        descriptionEn: 'After verification SMS confirmation, collect your passport using the delivery slip.',
        portalUrl: 'https://www.epassport.gov.bd',
        daysOffset: 21,
      },
    ],
  },
  4: {
    nameBn: 'ই-নামজারি',
    nameEn: 'e-Mutation',
    portalUrl: 'https://mutation.land.gov.bd',
    steps: [
      {
        titleBn: 'mutation.land.gov.bd-এ অনলাইন নামজারি আবেদন',
        titleEn: 'Submit Online e-Mutation Application',
        descriptionBn: 'দলিল, খতিয়ান ও খাজনা রশিদ স্ক্যান করে mutation.land.gov.bd-এ আবেদন দাখিল করুন এবং কোর্ট ফি ২০ টাকা পরিশোধ করুন।',
        descriptionEn: 'Upload scanned deed, khatian, and tax receipt on mutation.land.gov.bd and pay the BDT 20 court fee.',
        portalUrl: 'https://mutation.land.gov.bd',
        daysOffset: 3,
      },
      {
        titleBn: 'এসিল্যান্ড অফিসে মূল দলিল যাচাই ও শুনানি',
        titleEn: 'AC Land Office Hearing & Document Verification',
        descriptionBn: 'নোটিশ অনুযায়ী নির্ধারিত তারিখে মূল দলিলপত্রসহ উপজেলা ভূমি অফিসে উপস্থিত হয়ে শুনানিতে অংশ নিন।',
        descriptionEn: 'Attend the scheduled hearing at the Upazila AC Land Office with original deeds and ownership records.',
        portalUrl: 'https://mutation.land.gov.bd',
        daysOffset: 14,
      },
      {
        titleBn: 'ডিসিআর (DCR) ফি ১,১৫০ টাকা পরিশোধ ও খতিয়ান সংগ্রহ',
        titleEn: 'Pay Remaining DCR Fee & Download Khatian',
        descriptionBn: 'অনুমোদনের পর বাকি ১,১৫০ টাকা পরিশোধ করে অনলাইন কিউআর-যুক্ত খতিয়ান ডাউনলোড করুন।',
        descriptionEn: 'Upon approval, pay the remaining BDT 1,150 DCR fee and download your QR-verified Khatian.',
        portalUrl: 'https://mutation.land.gov.bd',
        daysOffset: 28,
      },
    ],
  },
  5: {
    nameBn: 'ট্রেড লাইসেন্স',
    nameEn: 'Trade License',
    portalUrl: 'https://dncc.gov.bd',
    steps: [
      {
        titleBn: 'সিটি কর্পোরেশন/পৌরসভা পোর্টালে আবেদন জমা',
        titleEn: 'Submit Trade License Application',
        descriptionBn: 'সংশ্লিষ্ট সিটি কর্পোরেশন বা পৌরসভার পোর্টালে ব্যবসার ধরন অনুযায়ী আবেদন ফর্ম পূরণ করুন।',
        descriptionEn: 'Submit the application form on your City Corporation or Municipality portal with business details.',
        portalUrl: 'https://dncc.gov.bd',
        daysOffset: 3,
      },
      {
        titleBn: 'নির্ধারিত লাইসেন্স ফি ও ভ্যাট পরিশোধ',
        titleEn: 'Pay Trade License Fee & VAT',
        descriptionBn: 'ব্যবসার শ্রেণি অনুযায়ী নির্ধারিত সরকারি ফি ও সাইনবোর্ড কর পরিশোধ করুন।',
        descriptionEn: 'Pay the assessed business license fee, signboard tax, and applicable VAT.',
        portalUrl: null,
        daysOffset: 6,
      },
      {
        titleBn: 'পরিদর্শন শেষে ট্রেড লাইসেন্স সনদ গ্রহণ',
        titleEn: 'Verification & Collect Trade License',
        descriptionBn: 'ফিল্ড ভেরিফিকেশন সম্পন্ন হলে অনলাইন বা আঞ্চলিক অফিস থেকে ট্রেড লাইসেন্স সংগ্রহ করুন।',
        descriptionEn: 'Once field inspection is complete, download or collect your official Trade License.',
        portalUrl: null,
        daysOffset: 12,
      },
    ],
  },
};

const DEFAULT_WORKFLOW = {
  nameBn: 'সরকারি সেবা',
  nameEn: 'Government Service',
  portalUrl: null,
  steps: [
    {
      titleBn: 'সংশ্লিষ্ট সরকারি পোর্টালে অনলাইন আবেদন পূরণ',
      titleEn: 'Submit Online Application on Official Portal',
      descriptionBn: 'যাচাইকৃত কাগজপত্র অনুযায়ী অফিসিয়াল পোর্টালে ফর্ম পূরণ করে আবেদন কপি সংরক্ষণ করুন।',
      descriptionEn: 'Fill out the official online form using your verified documents and save the copy.',
      portalUrl: null,
      daysOffset: 3,
    },
    {
      titleBn: 'নির্ধারিত সরকারি ফি / চালান পরিশোধ',
      titleEn: 'Pay Official Fee / Challan',
      descriptionBn: 'সরকারি চালান বা অনুমোদিত পেমেন্ট মাধ্যমে ফি জমা দিয়ে রশিদ সংরক্ষণ করুন।',
      descriptionEn: 'Pay the official fee through government challan or approved payment channels and keep the receipt.',
      portalUrl: null,
      daysOffset: 6,
    },
    {
      titleBn: 'মূল কাগজপত্র জমা ও চূড়ান্ত সনদ সংগ্রহ',
      titleEn: 'Submit Originals & Collect Approval',
      descriptionBn: 'সংশ্লিষ্ট সরকারি অফিসে মূল নথি প্রদর্শন করে চূড়ান্ত সনদ বা অনুমোদন সংগ্রহ করুন।',
      descriptionEn: 'Present original documents at the designated office and collect your final certificate or approval.',
      portalUrl: null,
      daysOffset: 14,
    },
  ],
};

function addDaysIso(days) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function isPaymentStepTitle(titleEn = '', titleBn = '') {
  const enMatch = /\b(fee|fees|challan|pay|payment|dcr)\b/i.test(String(titleEn || ''));
  const bnMatch = /(?:^|[\s/,(])(ফি|চালান|পরিশোধ|ডিসিআর)(?=$|[\s/,)])/.test(String(titleBn || ''));
  return enMatch || bnMatch;
}

function getStepMiniGuidelines(serviceId, stepOrder, titleEn = '', titleBn = '') {
  if (Number(stepOrder) === 1) {
    return {
      miniStepsBn: [
        'সকল মূল কাগজপত্র ও স্পষ্ট ফটোকপি একত্রিত করুন।',
        'সব নথিতে নিজের নাম, পিতা-মাতার নাম ও জন্মতারিখের বানান একই আছে কিনা মিলিয়ে দেখুন।',
        'রেডিনেস রিপোর্টে কোনো নথি বাকি বা অসঙ্গতি থাকলে আবেদন শুরুর আগে তা সমাধান করুন।',
      ],
      miniStepsEn: [
        'Gather all original documents along with clear photocopies.',
        'Verify that your name, parents\' names, and date of birth match across every document.',
        'Resolve any missing items or mismatches flagged in the Readiness Report before applying.',
      ],
    };
  }

  if (isPaymentStepTitle(titleEn, titleBn)) {
    return {
      miniStepsBn: [
        'নিচের সরকারি ফি ও পেমেন্ট নির্দেশিকা অনুযায়ী আপনার কেসের সঠিক ফি নিশ্চিত করুন।',
        'অনুমোদিত মাধ্যম (এ-চালান / বিকাশ / নগদ / ব্যাংক) ব্যবহার করে ফি পরিশোধ করুন।',
        'পেমেন্ট সম্পন্ন হলে ট্রানজেকশন আইডি (TrxID) ও রসিদ/চালান কপি সংরক্ষণ করুন।',
      ],
      miniStepsEn: [
        'Confirm the exact fee for your case using the Official Fee & Payment Guideline below.',
        'Complete payment using an approved channel (A-Challan, MFS, or designated bank).',
        'Save the Transaction ID (TrxID) and print/download the payment receipt or challan.',
      ],
    };
  }

  if (/(submit|fill|log in|online|portal|আবেদন|দাখিল|ফর্ম|লগইন)/i.test(`${titleEn} ${titleBn}`)) {
    return {
      miniStepsBn: [
        'অফিসিয়াল পোর্টালে অ্যাকাউন্ট তৈরি বা লগইন করুন।',
        'যাচাইকৃত কাগজপত্র দেখে নির্ভুলভাবে অনলাইন ফর্ম পূরণ করুন এবং প্রিন্ট/প্রিভিউ যাচাই করুন।',
        'প্রয়োজনীয় স্ক্যান কপি আপলোড করে আবেদন সাবমিট করুন ও ট্র্যাকিং/অ্যাপ্লিকেশন স্লিপ ডাউনলোড করুন।',
      ],
      miniStepsEn: [
        'Create an account or log in to the official government portal.',
        'Fill in all form fields carefully using your verified documents and review the preview.',
        'Upload scanned supporting documents, submit, and download the acknowledgement/tracking slip.',
      ],
    };
  }

  return {
    miniStepsBn: [
      'নির্ধারিত তারিখ ও সময়ে মূল কাগজপত্র ও আবেদন/রসিদ কপি সঙ্গে নিয়ে যান।',
      'সংশ্লিষ্ট কাউন্টার বা কর্মকর্তার কাছে বায়োমেট্রিক/মূল নথি যাচাই সম্পন্ন করুন।',
      'ডেলিভারি স্লিপ বা অনুমোদিত সনদ/কার্ড সংগ্রহ করে নিরাপদে সংরক্ষণ করুন।',
    ],
    miniStepsEn: [
      'Bring all original documents, application copy, and payment receipt on the scheduled date.',
      'Complete document verification or biometric enrollment at the designated office/counter.',
      'Collect your delivery slip or final approved certificate/card and store it safely.',
    ],
  };
}

/**
 * FR16: Build a deterministic, ordered step-by-step plan from serviceId, caseType, answers, and uploadedDocs.
 */
function generatePlanTemplate({
  serviceId = 0,
  serviceNameBn,
  serviceNameEn,
  caseType = 'new',
  userAnswers = {},
  uploadedDocs = [],
  readinessReport = null,
}) {
  const wf = SERVICE_WORKFLOWS[Number(serviceId)] || DEFAULT_WORKFLOW;
  const resolvedBn = serviceNameBn || wf.nameBn;
  const resolvedEn = serviceNameEn || wf.nameEn;

  const missingCount = readinessReport && Array.isArray(readinessReport.missingDocuments)
    ? readinessReport.missingDocuments.length
    : 0;
  const mismatchCount = readinessReport && Array.isArray(readinessReport.mismatches)
    ? readinessReport.mismatches.length
    : 0;
  const uploadedCount = Array.isArray(uploadedDocs) ? uploadedDocs.length : 0;

  let docDescBn;
  let docDescEn;
  if (uploadedCount === 0) {
    docDescBn = 'প্রয়োজনীয় কাগজপত্র আপলোড করে রেডিনেস রিপোর্ট যাচাই করুন।';
    docDescEn = 'Upload your required documents and run the Readiness Check before applying.';
  } else if (missingCount > 0 || mismatchCount > 0) {
    docDescBn = `আপনি ${uploadedCount}টি নথি আপলোড করেছেন, তবে ${missingCount}টি নথি বাকি এবং ${mismatchCount}টি অসঙ্গতি পাওয়া গেছে। আবেদন করার আগে এগুলো ঠিক করুন।`;
    docDescEn = `You uploaded ${uploadedCount} document(s), with ${missingCount} missing item(s) and ${mismatchCount} mismatch(es) to resolve before applying.`;
  } else {
    docDescBn = `আপনার আপলোডকৃত ${uploadedCount}টি নথি প্রাথমিকভাবে প্রস্তুত রয়েছে। মূল কপিগুলো হাতে রাখুন।`;
    docDescEn = `Your ${uploadedCount} uploaded document(s) passed the preliminary readiness check. Keep the originals ready.`;
  }

  const answerSummary = Object.values(userAnswers || {})
    .filter(Boolean)
    .slice(0, 3)
    .join(', ');
  const caseLabelBn = caseType === 'correction' ? 'তথ্য সংশোধন' : caseType === 'renewal' ? 'নবায়ন' : 'নতুন আবেদন';
  const caseLabelEn = caseType === 'correction' ? 'Correction' : caseType === 'renewal' ? 'Renewal' : 'New Application';

  const steps = [
    {
      stepOrder: 1,
      titleBn: `কাগজপত্র ও রেডিনেস যাচাই (${caseLabelBn})`,
      titleEn: `Prepare & Verify Required Documents (${caseLabelEn})`,
      descriptionBn: answerSummary ? `${docDescBn} (আপনার উত্তর: ${answerSummary})` : docDescBn,
      descriptionEn: answerSummary ? `${docDescEn} (Your case details: ${answerSummary})` : docDescEn,
      portalUrl: null,
      dueDate: addDaysIso(1),
      isCompleted: false,
      isPaymentStep: false,
      ...getStepMiniGuidelines(serviceId, 1),
    },
  ];

  wf.steps.forEach((s, idx) => {
    const stepOrder = idx + 2;
    steps.push({
      stepOrder,
      titleBn: s.titleBn,
      titleEn: s.titleEn,
      descriptionBn: s.descriptionBn,
      descriptionEn: s.descriptionEn,
      portalUrl: s.portalUrl || null,
      dueDate: addDaysIso(s.daysOffset),
      isCompleted: false,
      isPaymentStep: isPaymentStepTitle(s.titleEn, s.titleBn),
      ...getStepMiniGuidelines(serviceId, stepOrder, s.titleEn, s.titleBn),
    });
  });

  return {
    serviceId: Number(serviceId) || 0,
    serviceNameBn: resolvedBn,
    serviceNameEn: resolvedEn,
    caseType,
    progressPercent: 0,
    referenceNumber: null,
    notificationsEnabled: true,
    steps,
  };
}

function computeProgress(steps) {
  if (!Array.isArray(steps) || steps.length === 0) return 0;
  const done = steps.filter((s) => Boolean(s.isCompleted)).length;
  return Math.round((done / steps.length) * 100);
}

/**
 * FR18: Return the next recommended actionable step based on progress and dependencies.
 */
function getNextRecommendedAction(steps = []) {
  const ordered = [...steps].sort((a, b) => a.stepOrder - b.stepOrder);
  const completedOrders = new Set(ordered.filter((s) => s.isCompleted).map((s) => s.stepOrder));

  for (const step of ordered) {
    if (!step.isCompleted) {
      const prevOrder = step.stepOrder - 1;
      if (prevOrder < 1 || completedOrders.has(prevOrder)) {
        return {
          isAllDone: false,
          stepId: step.id,
          stepOrder: step.stepOrder,
          titleBn: step.titleBn,
          titleEn: step.titleEn,
          descriptionBn: step.descriptionBn,
          descriptionEn: step.descriptionEn,
          portalUrl: step.portalUrl || null,
          dueDate: step.dueDate || null,
        };
      }
    }
  }

  return {
    isAllDone: true,
    stepId: null,
    stepOrder: null,
    titleBn: 'সকল ধাপ সম্পন্ন হয়েছে!',
    titleEn: 'All Steps Completed!',
    descriptionBn: 'আপনার সকল প্রস্তুতি ধাপ সম্পন্ন। প্রয়োজনে রেফারেন্স নম্বর সংরক্ষণ করুন।',
    descriptionEn: 'All steps in your plan are complete. Keep your application reference number saved.',
    portalUrl: null,
    dueDate: null,
  };
}

/**
 * FR19: Build pending-step reminders for incomplete steps.
 */
function buildPendingReminders(plan) {
  const steps = Array.isArray(plan.steps) ? plan.steps : [];
  const next = getNextRecommendedAction(steps);
  const notificationsEnabled = plan.notificationsEnabled !== false;
  const reminders = [];

  for (const step of steps) {
    if (step.isCompleted) continue;
    const isNext = next && next.stepOrder === step.stepOrder;
    reminders.push({
      stepId: step.id,
      stepOrder: step.stepOrder,
      isNextAction: isNext,
      remindAt: step.dueDate || addDaysIso(3),
      deliveryChannel: notificationsEnabled ? 'push_and_in_app' : 'in_app_only',
      status: 'pending',
      messageBn: isNext
        ? `পরবর্তী করণীয় (ধাপ ${step.stepOrder}): ${step.titleBn} (সম্ভাব্য তারিখ: ${step.dueDate || 'শীঘ্রই'})`
        : `অপেক্ষমান ধাপ ${step.stepOrder}: ${step.titleBn}`,
      messageEn: isNext
        ? `Next Action (Step ${step.stepOrder}): ${step.titleEn} (Target date: ${step.dueDate || 'Soon'})`
        : `Pending Step ${step.stepOrder}: ${step.titleEn}`,
    });
  }

  return reminders;
}

/**
 * FR17 + UC-10 Alt Flow 5a: Validate dependency order before marking a step complete.
 */
function validateStepToggle(steps, targetStepId, markCompleted) {
  const ordered = [...steps].sort((a, b) => a.stepOrder - b.stepOrder);
  const target = ordered.find((s) => String(s.id) === String(targetStepId) || Number(s.stepOrder) === Number(targetStepId));
  if (!target) {
    return { ok: false, status: 404, messageBn: 'ধাপটি পাওয়া যায়নি।', messageEn: 'Step not found.' };
  }

  if (markCompleted) {
    const blockingStep = ordered.find((s) => s.stepOrder < target.stepOrder && !s.isCompleted);
    if (blockingStep) {
      return {
        ok: false,
        status: 409,
        code: 'DEPENDENCY_NOT_MET',
        requiredStepOrder: blockingStep.stepOrder,
        messageBn: `ধাপ ${target.stepOrder} সম্পন্ন করার আগে অবশ্যই ধাপ ${blockingStep.stepOrder} ("${blockingStep.titleBn}") সম্পন্ন করতে হবে।`,
        messageEn: `Please complete Step ${blockingStep.stepOrder} ("${blockingStep.titleEn}") before marking Step ${target.stepOrder} complete.`,
      };
    }
  }

  return { ok: true, target };
}

module.exports = {
  generatePlanTemplate,
  computeProgress,
  getNextRecommendedAction,
  buildPendingReminders,
  validateStepToggle,
  getStepMiniGuidelines,
  isPaymentStepTitle,
};
