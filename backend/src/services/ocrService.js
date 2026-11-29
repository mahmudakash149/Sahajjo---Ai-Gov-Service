const path = require('path');
const dotenv = require('dotenv');
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const API_KEY = (process.env.GEMINI_API_KEY || '').trim();
const MODEL_NAME = 'gemini-3.5-flash-lite';

function computeReadability(result, docType) {
  if (docType === 'PHOTO') return true;
  if (!result || result.ocrEngine === 'unavailable') return false;
  const hasKeyField = Boolean(result.fullName || result.dateOfBirth || result.documentNumber);
  if (typeof result.confidence === 'number' && result.confidence < 0.45 && !hasKeyField) {
    return false;
  }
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
  if (API_KEY && buffer && buffer.length > 0) {
    let geminiResult = await extractWithGeminiVision(buffer, mimeType, docType, language);
    if (!geminiResult) {
      await new Promise((r) => setTimeout(r, 800));
      geminiResult = await extractWithGeminiVision(buffer, mimeType, docType, language);
    }
    if (geminiResult) {
      return { ...geminiResult, isReadable: computeReadability(geminiResult, docType) };
    }
  }

  // Fallback to Tesseract.js for image buffers
  if (mimeType && mimeType.startsWith('image/') && buffer && buffer.length > 0) {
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
    const text = (result && result.data && result.data.text ? result.data.text : '').trim();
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

  // Extract English Name (handles "Name: Mahmud Akash", "- Name: ...", or "Name:\nMahmud Akash")
  const enNameMatch = normalizedText.match(
    /(?:^|\n)\s*[-•*.:]*\s*(?:Applicant(?:'s)?\s*)?Name\s*[:\-]?\s*(?:\r?\n\s*)?([A-Za-z. ]{3,60})/i
  );
  // Extract Bangla Name (handles "নাম: মাহমুদ আকাশ", "নাম মাহমুদ আকাশ", or "- নাম : মাহমুদ আকাশ")
  const bnNameMatch = normalizedText.match(
    /(?:^|\n)\s*[-•*.:]*\s*নাম\s*[:\-]?\s*(?:\r?\n\s*)?([\u0980-\u09FF. ]{2,60})/
  );

  const fullNameEn = enNameMatch ? enNameMatch[1].trim() : null;
  const fullNameBn = bnNameMatch ? bnNameMatch[1].trim() : null;
  const fullName = fullNameEn || fullNameBn || null;

  // Extract Father's Name & Mother's Name (Bangla or English, with or without colon, same line or next line)
  const fatherMatch = normalizedText.match(
    /(?:^|\n)\s*[-•*.:]*\s*(?:Father(?:'s)?\s*Name|Father|পিতার\s*নাম|পিতা)\s*[:\-]?\s*(?:\r?\n\s*)?([A-Za-z.\u0980-\u09FF ]{2,60})/i
  );
  const motherMatch = normalizedText.match(
    /(?:^|\n)\s*[-•*.:]*\s*(?:Mother(?:'s)?\s*Name|Mother|মাতার\s*নাম|মাতা)\s*[:\-]?\s*(?:\r?\n\s*)?([A-Za-z.\u0980-\u09FF ]{2,60})/i
  );
  const addressMatch = normalizedText.match(
    /(?:^|\n)\s*[-•*.:]*\s*(?:Address|ঠিকানা)\s*[:\-]?\s*(?:\r?\n\s*)?([A-Za-z0-9,.\-\u0980-\u09FF ]{4,100})/i
  );

  // Prefer explicit Date of Birth lines (tolerate minor OCR typos like "Date of Bith") and avoid Issue/Registration/Expiry dates
  const dobLineMatch = normalizedText.match(
    /(?:Date\s*of\s*Bir?th|DOB|Birth\s*Date|জন্ম\s*তারিখ)\s*[:\-]?[^\n\r]{0,30}?(\d{4}-\d{2}-\d{2}|\d{2}[\/\-]\d{2}[\/\-]\d{4}|\d{2}\s+[A-Za-z]{3,9}\s+\d{4})/i
  );

  let dob = dobLineMatch ? dobLineMatch[1].trim() : null;
  if (!dob) {
    const lines = normalizedText.split(/\r?\n/);
    for (const line of lines) {
      if (/(?:issue|registration|expiry|valid|প্রদান|নিবন্ধন|জারি|মেয়াদ)/i.test(line)) {
        continue;
      }
      const m = line.match(/(\d{4}-\d{2}-\d{2}|\d{2}[\/\-]\d{2}[\/\-]\d{4}|\d{2}\s+[A-Za-z]{3,9}\s+\d{4})/);
      if (m) {
        dob = m[1].trim();
        break;
      }
    }
  }

  const labeledIdMatch = normalizedText.match(
    /(?:NID\s*No|Birth\s*Registration\s*No|Registration\s*No|Passport\s*No|Licen[cs]e\s*No|নিবন্ধন\s*নং|লাইসেন্স\s*নং|পরিচয়পত্র\s*নং)\s*[:\-]?\s*([A-Z0-9\-]{6,20})/i
  );
  const idMatch = labeledIdMatch || normalizedText.match(/\b(\d{10}|\d{12}|\d{13}|\d{17})\b/);

  const bloodMatch = normalizedText.match(
    /(?:Blood\s*Group|রক্তের\s*গ্রুপ|রক[^\n\r:]{0,18})\s*[:\-]\s*((?:AB|A|B|O)\s*[+-])/i
  );
  const issueMatch = normalizedText.match(
    /(?:Date\s*of\s*Issue|Issue\s*Date|ইস্যু\s*তারিখ|জারি\s*তারিখ|প্রদানের\s*তারিখ)\s*[:\-]?[^\n\r]{0,20}?(\d{4}-\d{2}-\d{2}|\d{2}[\/\-]\d{2}[\/\-]\d{4}|\d{2}\s+[A-Za-z]{3,9}\s+\d{4})/i
  );
  const expiryMatch = normalizedText.match(
    /(?:Date\s*of\s*Expiry|Expiry\s*Date|Valid\s*(?:Till|Until)|মেয়াদ\s*শেষ|মেয়াদ)\s*[:\-]?[^\n\r]{0,20}?(\d{4}-\d{2}-\d{2}|\d{2}[\/\-]\d{2}[\/\-]\d{4}|\d{2}\s+[A-Za-z]{3,9}\s+\d{4})/i
  );

  return {
    fullName,
    fullNameEn,
    fullNameBn,
    dateOfBirth: dob,
    documentNumber: idMatch ? idMatch[1].trim() : null,
    fatherName: fatherMatch ? fatherMatch[1].trim() : null,
    motherName: motherMatch ? motherMatch[1].trim() : null,
    address: addressMatch ? addressMatch[1].trim() : null,
    bloodGroup: bloodMatch ? bloodMatch[1].replace(/\s+/g, '').toUpperCase() : null,
    issueDate: issueMatch ? issueMatch[1].trim() : null,
    expiryDate: expiryMatch ? expiryMatch[1].trim() : null,
  };
}

module.exports = {
  extractDocumentFields,
  parseBasicFieldsFromText,
  computeReadability,
};
