class S {
  final String lang;
  const S(this.lang);

  String _t(String bn, String en) => lang == 'bn' ? bn : en;

  String get appName => _t('সাহায্য', 'Sahajjo');
  String get tagline => _t('সরকারি সেবা, সহজ নির্দেশনা', 'Government services, made simple');
  String get login => _t('লগইন', 'Login');
  String get register => _t('নিবন্ধন করুন', 'Register');
  String get createAccount => _t('নতুন অ্যাকাউন্ট খুলুন', 'Create an account');
  String get haveAccount => _t('আগে থেকেই অ্যাকাউন্ট আছে? লগইন করুন', 'Already have an account? Login');
  String get noAccount => _t('অ্যাকাউন্ট নেই? নিবন্ধন করুন', "Don't have an account? Register");
  String get fullName => _t('পুরো নাম', 'Full name');
  String get phone => _t('মোবাইল নম্বর', 'Mobile number');
  String get phoneOrEmail => _t('মোবাইল নম্বর বা ইমেইল', 'Mobile number or email');
  String get emailOptional => _t('ইমেইল (ঐচ্ছিক)', 'Email (optional)');
  String get password => _t('পাসওয়ার্ড', 'Password');
  String get confirmPassword => _t('পাসওয়ার্ড নিশ্চিত করুন', 'Confirm password');
  String get consent => _t(
      'আমি সম্মত যে আমার ব্যক্তিগত তথ্য শুধু সেবা প্রদানের জন্য ব্যবহার হবে এবং আমি যেকোনো সময় তা মুছে ফেলতে পারব।',
      'I consent to my personal data being used only to provide this service, and I understand I can delete it at any time.');
  String get welcome => _t('স্বাগতম', 'Welcome');
  String get logout => _t('লগআউট', 'Logout');
  String get deleteAccount => _t('আমার অ্যাকাউন্ট মুছুন', 'Delete my account');
  String get deleteConfirm => _t('আপনার অ্যাকাউন্ট ও সব তথ্য স্থায়ীভাবে মুছে যাবে। নিশ্চিত?', 'Your account and all data will be permanently deleted. Continue?');
  String get cancel => _t('বাতিল', 'Cancel');
  String get delete => _t('মুছুন', 'Delete');
  String get language => _t('ভাষা', 'Language');
  String get networkError => _t('সার্ভারের সাথে সংযোগ করা যায়নি।', 'Could not reach the server.');
  String get homePlaceholder => _t('সেবা তালিকা পরবর্তী ধাপে যুক্ত হবে।', 'Service catalog arrives in the next phase.');

  // Service catalog (FR3)
  String get services => _t('সেবা তালিকা', 'Service Catalog');
  String get searchHint => _t('সেবা খুঁজুন…', 'Search services…');
  String get noServices => _t('এই সেবাটি এখনও যুক্ত হয়নি, শীঘ্রই আসছে।', 'Service not available yet, coming soon.');
  String get retry => _t('আবার চেষ্টা করুন', 'Try again');
  String get priorityService => _t('অগ্রাধিকার সেবা', 'Priority service');
  String get category => _t('বিভাগ', 'Category');
  String get close => _t('বন্ধ করুন', 'Close');
  String get newApplicationTab => _t('নতুন আবেদন', 'New Application');
  String get correctionTab => _t('তথ্য সংশোধন ও নবায়ন', 'Correction & Renewal');
  String get serviceGuidelines => _t('সেবা সংক্রান্ত নির্দেশিকা', 'Official Service Guidelines');
  String get officialPortal => _t('অফিশিয়াল সরকারি পোর্টাল:', 'Official Government Portal:');
  String get importantTips => _t('জরুরি সতর্কতা ও পরামর্শ:', 'Important Notes & Tips:');
  String get viewDetails => _t('নির্দেশনা দেখুন', 'View Guidance');
  String get tapForFullGuidance => _t('প্রয়োজনীয় কাগজপত্র ও নিয়মাবলী দেখতে চাপুন', 'Tap to view required documents & steps');
  String get openingPortal => _t('সরকারি পোর্টাল ব্রাউজারে খোলা হচ্ছে… (লিংকটি কপি করা হয়েছে)', 'Opening official portal in browser… (Link copied to clipboard)');
  String get linkCopied => _t('লিংকটি ক্লিপবোর্ডে কপি করা হয়েছে। ব্রাউজারে পেস্ট করে ভিজিট করুন।', 'Link copied to clipboard. Paste in your browser to visit.');
  String get visitPortal => _t('ওয়েবসাইটে যান', 'Visit Portal');
  String get copyLink => _t('কপি করুন', 'Copy Link');

  // Service Request Input (FR4)
  String get tabRequest => _t('সহায়তা চান', 'Ask Sahajjo');
  String get tabCatalog => _t('সকল সেবা', 'Service Catalog');
  String get requestHeader => _t('কী সেবা বা সাহায্য প্রয়োজন?', 'What service or help do you need?');
  String get requestSubheader => _t('আপনার প্রয়োজনীয় সেবা সম্পর্কে বাংলায় বা ইংরেজিতে লিখুন', 'Describe the service you need in Bangla or English');
  String get requestHint => _t('যেমন: আমি নতুন পাসপোর্টের আবেদন করতে চাই, কী কী কাগজপত্র লাগবে?', 'e.g., What documents are required to apply for a new passport?');
  String get submitRequest => _t('অনুরোধ পাঠান', 'Submit Request');
  String get submitting => _t('পাঠানো হচ্ছে…', 'Submitting…');
  String get requestSuccess => _t('আপনার অনুরোধ সফলভাবে জমা হয়েছে!', 'Your request has been submitted successfully!');
  String get requestTrackingId => _t('ট্র্যাকিং আইডি:', 'Tracking ID:');
  String get suggestionsTitle => _t('সাধারণ কিছু অনুরোধ (চাপুন):', 'Common requests (tap to use):');
  String get chipPassport => _t('পাসপোর্ট নবায়ন আবেদন', 'Passport renewal');
  String get chipNid => _t('জাতীয় পরিচয়পত্রে নাম সংশোধন', 'NID name correction');
  String get chipTrade => _t('নতুন ট্রেড লাইসেন্স নিবন্ধন', 'New trade license');
  String get chipMutation => _t('জমির ই-নামজারি আবেদন', 'e-Mutation of land');
  String get myRequestsTitle => _t('আমার অনুরোধসমূহ', 'My Requests');
  String get noRequestsYet => _t('এখনো কোনো অনুরোধ জমা দেওয়া হয়নি। উপরের বক্সে লিখে অনুরোধ পাঠান।', 'No requests submitted yet. Type above and submit.');
  String get statusSubmitted => _t('জমা হয়েছে', 'Submitted');
  String get statusUnderReview => _t('পর্যালোচনাধীন', 'Under Review');
  String get statusProcessed => _t('এআই বিশ্লেষিত', 'AI Analyzed');
  String get reqTextMinError => _t('অনুরোধের বিবরণ অন্তত ৩ অক্ষরের হতে হবে', 'Request description must be at least 3 characters');

  // AI Service Identification & Guidelines
  String get aiDiagnosisTitle => _t('এআই সেবা শনাক্তকরণ ও নির্দেশনা', 'AI Service Identification & Guide');
  String get identifiedService => _t('চিহ্নিত সরকারি সেবা:', 'Identified Government Service:');
  String get matchConfidence => _t('মিল', 'match');
  String get requiredDocs => _t('প্রয়োজনীয় কাগজপত্র:', 'Required Documents:');
  String get stepsTitle => _t('পরবর্তী করণীয় ধাপসমূহ:', 'Step-by-Step Procedure:');
  String get aiPoweredBadge => _t('সাহায্য জেমিনাই এআই দ্বারা বিশ্লেষিত', 'Analyzed by Sahajjo Gemini AI');
  String get tapToViewGuidance => _t('এআই নির্দেশনা দেখতে ট্যাপ করুন', 'Tap to view AI guidance');

  // FR6 Follow-up Questions & Clarification
  String get followUpTitle => _t('অধিকতর তথ্যের জন্য প্রশ্ন', 'Clarifying Follow-up Questions');
  String get followUpSubtitle => _t('নির্দেশনা ও প্রয়োজনীয় কাগজপত্র আরও নিখুঁত করতে নিচের তথ্য দিন:', 'Select an option below to tailor your required documents and steps:');
  String get refineGuidance => _t('নির্দেশনা নিখুঁত করুন', 'Refine Guidance');
  String get refining => _t('হালনাগাদ করা হচ্ছে…', 'Refining…');
  String get guidanceRefinedSuccess => _t('আপনার উত্তরের ভিত্তিতে সেবা নির্দেশিকা নিখুঁত করা হয়েছে!', 'Guidance refined successfully based on your answers!');
  String get refinedBadge => _t('✓ আপনার পছন্দের ভিত্তিতে সুনির্দিষ্ট', '✓ Tailored to your selection');
  String get selectAnswerPrompt => _t('অনুগ্রহ করে অন্তত একটি প্রশ্নের উত্তর দিন', 'Please select at least one option to refine');

  // FR7 Verified Document, Fee & Office Checklist
  String get verifiedChecklistTitle => _t('যাচাইকৃত কাগজপত্র ও ফি চেকলিস্ট', 'Verified Document & Fee Checklist');
  String get officialFeesTitle => _t('সরকারি ফি', 'Official Fees');
  String get responsibleOfficeTitle => _t('সংশ্লিষ্ট অফিস', 'Responsible Office');
  String get mandatoryBadge => _t('আবশ্যক', 'Mandatory');
  String get optionalBadge => _t('প্রযোজ্য ক্ষেত্রে', 'Optional');
  String get verifiedSourceLabel => _t('তথ্যের উৎস:', 'Source:');
  String get lastVerifiedLabel => _t('সর্বশেষ যাচাই:', 'Last Verified:');
  String get notVerifiedTitle => _t('যাচাইকৃত নয়', 'Not Verified');
  String get caseTypeLabel => _t('ধরন:', 'Case:');
  String get bdtUnit => _t('টাকা', 'BDT');

  // FR8-FR10 Verified Q&A
  String get tabAskQa => _t('প্রশ্ন করুন', 'Ask AI');
  String get askQaTitle => _t('যাচাইকৃত প্রশ্নোত্তর (FR8-FR10)', 'Verified Q&A (FR8-FR10)');
  String get askQaSubtitle => _t(
        'শুধুমাত্র যাচাইকৃত সরকারি ডাটাবেজ থেকে উৎস ও তারিখসহ উত্তর পান।',
        'Get answers strictly from verified government records with official sources.',
      );
  String get askQaHint => _t('আপনার প্রশ্ন লিখুন (যেমন: এনআইডি সংশোধন ফি কত?)', 'Type your question (e.g., What is the NID correction fee?)');
  String get askQaBtn => _t('যাচাইকৃত উত্তর দেখুন', 'Get Verified Answer');
  String get askingQa => _t('তথ্য খোঁজা হচ্ছে…', 'Searching records…');
  String get verifiedAnswerBadge => _t('যাচাইকৃত উত্তর', 'Verified Answer');
  String get unverifiedAnswerBadge => _t('যাচাইকৃত নয়', 'Not Verified');
  String get qaHistoryTitle => _t('সাম্প্রতিক প্রশ্নোত্তর', 'Recent Q&A');
  String get qaSample1 => _t('এনআইডি সংশোধন ফি কত?', 'What is the NID correction fee?');
  String get qaSample2 => _t('ই-পাসপোর্ট ফি কত?', 'What is the e-Passport fee?');
  String get qaSample3 => _t('ই-নামজারি ফি ও সময় কত?', 'What is the e-Mutation fee?');

  // Validation
  String get reqName => _t('নাম লিখুন (কমপক্ষে ২ অক্ষর)', 'Enter your name (min 2 characters)');
  String get badPhone => _t('সঠিক মোবাইল নম্বর দিন (01XXXXXXXXX)', 'Enter a valid mobile number (01XXXXXXXXX)');
  String get badEmail => _t('সঠিক ইমেইল দিন', 'Enter a valid email');
  String get reqField => _t('এই ঘরটি পূরণ করুন', 'This field is required');
  String get pwLength => _t('পাসওয়ার্ড ৮-৭২ অক্ষরের হতে হবে', 'Password must be 8-72 characters');
  String get pwLower => _t('একটি ছোট হাতের অক্ষর দিন (a-z)', 'Include a lowercase letter (a-z)');
  String get pwUpper => _t('একটি বড় হাতের অক্ষর দিন (A-Z)', 'Include an uppercase letter (A-Z)');
  String get pwDigit => _t('একটি সংখ্যা দিন (0-9)', 'Include a digit (0-9)');
  String get pwSpecial => _t(r'একটি বিশেষ চিহ্ন দিন (!@#$%^&*)', r'Include a special character (!@#$%^&*)');
  String get pwMismatch => _t('পাসওয়ার্ড মিলছে না', 'Passwords do not match');
  String get reqConsent => _t('নিবন্ধনের জন্য সম্মতি আবশ্যক', 'Consent is required to register');

  // Password Checklist
  String get pwReqTitle => _t('পাসওয়ার্ডের প্রয়োজনীয় শর্তসমূহ:', 'Password requirements:');
  String get pwReqLength => _t('কমপক্ষে ৮টি অক্ষর', 'At least 8 characters');
  String get pwReqUpper => _t('অন্তত ১টি বড় হাতের অক্ষর (A-Z)', 'At least one uppercase letter (A-Z)');
  String get pwReqLower => _t('অন্তত ১টি ছোট হাতের অক্ষর (a-z)', 'At least one lowercase letter (a-z)');
  String get pwReqDigit => _t('অন্তত ১টি সংখ্যা (০-৯)', 'At least one number (0-9)');
  String get pwReqSpecial => _t(r'অন্তত ১টি বিশেষ চিহ্ন (!@#$%^&*)', r'At least one special character (!@#$%^&*)');

  // OTP Login Strings
  String get otpTitle => _t('ওটিপি যাচাইকরণ', 'OTP Verification');
  String get otpSubtitle => _t('নিরাপদ কোড দিয়ে সরাসরি সাইন ইন করুন', 'Sign in securely with a one-time code');
  String get enterOtp => _t('৬-সংখ্যার ওটিপি কোড দিন', 'Enter 6-digit OTP code');
  String get otpSentTo => _t('এই নম্বরে ওটিপি পাঠানো হয়েছে:', 'Code has been sent to:');
  String get sendOtp => _t('ওটিপি পাঠান', 'Send OTP');
  String get verifyAndLogin => _t('যাচাই করুন ও লগইন করুন', 'Verify & Login');
  String get resendOtp => _t('পুনরায় কোড পাঠান', 'Resend code');
  String get resendIn => _t('পুনরায় পাঠানো যাবে:', 'Resend in:');
  String get changePhone => _t('নম্বর পরিবর্তন', 'Change number');
  String get demoNotice => _t('ডেমো ওটিপি কোড (স্বয়ংক্রিয় পূরণ করতে চাপুন):', 'Demo OTP Code (Tap to autofill):');

  // Forgot / Change Password Strings
  String get forgotPasswordTitle => _t('পাসওয়ার্ড পুনরুদ্ধার', 'Password Recovery');
  String get changePassOption => _t('১. পাসওয়ার্ড পরিবর্তন (Change Password)', '1. Change Password');
  String get changePassSubtitle => _t('ওটিপি যাচাই করে নতুন পাসওয়ার্ড দিন', 'Verify phone via OTP and set a new password');
  String get loginWithOtpOption => _t('২. ওটিপি দিয়ে সরাসরি লগইন', '2. Direct Login with OTP');
  String get loginWithOtpSubtitle => _t('পাসওয়ার্ড ছাড়া এককালীন কোড দিয়ে প্রবেশ করুন', 'Enter using a one-time SMS verification code');
  String get enterRegisteredPhone => _t('নিবন্ধিত মোবাইল নম্বর দিন', 'Enter your registered mobile number');
  String get resetPasswordHeader => _t('পাসওয়ার্ড রিসেট করুন', 'Reset Password');
  String get resetPasswordSubheader => _t('আপনার অ্যাকাউন্টের পাসওয়ার্ড পরিবর্তন করতে ৩টি সহজ ধাপ সম্পন্ন করুন', 'Complete 3 simple steps to update your account password');
  String get stepPhone => _t('মোবাইল নম্বর', 'Mobile Number');
  String get stepOtp => _t('ওটিপি যাচাই', 'Verify OTP');
  String get stepNewPw => _t('নতুন পাসওয়ার্ড', 'New Password');
  String get newPassword => _t('নতুন পাসওয়ার্ড', 'New Password');
  String get confirmNewPassword => _t('নতুন পাসওয়ার্ড নিশ্চিত করুন', 'Confirm New Password');
  String get updatePassword => _t('পাসওয়ার্ড সংরক্ষণ করুন', 'Save New Password');
  String get updatingPassword => _t('সংরক্ষণ করা হচ্ছে…', 'Saving…');
  String get passwordChangedSuccess => _t('পাসওয়ার্ড সফলভাবে পরিবর্তন করা হয়েছে! নতুন পাসওয়ার্ড দিয়ে লগইন করুন।', 'Password has been updated successfully! Please log in with your new password.');
  String get verifyOtpOnly => _t('ওটিপি যাচাই করুন', 'Verify OTP');

  // Document Upload & Readiness (FR11 - FR15)
  String get uploadDocsBtn => _t('কাগজপত্র আপলোড করুন', 'Upload Documents');
  String get docUploadTitle => _t('কাগজপত্র আপলোড ও রেডিনেস চেক', 'Document Upload & Readiness Check');
  String get docUploadSubtitle => _t('প্রয়োজনীয় কাগজপত্র আপলোড করে স্বয়ংক্রিয়ভাবে প্রস্তুত কিনা যাচাই করুন', 'Upload required documents to automatically verify your readiness');
  String get selectDocType => _t('ডকুমেন্টের ধরন বেছে নিন', 'Select Document Type');
  String get chooseFile => _t('ফাইল নির্বাচন করুন (JPG, PNG, PDF)', 'Choose File (JPG, PNG, PDF)');
  String get uploadedDocs => _t('আপলোডকৃত কাগজপত্র', 'Uploaded Documents');
  String get noDocsUploaded => _t('এখনও কোনো নথি আপলোড করা হয়নি।', 'No documents uploaded yet.');
  String get checkReadinessBtn => _t('রেডিনেস রিপোর্ট তৈরি করুন', 'Generate Readiness Report');
  String get preliminaryDisclaimer => _t('সতর্কতা: এটি শুধুমাত্র একটি প্রাথমিক যাচাইকরণ এবং কোনো অফিশিয়াল সরকারি অনুমোদন নয়।', 'Disclaimer: This is a preliminary check only and not an official government approval.');
  String get wrongAnswerBtn => _t('ভুল উত্তর?', 'Wrong answer?');
  String get wrongAnswerThanks => _t('ধন্যবাদ! এডমিন যাচাইয়ের জন্য উত্তরটি সংরক্ষণ করা হয়েছে।', 'Thanks! Flagged for administrator review.');
  String get browseCatalogBtn => _t('সার্ভিস ক্যাটালগ দেখুন', 'Browse Service Catalog');

  // FR28 Cross-Service Navigation
  String get prerequisitesTitle => _t('পূর্বশর্ত সেবা ও ধাপসমূহ (আগে যা লাগবে)', 'Prerequisite Services & Step Sequence');
  String get prerequisitesSubtitle => _t(
        'এই সেবার আগে নিচের সেবা/ডকুমেন্ট সম্পন্ন করা প্রয়োজন:',
        'Complete these prerequisite services/documents first in order:',
      );
  String get openPrereqService => _t('সেবা দেখুন', 'View Service');
  String get prereqStepsLabel => _t('করণীয় ধাপসমূহ:', 'Step-by-Step Guidelines:');
  String get applyPrereqBtn => _t('পূর্বশর্ত সেবা শুরু করুন', 'Start This Prerequisite');
  String get prerequisiteBadge => _t('পূর্বশর্ত', 'PREREQUISITE');
  String get prerequisiteForPrefix => _t('পূর্বশর্ত সেবা • মূল সেবা:', 'PREREQUISITE • For:');
  String get prerequisiteCompletedReturnMsg => _t(
        'পূর্বশর্ত সম্পন্ন হয়েছে! মূল সেবায় ফিরে যাওয়া হচ্ছে...',
        'Prerequisite completed! Returning to your original service...',
      );

  // FR29 Government Fees & Payment Guidance
  String get paymentGuideTitle => _t('সরকারি ফি ও পেমেন্ট নির্দেশিকা', 'Official Fee & Payment Guidance');
  String get feeBreakdownLabel => _t('বিস্তারিত সরকারি ফি:', 'Fee Breakdown:');
  String get supportedPaymentMethods => _t('স্বীকৃত পেমেন্ট মাধ্যম:', 'Officially Supported Payment Methods:');
  String get paymentStepsLabel => _t('ফি পরিশোধের ধাপসমূহ:', 'Step-by-Step Payment Instructions:');
  String get checkPaymentStatusBtn => _t('পেমেন্ট স্ট্যাটাস যাচাই', 'Check Payment Status');
  String get paymentTroubleshootLabel => _t('পেমেন্ট সমস্যা হলে করণীয়:', 'Payment Problem Troubleshooting:');

  // FR27 Service Record Administration
  String get tabAdmin => _t('অ্যাডমিন', 'Admin');
  String get adminPanelTitle => _t('সেবা রেকর্ড ব্যবস্থাপনা', 'Service Record Administration');
  String get adminRecordsTab => _t('সেবা রেকর্ড', 'Service Records');
  String get adminFeedbackTab => _t('ভুল উত্তর রিপোর্ট', 'Flagged Answers');
  String get addRecordBtn => _t('নতুন রেকর্ড', 'Add Record');
  String get editRecordTitle => _t('রেকর্ড সম্পাদনা', 'Edit Record');
  String get archiveRecordBtn => _t('আর্কাইভ', 'Archive');
  String get restoreRecordBtn => _t('পুনরুদ্ধার', 'Restore');
  String get archivedBadge => _t('আর্কাইভকৃত', 'Archived');
  String get activeBadge => _t('সক্রিয়', 'Active');
  String get markReviewedBtn => _t('পর্যালোচিত চিহ্নিত করুন', 'Mark Reviewed');

  // Admin Users Overview & User Profile
  String get adminUsersTab => _t('ইউজার ও সেবা', 'Users & Usage');
  String get totalUsersLabel => _t('মোট ইউজার', 'Total Users');
  String get totalRequestsLabel => _t('মোট অনুরোধ', 'Total Requests');
  String get servicesUsedLabel => _t('ব্যবহৃত সেবাসমূহ:', 'Services Used:');
  String get myProfile => _t('আমার প্রোফাইল', 'My Profile');
  String get editProfile => _t('তথ্য সম্পাদনা করুন', 'Edit Profile');
  String get saveChanges => _t('পরিবর্তন সংরক্ষণ করুন', 'Save Changes');
  String get profileUpdated => _t('প্রোফাইল সফলভাবে হালনাগাদ হয়েছে!', 'Profile updated successfully!');
  String get serviceHistory => _t('পূর্বে নেওয়া সেবাসমূহ', 'Previously Used Services');
  String get noServiceHistory => _t('এখনো কোনো সেবা নেওয়া হয়নি।', 'No services used yet.');
  String get currentPasswordLabel => _t('বর্তমান পাসওয়ার্ড (পাসওয়ার্ড বদলাতে চাইলে)', 'Current password (if changing password)');

  // Personal Plan, Progress Tracking, Next Action & Reminders
  String get tabMyPlan => _t('পরিকল্পনা', 'My Plan');
  String get myPlanTitle => _t('ব্যক্তিগত কর্মপরিকল্পনা', 'Personal Action Plan');
  String get myPlanSubtitle => _t('ধাপে ধাপে প্রস্তুতি, অগ্রগতি ও রিমাইন্ডার', 'Step-by-step preparation, progress & reminders');
  String get viewPlanBtn => _t('ধাপে ধাপে পরিকল্পনা দেখুন', 'View Step-by-Step Plan');
  String get noPlansYet => _t('এখনও কোনো পরিকল্পনা তৈরি হয়নি। সেবা অনুরোধ বা কাগজপত্র যাচাই থেকে পরিকল্পনা তৈরি করুন।', 'No personal plan yet. Submit a service request or readiness check to generate one.');
  String get nextActionLabel => _t('পরবর্তী করণীয়', 'Next Recommended Action');
  String get progressLabel => _t('সামগ্রিক অগ্রগতি', 'Overall Progress');
  String get remindersTitle => _t('অপেক্ষমান ধাপের রিমাইন্ডার', 'Pending-Step Reminders');
  String get notificationsToggle => _t('পুশ রিমাইন্ডার চালু রাখুন', 'Enable Push Reminders');
  String get notificationsInAppNote => _t('নোটিফিকেশন বন্ধ থাকায় রিমাইন্ডার শুধু অ্যাপের ভেতরেই দেখানো হচ্ছে।', 'Notifications are turned off — reminders are shown in-app only.');
  String get referenceNumberLabel => _t('আবেদনের রেফারেন্স নম্বর (ঐচ্ছিক)', 'Application Reference Number (Optional)');
  String get referenceNumberHint => _t('সরকারি পোর্টালে আবেদনের পর রেফারেন্স নম্বর লিখুন', 'Enter reference number after applying on official portal');
  String get saveReferenceBtn => _t('সংরক্ষণ করুন', 'Save');
  String get referenceSavedMsg => _t('রেফারেন্স নম্বর সংরক্ষিত হয়েছে।', 'Reference number saved.');
  String get selfSubmitDisclaimer => _t('সহায়তা নোট: সহায়ক অ্যাপ আপনার পক্ষে আবেদন জমা দেয় না; এটি আপনাকে ধাপে ধাপে প্রস্তুত থাকতে ও অগ্রগতি ট্র্যাক করতে সাহায্য করে।', 'Note: Sahajjo does not submit applications for you; it guides your steps and tracks your progress.');
  String get dependencyBlockedFallback => _t('আগের ধাপ সম্পন্ন না করে এই ধাপটি সম্পন্ন করা যাবে না।', 'Please complete the previous step before marking this step complete.');
  String get statusInProgress => _t('চলমান', 'In Progress');
  String get statusCompleted => _t('সম্পন্ন', 'Completed');
  String get completePlanBtn => _t('সম্পন্ন করুন', 'Complete');
  String get planCompletedLabel => _t('সম্পন্ন হয়েছে', 'Completed');
  String get completeAllStepsHint => _t('সকল ধাপ সম্পন্ন হলে বাটনটি সক্রিয় হবে', 'Complete all steps to activate this button');
  String get planCompletedSuccessMsg => _t('অভিনন্দন! আপনার কর্মপরিকল্পনা সম্পন্ন হিসেবে চিহ্নিত হয়েছে।', 'Plan marked as completed!');
  String get skipUploadHint => _t('আপনি কোনো নথি আপলোড করতে না চাইলে এই ধাপটি এড়িয়ে সরাসরি পরিকল্পনায় যেতে পারেন।', 'You can skip this option if you don\'t want to upload any document.');

  // Data Privacy & Controls (FR30)
  String get privacyControlsTitle => _t('ডেটা ও গোপনীয়তা নিয়ন্ত্রণ', 'Privacy & Data Controls');
  String get deleteAllDocsBtn => _t('সব আপলোডকৃত নথি মুছুন', 'Delete All Uploaded Documents');
  String get deleteAllDocsConfirm => _t('আপনার আপলোড করা সব নথি স্থায়ীভাবে মুছে ফেলা হবে। নিশ্চিত?', 'Permanently delete all your uploaded documents?');
  String get allDocsDeletedMsg => _t('সকল আপলোডকৃত নথি মুছে ফেলা হয়েছে।', 'All uploaded documents have been deleted.');
}
