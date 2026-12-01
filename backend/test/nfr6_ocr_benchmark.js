const fs = require('fs');
const path = require('path');
const { extractDocumentFields } = require('../src/services/ocrService');

function norm(s) {
  return String(s || '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

async function runBenchmark() {
  const dir = path.join(__dirname, 'mock-docs');
  const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));

  let printedTotal = 0;
  let printedPass = 0;
  let blurryTotal = 0;
  let blurryFlagged = 0;
  const failures = [];

  for (const item of manifest) {
    const buf = fs.readFileSync(path.join(dir, item.file));
    const res = await extractDocumentFields(buf, 'image/png', 'OTHER', 'en');

    if (item.isBlurry) {
      blurryTotal++;
      if (!res.isReadable) {
        blurryFlagged++;
      } else {
        failures.push({ file: item.file, reason: 'Blurry doc was not flagged unreadable', got: res });
      }
      continue;
    }

    printedTotal++;
    const nameOk = !item.expectedName || norm(res.fullNameEn || res.fullName).includes(norm(item.expectedName));
    const dobOk = !item.expectedDob || norm(res.dateOfBirth) === norm(item.expectedDob);
    const docOk = !item.expectedDocNo || norm(res.documentNumber) === norm(item.expectedDocNo);

    if (nameOk && dobOk && docOk) {
      printedPass++;
    } else {
      failures.push({
        file: item.file,
        expected: { name: item.expectedName, dob: item.expectedDob, docNo: item.expectedDocNo },
        got: {
          name: res.fullNameEn || res.fullName,
          dob: res.dateOfBirth,
          docNo: res.documentNumber,
          engine: res.ocrEngine,
          conf: res.confidence,
        },
      });
    }
  }

  const acc = printedTotal ? ((printedPass / printedTotal) * 100).toFixed(1) : '0.0';
  console.log(`\n=== NFR6 Offline OCR Benchmark (30 Mock Documents) ===`);
  console.log(`Printed Docs Accurate: ${printedPass}/${printedTotal} (${acc}%) [SRS Target: >= 80%]`);
  console.log(`Blurry Docs Flagged Unreadable: ${blurryFlagged}/${blurryTotal}`);

  if (failures.length > 0) {
    console.log('\nFailures:');
    for (const f of failures) {
      console.log(JSON.stringify(f));
    }
  }
  process.exit(0);
}

runBenchmark().catch((err) => {
  console.error(err);
  process.exit(1);
});
