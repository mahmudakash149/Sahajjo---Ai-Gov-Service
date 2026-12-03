const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');
const dotenv = require('dotenv');
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const API_KEY = (process.env.GEMINI_API_KEY || '').trim();
const MODEL_NAME = 'gemini-3.5-flash-lite';
// Set OCR_ENGINE=auto to use Gemini Vision first; default 'offline' uses PaddleOCR + Tesseract only.
const OCR_MODE = (process.env.OCR_ENGINE || 'offline').trim().toLowerCase();
const USE_GEMINI_OCR = OCR_MODE === 'auto' || OCR_MODE === 'gemini';

function computeReadability(result, docType) {
  if (docType === 'PHOTO') return true;
  if (!result || result.ocrEngine === 'unavailable') return false;
  if (typeof result.confidence === 'number' && result.confidence < 0.45 && !result.dateOfBirth && !result.documentNumber) {
    return false;
  }
  const hasKeyField = Boolean(result.fullName || result.dateOfBirth || result.documentNumber);
  if (!hasKeyField && String(result.rawText || '').trim().length < 15) {
    return false;
  }
  return true;
}

/**
 * Extract structured identity fields from an uploaded document buffer.
 * Uses Gemini Vision as primary OCR engine, with Tesseract.js as local fallback.
 */
async function extractDocumentFields(buffer, mimeType, docType = 'OTHER', language = 'bn') {
  if (USE_GEMINI_OCR && API_KEY && buffer && buffer.length > 0) {
    let geminiResult = await extractWithGeminiVision(buffer, mimeType, docType, language);
    if (!geminiResult) {
      await new Promise((r) => setTimeout(r, 800));
      geminiResult = await extractWithGeminiVision(buffer, mimeType, docType, language);
    }
    if (geminiResult) {
      return { ...geminiResult, isReadable: computeReadability(geminiResult, docType) };
    }
  }

  // Offline neural OCR: PaddleOCR (Python) for images, merging Bangla fields from Tesseract if needed
  if (mimeType && mimeType.startsWith('image/') && buffer && buffer.length > 0) {
    const paddleResult = await extractWithPaddleOcr(buffer);
    if (paddleResult) {
      const needsBanglaFields =
        !paddleResult.fullNameBn &&
        (!paddleResult.department || !paddleResult.fullName);
      if (needsBanglaFields) {
        const tessResult = await extractWithTesseract(buffer);
        if (tessResult && (tessResult.fullNameBn || tessResult.fatherName || tessResult.motherName || !paddleResult.fullName)) {
          const merged = {
            ...paddleResult,
            fullName: paddleResult.fullName || tessResult.fullName,
            fullNameEn: paddleResult.fullNameEn || tessResult.fullNameEn,
            fullNameBn: tessResult.fullNameBn || paddleResult.fullNameBn,
            fatherName: paddleResult.fatherName || tessResult.fatherName,
            motherName: paddleResult.motherName || tessResult.motherName,
            dateOfBirth: paddleResult.dateOfBirth || tessResult.dateOfBirth,
            documentNumber: paddleResult.documentNumber || tessResult.documentNumber,
            ocrEngine: 'paddleocr+tesseract',
          };
          return { ...merged, isReadable: computeReadability(merged, docType) };
        }
      }
      return { ...paddleResult, isReadable: computeReadability(paddleResult, docType) };
    }

    const tesseractResult = await extractWithTesseract(buffer);
    if (tesseractResult) {
      return { ...tesseractResult, isReadable: computeReadability(tesseractResult, docType) };
    }
  }

  const unavailable = {
    fullName: null,
    fullNameEn: null,
    fullNameBn: null,
    dateOfBirth: null,
    documentNumber: null,
    registrationNumber: null,
    fatherName: null,
    motherName: null,
    address: null,
    rawText: '',
    confidence: 0,
    ocrEngine: 'unavailable',
    bloodGroup: null,
    issueDate: null,
    expiryDate: null,
  };
  return { ...unavailable, isReadable: computeReadability(unavailable, docType) };
}

async function extractWithGeminiVision(buffer, mimeType, docType, language) {
  const supported = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
  const safeMime = supported.includes(mimeType) ? mimeType : 'image/jpeg';

  const prompt = `You are an OCR extraction engine for Bangladesh government service documents (NID, Online Birth Certificate, Passport, Driving License, SSC/HSC Certificate, Citizenship Certificate, Utility Bill).
Document Type hint: ${docType}
Preferred display language context: ${language === 'bn' ? 'Bangla/English' : 'English'}

CRITICAL EXTRACTION RULES:
1. Names: Bangladesh documents often print the person's name in Bangla (e.g. "মাহমুদ আকাশ") and/or English (e.g. "Mahmud Akash").
   - Put the English name in "fullNameEn". If ONLY Bangla is printed on the document, transliterate the Bangla name accurately into standard English spelling in "fullNameEn" (e.g., "মাহমুদ আকাশ" -> "Mahmud Akash").
   - Put the Bangla name in "fullNameBn" (if printed in Bangla, otherwise null).
   - Set "fullName" to "fullNameEn" if available, otherwise "fullNameBn".
2. Date of Birth: Extract ONLY the person's Date of Birth (জন্ম তারিখ / Date of Birth / DOB).
   - NEVER extract Issue Date (প্রদানের তারিখ / Date of Issue), Registration Date (নিবন্ধনের তারিখ / Date of Registration), or Expiry Date.
   - Normalize "dateOfBirth" strictly to YYYY-MM-DD (convert any Bangla digits ০-৯ to English digits 0-9).
3. If any field is not present or illegible, return null.

Respond ONLY with valid JSON:
{
  "fullName": "string or null",
  "fullNameEn": "string or null",
  "fullNameBn": "string or null",
  "dateOfBirth": "YYYY-MM-DD or null",
  "documentNumber": "string or null",
  "registrationNumber": "string or null",
  "fatherName": "string or null",
  "motherName": "string or null",
  "address": "string or null",
  "bloodGroup": "string or null",
  "issueDate": "YYYY-MM-DD or null",
  "expiryDate": "YYYY-MM-DD or null",
  "rawText": "short summary of extracted text",
  "confidence": 0.92
}`;

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL_NAME}:generateContent?key=${API_KEY}`;
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt },
              {
                inlineData: {
                  mimeType: safeMime,
                  data: buffer.toString('base64'),
                },
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.1,
          maxOutputTokens: 700,
          responseMimeType: 'application/json',
        },
      }),
    });

    const data = await response.json();
    if (!response.ok || !data.candidates || !data.candidates.length) {
      console.warn('[OCR Gemini Warning]', data.error ? data.error.message : 'No candidate returned');
      return null;
    }

    const rawText = data.candidates[0].content.parts[0].text.trim();
    const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    const parsed = JSON.parse(cleaned);

    const fullNameEn = parsed.fullNameEn || null;
    const fullNameBn = parsed.fullNameBn || null;
    const fullName = parsed.fullName || fullNameEn || fullNameBn || null;

    return {
      fullName,
      fullNameEn,
      fullNameBn,
      dateOfBirth: parsed.dateOfBirth || null,
      documentNumber: parsed.documentNumber || null,
      registrationNumber: parsed.registrationNumber || null,
      fatherName: parsed.fatherName || null,
      motherName: parsed.motherName || null,
      address: parsed.address || null,
      bloodGroup: parsed.bloodGroup || null,
      issueDate: parsed.issueDate || null,
      expiryDate: parsed.expiryDate || null,
      rawText: parsed.rawText || '',
      confidence: typeof parsed.confidence === 'number' ? parsed.confidence : 0.88,
      ocrEngine: 'gemini-vision',
    };
  } catch (err) {
    console.warn('[OCR Gemini Error]', err.message);
    return null;
  }
}

let paddleWorker = null;
let paddleBuffer = '';
let paddleQueue = Promise.resolve();

function getPaddlePythonPath() {
  const winVenv = path.resolve(__dirname, '../../python-ocr/.venv/Scripts/python.exe');
  if (fs.existsSync(winVenv)) return winVenv;
  const unixVenv = path.resolve(__dirname, '../../python-ocr/.venv/bin/python');
  if (fs.existsSync(unixVenv)) return unixVenv;
  return null;
}

function ensurePaddleWorker() {
  if (paddleWorker && !paddleWorker.killed) return paddleWorker;
  const pythonBin = getPaddlePythonPath();
  const scriptPath = path.resolve(__dirname, '../../python-ocr/ocr_worker.py');
  if (!pythonBin || !fs.existsSync(scriptPath)) return null;

  paddleBuffer = '';
  paddleWorker = spawn(pythonBin, [scriptPath, '--worker'], {
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  paddleWorker.on('exit', () => {
    paddleWorker = null;
  });
  paddleWorker.stderr.on('data', () => {
    // Ignore Paddle C++ / oneDNN info logs on stderr
  });
  return paddleWorker;
}

function runPaddleWorker(imagePath, lang = 'en') {
  const task = () =>
    new Promise((resolve, reject) => {
      const worker = ensurePaddleWorker();
      if (!worker) return reject(new Error('PaddleOCR worker unavailable'));

      let settled = false;
      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          cleanup();
          try {
            worker.kill();
          } catch (_) {
            // ignore
          }
          paddleWorker = null;
          reject(new Error('PaddleOCR timeout'));
        }
      }, 120000);

      const onData = (chunk) => {
        paddleBuffer += chunk.toString('utf8');
        const nlIdx = paddleBuffer.indexOf('\n');
        if (nlIdx === -1) return;
        const line = paddleBuffer.slice(0, nlIdx).trim();
        paddleBuffer = paddleBuffer.slice(nlIdx + 1);
        if (!line) return;
        settled = true;
        clearTimeout(timer);
        cleanup();
        try {
          resolve(JSON.parse(line));
        } catch (err) {
          reject(err);
        }
      };

      const onExit = (code) => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          cleanup();
          reject(new Error(`PaddleOCR worker exited (${code})`));
        }
      };

      function cleanup() {
        worker.stdout.off('data', onData);
        worker.off('exit', onExit);
      }

      worker.stdout.on('data', onData);
      worker.once('exit', onExit);
      worker.stdin.write(JSON.stringify({ imagePath, lang }) + '\n');
    });

  paddleQueue = paddleQueue.then(task, task);
  return paddleQueue;
}

async function extractWithPaddleOcr(buffer) {
  if (!getPaddlePythonPath()) return null;
  const tempPath = path.join(os.tmpdir(), `sahajjo_paddle_${Date.now()}_${Math.random().toString(36).slice(2)}.png`);
  try {
    let imgBuffer = buffer;
    try {
      const sharp = require('sharp');
      imgBuffer = await sharp(buffer).rotate().png().toBuffer();
    } catch (_) {
      // Use raw buffer if sharp conversion fails
    }
    fs.writeFileSync(tempPath, imgBuffer);

    const res = await runPaddleWorker(tempPath, 'en');
    if (!res || res.error) {
      console.warn('[OCR Paddle Warning]', res ? res.error : 'Empty response');
      return null;
    }

    const text = String(res.text || '').trim();
    if (!text) return null;
    const parsed = parseBasicFieldsFromText(text);
    return {
      ...parsed,
      rawText: text.slice(0, 800),
      confidence: typeof res.confidence === 'number' ? res.confidence : 0.85,
      ocrEngine: 'paddleocr',
    };
  } catch (err) {
    console.warn('[OCR Paddle Error]', err.message);
    return null;
  } finally {
    try {
      if (fs.existsSync(tempPath)) fs.unlinkSync(tempPath);
    } catch (_) {
      // Ignore temp cleanup errors
    }
  }
}

async function preprocessImageForOcr(buffer) {
  try {
    const sharp = require('sharp');
    const image = sharp(buffer).rotate();
    const meta = await image.metadata();
    const targetWidth = meta.width && meta.width < 1800
      ? Math.min(meta.width * 2, 2600)
      : meta.width;

    let pipeline = image;
    if (targetWidth && meta.width && targetWidth > meta.width) {
      pipeline = pipeline.resize({ width: targetWidth, kernel: sharp.kernel.lanczos3 });
    }

    return await pipeline
      .grayscale()
      .normalize()
      .sharpen()
      .png()
      .toBuffer();
  } catch (err) {
    console.warn('[OCR Preprocess Warning]', err.message);
    return buffer;
  }
}

/**
 * Remove stray logo/photo artifacts and keep only lines with meaningful text or numbers.
 */
function cleanOcrText(text) {
  const lines = String(text || '').split(/\r?\n/);
  const cleaned = [];
  for (const rawLine of lines) {
    // Strip leading/trailing stray symbols often produced around card edges/logos
    const line = rawLine
      .replace(/^[\s|_=~`'".,:;\\/\-*•<>()\[\]{}]+/, '')
      .replace(/[\s|_=~`'".,:;\\/\-*•<>()\[\]{}]+$/, '')
      .trim();
    if (!line) continue;

    // Count real letters/digits vs total characters
    const alnumMatches = line.match(/[\p{L}\p{N}]/gu) || [];
    if (alnumMatches.length < 3) continue;
    if (alnumMatches.length / line.length < 0.45) continue;

    cleaned.push(line);
  }
  return cleaned.join('\n');
}

async function extractWithTesseract(buffer) {
  try {
    const Tesseract = require('tesseract.js');
    const processedBuffer = await preprocessImageForOcr(buffer);
    let result;
    try {
      result = await Tesseract.recognize(processedBuffer, 'eng+ben');
    } catch (_langErr) {
      result = await Tesseract.recognize(processedBuffer, 'eng');
    }
    const raw = (result && result.data && result.data.text ? result.data.text : '').trim();
    const text = cleanOcrText(raw);
    const parsed = parseBasicFieldsFromText(text);
    return {
      ...parsed,
      rawText: text.slice(0, 500),
      confidence: result && result.data && typeof result.data.confidence === 'number'
        ? Number((result.data.confidence / 100).toFixed(2))
        : 0.65,
      ocrEngine: 'tesseract',
    };
  } catch (err) {
    console.warn('[OCR Tesseract Error]', err.message);
    return null;
  }
}

function normalizeBanglaDigits(str) {
  const map = { '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4', '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9' };
  return String(str || '').replace(/[০-৯]/g, (d) => map[d] || d);
}

function parseBasicFieldsFromText(text) {
  if (!text) {
    return {
      fullName: null,
      fullNameEn: null,
      fullNameBn: null,
      dateOfBirth: null,
      documentNumber: null,
      fatherName: null,
      motherName: null,
      address: null,
      bloodGroup: null,
      issueDate: null,
      expiryDate: null,
    };
  }

  const normalizedText = normalizeBanglaDigits(text);

  // Extract English Name (handles "Name: Mahmud Akash", "- Name: ...", "Name:\nMahmud Akash", or ALL-CAPS card names)
  const enNameMatch = normalizedText.match(
    /(?:^|\n)\s*[-•*.:‘’“”"'`~]*\s*(?:Applicant(?:'s)?\s*)?Name\s*[:\-]?\s*(?:\r?\n\s*)?([A-Za-z. ]{3,60})/i
  );
  let fallbackCapsName = null;
  let fallbackDept = null;
  if (!enNameMatch) {
    const capsMatches =
      normalizedText.match(/\b([A-Z\u00C0-\u00DE]{3,}(?: +[A-Z\u00C0-\u00DE]{3,}){1,3})\b/g) || [];
    const validCaps = capsMatches.filter(
      (c) =>
        !/\b(GOVERNMENT|BANGLADESH|REPUBLIC|UNIVERSITY|CARD|PASSPORT|DRIVING|LICENCE|LICENSE|NATIONAL|BIRTH|PEOPLE)\b/.test(
          c
        )
    );
    if (validCaps.length > 0) {
      validCaps.sort((a, b) => b.length - a.length);
      fallbackCapsName = validCaps[0].trim();
      const escaped = fallbackCapsName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const nextLineMatch = normalizedText.match(new RegExp(`${escaped}\\s*\\r?\\n\\s*([A-Z]{2,10})\\b`));
      if (nextLineMatch) {
        fallbackDept = nextLineMatch[1].trim();
      }
    }
  }
  // Extract Bangla Name (handles "নাম: মাহমুদ আকাশ", "নাম মাহমুদ আকাশ", "- নাম : ...", or "‘ নাম: ...")
  const bnNameMatch = normalizedText.match(
    /(?:^|\n)\s*[-•*.:‘’“”"'`~]*\s*নাম\s*[:\-]?\s*(?:\r?\n\s*)?([\u0980-\u09FF. ]{2,60})/
  );

  const fullNameEn = enNameMatch ? enNameMatch[1].trim() : fallbackCapsName;
  const fullNameBn = bnNameMatch ? bnNameMatch[1].trim() : null;
  const fullName = fullNameEn || fullNameBn || null;

  // Extract Father's Name & Mother's Name (Bangla or English, with or without colon, same line or next line)
  const fatherMatch =
    normalizedText.match(
      /(?:^|\n)\s*[-•*.:‘’“”"'`~]*\s*(?:Father(?:'s)?\s*Name|Father|পিতার\s*নাম|পিতা)\s*[:\-]?\s*(?:\r?\n\s*)?([A-Za-z.\u0980-\u09FF ]{2,60})/i
    ) ||
    normalizedText.match(
      /(?:[FP]ather(?:\s*\/\s*Husband)?|Father\s*Name)\s*[:\-]?\s*(?:\r?\n\s*)?([A-Za-z. ]{2,60})/i
    );
  const motherMatch = normalizedText.match(
    /(?:^|\n)\s*[-•*.:‘’“”"'`~]*\s*(?:Mother(?:'s)?\s*Name|Mother|মাতার\s*নাম|মাতা)\s*[:\-]?\s*(?:\r?\n\s*)?([A-Za-z.\u0980-\u09FF ]{2,60})/i
  );
  const addressMatch = normalizedText.match(
    /(?:^|\n)\s*[-•*.:‘’“”"'`~]*\s*(?:Address|ঠিকানা)\s*[:\-]?\s*(?:\r?\n\s*)?([A-Za-z0-9,.\-\u0980-\u09FF ]{4,100})/i
  );

  // Prefer explicit Date of Birth lines (tolerate minor OCR typos like "Date of Bith", "Dato of Birth") and avoid Issue/Registration/Expiry dates
  const datePattern = '(\\d{4}-\\d{2}-\\d{2}|\\d{2}[\\/\\-]\\d{2}[\\/\\-]\\d{4}|\\d{2}[\\s\\-]+[A-Za-z]{3,9}[\\s\\-]+\\d{4})';
  const dobLineMatch = normalizedText.match(
    new RegExp(`(?:Dat[eo]\\s*of\\s*Bir?th|DOB|Birth\\s*Date|জন্ম\\s*তারিখ)\\s*[:\\-]?[\\s\\S]{0,30}?${datePattern}`, 'i')
  );

  let dob = dobLineMatch ? dobLineMatch[1].trim() : null;
  if (!dob) {
    const lines = normalizedText.split(/\r?\n/);
    for (const line of lines) {
      if (/(?:issue|registration|expiry|valid|প্রদান|নিবন্ধন|জারি|মেয়াদ)/i.test(line)) {
        continue;
      }
      const m = line.match(new RegExp(datePattern));
      if (m) {
        dob = m[1].trim();
        break;
      }
    }
  }

  const regNoMatch = normalizedText.match(
    /(?:[Rt]eg\.?\s*No|Registration\s*No|রেজি(?:স্ট্রেশন)?\s*নং)\s*[:\-]?\s*([A-Z0-9\-]{5,25})/i
  );
  const labeledIdMatch =
    normalizedText.match(
      /(?:NID\s*No|Birth\s*Registration\s*No|Registration\s*No|Passport\s*No|Licen[cs]e\s*No|ID\s*No|ID|Trade\s*Licen[cs]e\s*No|নিবন্ধন\s*নং|লাইসেন্স\s*নং|পরিচয়পত্র\s*নং)\s*[:\-]?\s*([A-Z0-9\-]{6,20})/i
    ) ||
    normalizedText.match(/(?:^|\n)\s*[A-Z]?D\s*[:\-]\s*(\d{10,20})\b/i) ||
    normalizedText.match(/\b(?:e-?TIN|TIN)\s*(?:No\.?)?\s*[:\-]\s*([0-9\-]{10,15})\b/i) ||
    normalizedText.match(/(?:^|\n)\s*[-•*.:]*\s*(?:No)\s*[:\-]\s*([A-Z0-9\-]{5,20})/i) ||
    normalizedText.match(/(?:Ref\.?|Rf\.?)\s*No\.?[\s\S]{0,60}?\b([A-Z]{2}\d{4,}[A-Z0-9]*)\b/i) ||
    normalizedText.match(/(?:^|\n)\s*([A-Z]{1,2}\d{7,8})\s*(?=\r?\n|$)/) ||
    normalizedText.match(/([A-Z]{1,2}\d{7,8})BGD/);
  const idMatch = labeledIdMatch || normalizedText.match(/\b(\d{10}|\d{12}|\d{13}|\d{17})\b/);

  const bloodMatch =
    normalizedText.match(
      /(?:Blood\s*Group|রক্তের\s*গ্রুপ|রক[^\n\r:]{0,18})\s*[:\-]?[\s\S]{0,20}?((?:AB|A|B|O)\s*\(?\s*[+-]\s*\)?)/i
    ) || normalizedText.match(/(?:^|\n)\s*((?:AB|A|B|O)\s*\(?\s*[+-]\s*\)?(?:VE)?)\s*(?=\r?\n|$)/i);
  const deptMatch = normalizedText.match(
    /(?:^|\n)\s*(?:Dept\.?|Department)\s*[:\-]?\s*([A-Za-z &.,]{2,50})/i
  ) || normalizedText.match(
    /(?:^|\n)\s*((?:B\.?\s*Sc\.?|M\.?\s*Sc\.?|B\.?\s*A\.?|M\.?\s*A\.?)\s+in\s+[A-Za-z &.,]{2,40})/i
  );
  const phoneMatch = normalizedText.match(
    /(?:Phone|Mobile|Cell|Contact|মোবাইল)\s*[:\-]?\s*(\+?8801[3-9]\d{8}|01[3-9]\d{8})/i
  ) || normalizedText.match(/\b(\+?8801[3-9]\d{8}|01[3-9]\d{8})\b/);
  let issueMatch = normalizedText.match(
    new RegExp(`(?:Date\\s*of\\s*[Il]ssue|Issue\\s*Date|Issued?\\s*on|ইস্যু\\s*তারিখ|জারি\\s*তারিখ|প্রদানের\\s*তারিখ)\\s*[:\\-]?[\\s\\S]{0,40}?${datePattern}`, 'i')
  );
  let expiryMatch = normalizedText.match(
    new RegExp(`(?:Date\\s*of\\s*Expiry|Expiry\\s*Date|Expires?\\s*on|Valid\\s*(?:Till|Until)|মেয়াদ\\s*শেষ|মেয়াদ)\\s*[:\\-]?[\\s\\S]{0,40}?${datePattern}`, 'i')
  );

  // Fallback for ID cards where labels ("Issued on" / "Expires on") are garbled but two DD-Mon-YYYY dates appear
  let fallbackIssue = null;
  let fallbackExpiry = null;
  if (!issueMatch && !expiryMatch) {
    const allMonDates = normalizedText.match(/\b\d{2}[\s\-]+[A-Za-z]{3,9}[\s\-]+\d{4}\b/g) || [];
    if (allMonDates.length >= 2) {
      const d0 = Date.parse(allMonDates[allMonDates.length - 2]);
      const d1 = Date.parse(allMonDates[allMonDates.length - 1]);
      if (!Number.isNaN(d0) && !Number.isNaN(d1) && d1 > d0) {
        fallbackIssue = allMonDates[allMonDates.length - 2].trim();
        fallbackExpiry = allMonDates[allMonDates.length - 1].trim();
      }
    }
  }

  const resolvedIssueDate = issueMatch ? issueMatch[1].trim() : fallbackIssue;
  const resolvedExpiryDate = expiryMatch ? expiryMatch[1].trim() : fallbackExpiry;

  // Avoid mistaking Issue/Expiry/Validity dates for Date of Birth in the fallback loop
  if (!dobLineMatch && dob) {
    if (dob === resolvedIssueDate || dob === resolvedExpiryDate) {
      dob = null;
    }
  }
  if (!dob) {
    const lines = normalizedText.split(/\r?\n/);
    for (const line of lines) {
      if (/(?:issue|registration|expir(?:y|e|es)|valid|প্রদান|নিবন্ধন|জারি|মেয়াদ)/i.test(line)) {
        continue;
      }
      const m = line.match(new RegExp(datePattern));
      if (m && m[1].trim() !== resolvedIssueDate && m[1].trim() !== resolvedExpiryDate) {
        dob = m[1].trim();
        break;
      }
    }
  }

  return {
    fullName,
    fullNameEn,
    fullNameBn,
    dateOfBirth: dob,
    documentNumber: idMatch ? idMatch[1].trim() : null,
    registrationNumber: regNoMatch ? regNoMatch[1].trim() : null,
    fatherName: fatherMatch ? fatherMatch[1].trim() : null,
    motherName: motherMatch ? motherMatch[1].trim() : null,
    address: addressMatch ? addressMatch[1].trim() : null,
    bloodGroup: bloodMatch ? bloodMatch[1].replace(/[\s()]+|VE$/gi, '').toUpperCase() : null,
    department: deptMatch ? deptMatch[1].trim() : fallbackDept,
    phone: phoneMatch ? phoneMatch[1].trim() : null,
    issueDate: resolvedIssueDate,
    expiryDate: resolvedExpiryDate,
  };
}

function warmupPaddleWorker() {
  if (!USE_GEMINI_OCR || !API_KEY) {
    ensurePaddleWorker();
  }
}

module.exports = {
  extractDocumentFields,
  parseBasicFieldsFromText,
  computeReadability,
  cleanOcrText,
  warmupPaddleWorker,
};
