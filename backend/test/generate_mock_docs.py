import json
import os
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont

OUT_DIR = os.path.join(os.path.dirname(__file__), "mock-docs")
os.makedirs(OUT_DIR, exist_ok=True)

FONT_PATH = r"C:\Windows\Fonts\Nirmala.ttc"
ARIAL_PATH = r"C:\Windows\Fonts\arial.ttf"


def get_font(size=22):
    for p in (FONT_PATH, ARIAL_PATH):
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


def render_doc(filename, header, lines, bg=(245, 248, 246), rotate_deg=0, brightness=1.0, blur_radius=0):
    img = Image.new("RGB", (900, 620), bg)
    draw = ImageDraw.Draw(img)
    title_font = get_font(26)
    body_font = get_font(21)

    draw.rectangle([20, 20, 880, 600], outline=(0, 106, 78), width=3)
    draw.rectangle([20, 20, 880, 82], fill=(0, 106, 78))
    draw.text((40, 36), header, fill=(255, 255, 255), font=title_font)

    y = 108
    for line in lines:
        draw.text((44, y), line, fill=(20, 25, 25), font=body_font)
        y += 42

    if rotate_deg:
        img = img.rotate(rotate_deg, expand=True, fillcolor=bg)
    if brightness != 1.0:
        img = ImageEnhance.Brightness(img).enhance(brightness)
    if blur_radius > 0:
        img = img.filter(ImageFilter.GaussianBlur(radius=blur_radius))

    path = os.path.join(OUT_DIR, filename)
    img.save(path)
    return path


DOCS = [
    # 1-4: NID
    ("01_nid_clean.png", "Government of Bangladesh - National ID Card", [
        "Name: Md. Tariqul Islam",
        "নাম: মোঃ তারিকুল ইসলাম",
        "Father: Md. Rafiqul Islam",
        "Mother: Amena Begum",
        "Date of Birth: 14-08-1996",
        "NID No: 19962610456789012",
    ], {"expectedName": "Md. Tariqul Islam", "expectedDob": "14-08-1996", "expectedDocNo": "19962610456789012", "isBlurry": False}, {}),
    ("02_nid_tilted.png", "Government of Bangladesh - Smart NID", [
        "Name: Nusrat Jahan",
        "Father: Abdul Kader",
        "Mother: Salma Akter",
        "Date of Birth: 22-11-1999",
        "NID No: 8251049382",
    ], {"expectedName": "Nusrat Jahan", "expectedDob": "22-11-1999", "expectedDocNo": "8251049382", "isBlurry": False}, {"rotate_deg": 2.5}),
    ("03_nid_lowlight.png", "Government of Bangladesh - National ID", [
        "Name: Farhan Ahmed",
        "Date of Birth: 05-03-1994",
        "NID No: 5541029384",
        "Address: Dhanmondi, Dhaka",
    ], {"expectedName": "Farhan Ahmed", "expectedDob": "05-03-1994", "expectedDocNo": "5541029384", "isBlurry": False}, {"brightness": 0.72, "bg": (225, 230, 228)}),
    ("04_nid_mismatch_sample.png", "Government of Bangladesh - National ID", [
        "Name: Tanvir Hasan",
        "Date of Birth: 10-01-1998",
        "NID No: 7341928374",
    ], {"expectedName": "Tanvir Hasan", "expectedDob": "10-01-1998", "expectedDocNo": "7341928374", "isBlurry": False}, {}),

    # 5-8: Birth Certificate
    ("05_birth_cert_clean.png", "BDRIS - Online Birth Certificate", [
        "Birth Registration No: 20012610456789012",
        "Name: Md. Tariqul Islam",
        "Date of Birth: 14-08-1996",
        "Father: Md. Rafiqul Islam",
        "Mother: Amena Begum",
        "Date of Issue: 12-05-2024",
    ], {"expectedName": "Md. Tariqul Islam", "expectedDob": "14-08-1996", "expectedDocNo": "20012610456789012", "isBlurry": False}, {}),
    ("06_birth_cert_adult.png", "BDRIS - Online Birth Certificate", [
        "Birth Registration No: 19992610987654321",
        "Name: Nusrat Jahan",
        "Date of Birth: 22-11-1999",
        "Date of Issue: 01-02-2023",
    ], {"expectedName": "Nusrat Jahan", "expectedDob": "22-11-1999", "expectedDocNo": "19992610987654321", "isBlurry": False}, {"rotate_deg": -2.0}),
    ("07_birth_cert_newborn.png", "BDRIS - Birth Registration Certificate", [
        "Registration No: 20252610112233445",
        "Name: Ayaan Rahman",
        "Date of Birth: 18-09-2025",
        "Father: Saifur Rahman",
        "Mother: Sadia Afrin",
        "Date of Issue: 02-10-2025",
    ], {"expectedName": "Ayaan Rahman", "expectedDob": "18-09-2025", "expectedDocNo": "20252610112233445", "isBlurry": False}, {}),
    ("08_birth_cert_mismatch.png", "BDRIS - Birth Certificate", [
        "Registration No: 19982610556677889",
        "Name: Tanvir Hossain",
        "Date of Birth: 11-01-1998",
        "Date of Issue: 19-06-2022",
    ], {"expectedName": "Tanvir Hossain", "expectedDob": "11-01-1998", "expectedDocNo": "19982610556677889", "isBlurry": False}, {}),

    # 9-12: e-Passport
    ("09_passport_48p.png", "PEOPLE'S REPUBLIC OF BANGLADESH - PASSPORT", [
        "Passport No: A04561234",
        "Name: MD TARIQUL ISLAM",
        "Nationality: BANGLADESHI",
        "Date of Birth: 14 AUG 1996",
        "Date of Issue: 10 JAN 2023",
        "Date of Expiry: 09 JAN 2033",
    ], {"expectedName": "MD TARIQUL ISLAM", "expectedDob": "14 AUG 1996", "expectedDocNo": "A04561234", "isBlurry": False}, {}),
    ("10_passport_64p.png", "PEOPLE'S REPUBLIC OF BANGLADESH - PASSPORT", [
        "Passport No: B09876543",
        "Name: NUSRAT JAHAN",
        "Date of Birth: 22 NOV 1999",
        "Date of Issue: 15 MAR 2024",
        "Date of Expiry: 14 MAR 2034",
    ], {"expectedName": "NUSRAT JAHAN", "expectedDob": "22 NOV 1999", "expectedDocNo": "B09876543", "isBlurry": False}, {"rotate_deg": 1.8}),
    ("11_passport_renewal.png", "PEOPLE'S REPUBLIC OF BANGLADESH - PASSPORT", [
        "Passport No: EF1122334",
        "Name: FARHAN AHMED",
        "Date of Birth: 05 MAR 1994",
        "Date of Issue: 20 JUL 2021",
        "Date of Expiry: 19 JUL 2031",
    ], {"expectedName": "FARHAN AHMED", "expectedDob": "05 MAR 1994", "expectedDocNo": "EF1122334", "isBlurry": False}, {"brightness": 0.85}),
    ("12_passport_official.png", "PEOPLE'S REPUBLIC OF BANGLADESH - PASSPORT", [
        "Passport No: OC5544332",
        "Name: KAMRUL HASAN",
        "Date of Birth: 01 JAN 1990",
        "Date of Issue: 04 APR 2022",
        "Date of Expiry: 03 APR 2027",
    ], {"expectedName": "KAMRUL HASAN", "expectedDob": "01 JAN 1990", "expectedDocNo": "OC5544332", "isBlurry": False}, {}),

    # 13-16: e-Mutation (Khatian / Dalil)
    ("13_mutation_khatian.png", "Ministry of Land - CS/RS Khatian Copy", [
        "Khatian No: 4521098765",
        "Name: Md. Tariqul Islam",
        "Father: Md. Rafiqul Islam",
        "Address: Savar, Dhaka",
        "Issue Date: 12-03-2025",
    ], {"expectedName": "Md. Tariqul Islam", "expectedDob": None, "expectedDocNo": "4521098765", "isBlurry": False}, {}),
    ("14_mutation_dalil.png", "Sub-Registry Office - Registered Sale Deed", [
        "Registration No: 2024998877",
        "Name: Nusrat Jahan",
        "Father: Abdul Kader",
        "Address: Uttara, Dhaka",
        "Issue Date: 08-11-2024",
    ], {"expectedName": "Nusrat Jahan", "expectedDob": None, "expectedDocNo": "2024998877", "isBlurry": False}, {"rotate_deg": -1.5}),
    ("15_mutation_khajna.png", "Upazila Land Office - Land Development Tax Receipt", [
        "ID No: 3029485712",
        "Name: Farhan Ahmed",
        "Address: Mirpur, Dhaka",
        "Issue Date: 15-01-2026",
    ], {"expectedName": "Farhan Ahmed", "expectedDob": None, "expectedDocNo": "3029485712", "isBlurry": False}, {}),
    ("16_mutation_warishan.png", "Union Parishad - Warishan Certificate", [
        "Registration No: 202511223344",
        "Name: Kamrul Hasan",
        "Father: Abdur Rahim",
        "Address: Gazipur Sadar, Gazipur",
        "Issue Date: 21-04-2025",
    ], {"expectedName": "Kamrul Hasan", "expectedDob": None, "expectedDocNo": "202511223344", "isBlurry": False}, {}),

    # 17-20: Trade License
    ("17_trade_dncc.png", "Dhaka North City Corporation - Trade License", [
        "Trade License No: TRAD-DNCC-004512",
        "Name: Tariqul Enterprise",
        "Address: Banani, Dhaka-1213",
        "Issue Date: 01-07-2025",
        "Expiry Date: 30-06-2026",
    ], {"expectedName": "Tariqul Enterprise", "expectedDob": None, "expectedDocNo": "TRAD-DNCC-004512", "isBlurry": False}, {}),
    ("18_trade_dscc.png", "Dhaka South City Corporation - Trade License", [
        "Trade License No: TRAD-DSCC-009821",
        "Name: Jahan Traders",
        "Address: Motijheel, Dhaka-1000",
        "Issue Date: 05-08-2025",
        "Expiry Date: 30-06-2026",
    ], {"expectedName": "Jahan Traders", "expectedDob": None, "expectedDocNo": "TRAD-DSCC-009821", "isBlurry": False}, {"rotate_deg": 1.2}),
    ("19_trade_ccc.png", "Chattogram City Corporation - Trade License", [
        "Trade License No: TRAD-CCC-007711",
        "Name: Ahmed Tech Solutions",
        "Address: Agrabad, Chattogram",
        "Issue Date: 10-09-2025",
        "Expiry Date: 30-06-2026",
    ], {"expectedName": "Ahmed Tech Solutions", "expectedDob": None, "expectedDocNo": "TRAD-CCC-007711", "isBlurry": False}, {}),
    ("20_trade_renewal.png", "Gazipur City Corporation - Trade License Renewal", [
        "Trade License No: TRAD-GCC-003344",
        "Name: Hasan Hardware",
        "Issue Date: 01-07-2026",
        "Expiry Date: 30-06-2027",
    ], {"expectedName": "Hasan Hardware", "expectedDob": None, "expectedDocNo": "TRAD-GCC-003344", "isBlurry": False}, {"brightness": 0.82}),

    # 21-23: Death Certificate
    ("21_death_bdris.png", "BDRIS - Official Death Certificate", [
        "Registration No: 20242610998877665",
        "Name: Late Abdur Rahman",
        "Father: Late Mokbul Hossain",
        "Date of Birth: 01-01-1948",
        "Date of Issue: 20-11-2024",
    ], {"expectedName": "Late Abdur Rahman", "expectedDob": "01-01-1948", "expectedDocNo": "20242610998877665", "isBlurry": False}, {}),
    ("22_death_hospital.png", "Dhaka Medical College - Medical Death Certificate", [
        "Registration No: 20252610776655443",
        "Name: Late Amena Khatun",
        "Date of Birth: 12-04-1955",
        "Date of Issue: 03-02-2025",
    ], {"expectedName": "Late Amena Khatun", "expectedDob": "12-04-1955", "expectedDocNo": "20252610776655443", "isBlurry": False}, {"rotate_deg": -1.5}),
    ("23_death_ward.png", "City Corporation - Death Registration", [
        "Registration No: 20252610334455667",
        "Name: Late Shamsul Haque",
        "Date of Birth: 05-06-1950",
        "Date of Issue: 18-05-2025",
    ], {"expectedName": "Late Shamsul Haque", "expectedDob": "05-06-1950", "expectedDocNo": "20252610334455667", "isBlurry": False}, {}),

    # 24-26: Driving License
    ("24_dl_smart.png", "BRTA - Professional E-Driving License", [
        "Ref. No: DK025040P178",
        "Name: Md. Tariqul Islam",
        "Father: Md. Rafiqul Islam",
        "Date of Birth: 14-08-1996",
        "Blood Group: O+",
        "Issue Date: 10-02-2024",
        "Expiry Date: 09-02-2029",
    ], {"expectedName": "Md. Tariqul Islam", "expectedDob": "14-08-1996", "expectedDocNo": "DK025040P178", "isBlurry": False}, {}),
    ("25_dl_nonprof.png", "BRTA - Non-Professional Driving License", [
        "License No: DL-9988776655",
        "Name: Nusrat Jahan",
        "Date of Birth: 22-11-1999",
        "Blood Group: A+",
        "Issue Date: 01-05-2025",
        "Expiry Date: 30-04-2035",
    ], {"expectedName": "Nusrat Jahan", "expectedDob": "22-11-1999", "expectedDocNo": "DL-9988776655", "isBlurry": False}, {"rotate_deg": 2.0}),
    ("26_dl_learner.png", "BRTA - Learner Driving Permit", [
        "License No: LR-1122334455",
        "Name: Farhan Ahmed",
        "Date of Birth: 05-03-1994",
        "Blood Group: B+",
        "Issue Date: 01-09-2026",
        "Expiry Date: 30-11-2026",
    ], {"expectedName": "Farhan Ahmed", "expectedDob": "05-03-1994", "expectedDocNo": "LR-1122334455", "isBlurry": False}, {}),

    # 27-28: e-TIN
    ("27_etin_clean.png", "National Board of Revenue - e-TIN Certificate", [
        "TIN: 456789012345",
        "Name: Md. Tariqul Islam",
        "Father: Md. Rafiqul Islam",
        "Address: Mirpur-10, Dhaka",
    ], {"expectedName": "Md. Tariqul Islam", "expectedDob": None, "expectedDocNo": "456789012345", "isBlurry": False}, {}),
    ("28_etin_tilted.png", "National Board of Revenue - e-TIN Certificate", [
        "TIN: 887766554433",
        "Name: Nusrat Jahan",
        "Address: Banani, Dhaka",
    ], {"expectedName": "Nusrat Jahan", "expectedDob": None, "expectedDocNo": "887766554433", "isBlurry": False}, {"rotate_deg": -1.8}),

    # 29-30: Intentionally Blurry / Unreadable (SRS Activity Diagram test)
    ("29_blurry_nid.png", "National ID Card", [
        "Name: Unreadable Blurry Sample",
        "Date of Birth: 01-01-1990",
    ], {"expectedName": None, "expectedDob": None, "expectedDocNo": None, "isBlurry": True}, {"blur_radius": 7, "brightness": 0.6}),
    ("30_blurry_birth.png", "Birth Certificate", [
        "Name: Blurry Test Sample",
        "Date of Birth: 02-02-2000",
    ], {"expectedName": None, "expectedDob": None, "expectedDocNo": None, "isBlurry": True}, {"blur_radius": 8, "brightness": 0.55}),
]

manifest = []
for fname, header, lines, truth, style in DOCS:
    render_doc(fname, header, lines, **style)
    manifest.append({"file": fname, **truth})

with open(os.path.join(OUT_DIR, "manifest.json"), "w", encoding="utf-8") as f:
    json.dump(manifest, f, indent=2, ensure_ascii=False)

print(f"Generated {len(manifest)} mock documents in {OUT_DIR}")
