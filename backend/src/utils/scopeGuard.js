/**
 * Scope guard for rejecting impossible, extraterrestrial, fictional, or clearly
 * out-of-scope requests/questions across both FR4/FR6 triage and FR8-FR10 Q&A.
 *
 * Uses strict word/script boundaries so legitimate Bangladesh locations or words
 * (e.g. "চাঁদপুর" / "chandpur", "মঙ্গলবার" / "mongolbar", "সংগ্রহ", "আগ্রহ")
 * are never falsely blocked.
 */

const LATIN_OUT_OF_SCOPE_RE =
  /\b(moon|lunar|mars|martian|jupiter|saturn|venus|mercury|uranus|neptune|pluto|galaxy|milky\s*way|universe|outer\s*space|cosmos|astronaut|spaceship|spacecraft|rocket|alien|aliens|ufo|exoplanet|interplanetary|chad|chade|chader|chadey|chand|chande|chander|mongol|mangal|mongole|mangale|groho|grohe|mongolgroho|mangalgroho|mohakash|mahakash|novochari|vingroho|hogwarts|wakanda|gotham|asgard|narnia|atlantis|time\s*travel|time\s*machine|dinosaur|dinosaurs|unicorn|teleport)\b/i;

// Bangla script doesn't work with \b, so guard both sides against Unicode Bengali range (\u0980-\u09FF).
const BANGLA_OUT_OF_SCOPE_RE =
  /(?<![\u0980-\u09FF])(চাঁদ|চাঁদে|চাঁদের|চন্দ্রে|চন্দ্রপৃষ্ঠ\S*|মঙ্গল|মঙ্গলে|মঙ্গলের|মঙ্গলগ্রহ\S*|গ্রহ|গ্রহে|গ্রহের|বৃহস্পতি|শনিগ্রহ\S*|শুক্রগ্রহ\S*|বুধগ্রহ\S*|প্লুটো|সূর্য|সূর্যে|সূর্যের|মহাকাশ\S*|মহাশূন্য\S*|নভোচারী\S*|ভিনগ্রহ\S*|এলিয়েন\S*|এলিয়েন\S*|রকেট\S*|ডাইনোসর\S*|টাইম\s*মেশিন)(?![\u0980-\u09FF])/;

function isOutOfScopeQuery(text) {
  const raw = String(text || '').trim();
  if (!raw) return false;
  return LATIN_OUT_OF_SCOPE_RE.test(raw) || BANGLA_OUT_OF_SCOPE_RE.test(raw);
}

function buildOutOfScopeDiagnosis(language = 'bn') {
  const isBn = language === 'bn';
  return {
    serviceId: 0,
    serviceName: 'Not Verified / Out of Scope',
    serviceNameBn: 'যাচাইকৃত নয় / সেবা বহির্ভূত',
    confidence: 0,
    outOfScope: true,
    isVerified: false,
    summary: isBn
      ? 'যাচাইকৃত নয় (Not Verified): আপনার অনুরোধটি বাংলাদেশের সরকারি সেবার আওতাভুক্ত বা বাস্তবসম্মত নয়। সাহায্য শুধুমাত্র যাচাইকৃত বাংলাদেশ সরকারি সেবা (যেমন: জন্ম নিবন্ধন, এনআইডি, পাসপোর্ট, ই-নামজারি, ট্রেড লাইসেন্স ইত্যাদি) বিষয়ে সহায়তা দেয়।'
      : 'Not Verified: Your request falls outside supported Bangladesh Government services or is not a valid real-world service request. Sahajjo only provides guidance for verified Bangladesh Government services.',
    requiredDocuments: [],
    steps: [],
    followUpQuestions: [],
    aiPowered: false,
  };
}

module.exports = {
  isOutOfScopeQuery,
  buildOutOfScopeDiagnosis,
};
