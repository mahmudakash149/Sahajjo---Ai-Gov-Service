import json
import os
import sys

# Suppress noisy Paddle / oneDNN startup logs and avoid PIR+oneDNN bug on Windows CPU
os.environ.setdefault("FLAGS_allocator_strategy", "auto_growth")
os.environ.setdefault("GLOG_minloglevel", "2")
os.environ.setdefault("PADDLE_PDX_DISABLE_MODEL_SOURCE_CHECK", "True")
os.environ.setdefault("FLAGS_use_mkldnn", "0")
os.environ.setdefault("FLAGS_enable_pir_api", "0")

from paddleocr import PaddleOCR  # noqa: E402

_OCR_INSTANCES = {}


def get_ocr(lang: str = "en"):
    if lang not in _OCR_INSTANCES:
        try:
            _OCR_INSTANCES[lang] = PaddleOCR(
                use_doc_orientation_classify=False,
                use_doc_unwarping=False,
                use_textline_orientation=False,
                enable_mkldnn=False,
                lang=lang,
            )
        except TypeError:
            _OCR_INSTANCES[lang] = PaddleOCR(use_angle_cls=True, lang=lang, show_log=False)
    return _OCR_INSTANCES[lang]


def extract_lines(ocr_instance, image_path: str):
    lines = []
    scores = []

    if hasattr(ocr_instance, "predict"):
        results = ocr_instance.predict(image_path)
        for res in results:
            rec_texts = None
            rec_scores = None
            if isinstance(res, dict):
                rec_texts = res.get("rec_texts")
                rec_scores = res.get("rec_scores")
            elif hasattr(res, "json") and isinstance(res.json, dict):
                inner = res.json.get("res", res.json)
                rec_texts = inner.get("rec_texts")
                rec_scores = inner.get("rec_scores")
            elif hasattr(res, "get"):
                rec_texts = res.get("rec_texts")
                rec_scores = res.get("rec_scores")

            if rec_texts:
                for idx, txt in enumerate(rec_texts):
                    t = str(txt or "").strip()
                    if t:
                        lines.append(t)
                        if rec_scores and idx < len(rec_scores):
                            scores.append(float(rec_scores[idx]))
    else:
        results = ocr_instance.ocr(image_path, cls=True)
        for page in results or []:
            for item in page or []:
                if len(item) >= 2 and isinstance(item[1], (list, tuple)):
                    t = str(item[1][0] or "").strip()
                    s = float(item[1][1]) if len(item[1]) > 1 else 0.85
                    if t:
                        lines.append(t)
                        scores.append(s)

    avg_conf = round(sum(scores) / len(scores), 2) if scores else 0.0
    return {"text": "\n".join(lines), "lines": lines, "confidence": avg_conf}


def process_request(req: dict):
    image_path = req.get("imagePath")
    lang = req.get("lang", "en")
    if not image_path or not os.path.exists(image_path):
        return {"error": f"Image not found: {image_path}"}

    ocr = get_ocr(lang)
    out = extract_lines(ocr, image_path)
    return out


def main():
    if len(sys.argv) >= 2 and sys.argv[1] != "--worker":
        lang = sys.argv[2] if len(sys.argv) >= 3 else "en"
        res = process_request({"imagePath": sys.argv[1], "lang": lang})
        print(json.dumps(res, ensure_ascii=False))
        return

    # Persistent JSON-lines worker mode (pre-load model so first upload is fast)
    get_ocr("en")
    for raw_line in sys.stdin:
        line = raw_line.strip()
        if not line:
            continue
        try:
            req = json.loads(line)
            res = process_request(req)
        except Exception as exc:
            res = {"error": str(exc)}
        sys.stdout.write(json.dumps(res, ensure_ascii=False) + "\n")
        sys.stdout.flush()


if __name__ == "__main__":
    main()
