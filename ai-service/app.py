from flask import Flask, request, jsonify, render_template_string
import pytesseract
from PIL import Image
import cv2
import numpy as np
import re

app = Flask(__name__)

pytesseract.pytesseract.tesseract_cmd = r"C:\Program Files\Tesseract-OCR\tesseract.exe"

HTML_PAGE = """
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>OCR Invoice Tester</title>
</head>
<body>
    <h1>OCR Invoice Tester</h1>

    <form action="/upload" method="post" enctype="multipart/form-data">
        <input type="file" name="image" accept="image/*" required>
        <button type="submit">Upload and Scan</button>
    </form>

    {% if result %}
        <h2>OCR Result</h2>
        <p><strong>Vendor Name:</strong> {{ result.vendorName }}</p>
        <p><strong>Invoice Date:</strong> {{ result.invoiceDate }}</p>
        <p><strong>Total Amount:</strong> {{ result.totalAmount }}</p>

        <h3>Raw Text</h3>
        <pre>{{ result.rawText }}</pre>
    {% endif %}

    {% if error %}
        <p style="color:red;"><strong>Error:</strong> {{ error }}</p>
    {% endif %}
</body>
</html>
"""

def preprocess_image(pil_image):
    image = np.array(pil_image)

    if len(image.shape) == 3:
        gray = cv2.cvtColor(image, cv2.COLOR_RGB2GRAY)
    else:
        gray = image

    enlarged = cv2.resize(gray, None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC)
    denoised = cv2.GaussianBlur(enlarged, (3, 3), 0)

    thresh = cv2.threshold(
        denoised,
        0,
        255,
        cv2.THRESH_BINARY + cv2.THRESH_OTSU
    )[1]

    return thresh

def run_ocr_variants(pil_image):
    processed = preprocess_image(pil_image)

    texts = []

    text_psm3 = pytesseract.image_to_string(
        pil_image,
        lang="eng",
        config="--oem 3 --psm 3"
    )
    texts.append(text_psm3)

    text_psm11 = pytesseract.image_to_string(
        pil_image,
        lang="eng",
        config="--oem 3 --psm 11"
    )
    texts.append(text_psm11)

    text_processed = pytesseract.image_to_string(
        processed,
        lang="eng",
        config="--oem 3 --psm 6"
    )
    texts.append(text_processed)

    return texts

def score_text(text):
    score = 0
    lower = text.lower()

    if "amount due" in lower or "grand total" in lower or "total amount due" in lower:
        score += 3
    if "invoice" in lower:
        score += 2
    if re.search(r'(january|february|march|april|may|june|july|august|september|october|november|december)', lower):
        score += 2
    if "seller" in lower or "company name" in lower or "& co" in lower:
        score += 2

    return score + len(text) / 1000.0

def extract_vendor_name(lines):
    # 1. Seller: next line
    for i, line in enumerate(lines):
        if line.lower().startswith("seller:"):
            if i + 1 < len(lines):
                next_line = lines[i + 1].strip()
                if next_line:
                    return next_line

    # 2. Handle merged line like "Bill To Your Company Name"
    for line in lines:
        cleaned = line.strip()
        lower = cleaned.lower()

        if lower.startswith("bill to "):
            candidate = cleaned[8:].strip()
            if candidate:
                return candidate

    # 3. Explicit company name placeholder
    for line in lines:
        if "company name" in line.lower():
            cleaned = line.strip()
            cleaned = re.sub(r'(?i)^bill to\s+', '', cleaned).strip()
            if cleaned:
                return cleaned

    # 4. Split vendor like:
    # LICERIA
    # & CO.
    for i in range(len(lines) - 1):
        line1 = lines[i].strip()
        line2 = lines[i + 1].strip()

        if re.fullmatch(r'[A-Za-z][A-Za-z\s]{2,}', line1) and "&" in line2:
            return f"{line1} {line2}"

    # 5. A single line already containing & CO
    for line in lines:
        cleaned = line.strip()
        if "& CO" in cleaned.upper():
            return cleaned

    # 6. Fallback from top lines only
    ignore_words = [
        "bill to", "invoice", "invoice no", "invoice number", "date", "due date",
        "client name", "company address", "phone number", "email", "email/ website",
        "payment method", "description", "subtotal", "sub total", "tax", "grand total"
    ]

    for line in lines[:15]:
        cleaned = line.strip()

        if not cleaned:
            continue
        if len(cleaned) < 3:
            continue
        if cleaned.isdigit():
            continue
        if "@" in cleaned:
            continue
        if any(word in cleaned.lower() for word in ignore_words):
            continue
        if re.search(r'\d{3,}', cleaned):
            continue

        return cleaned

    return None

def extract_invoice_date(text):
    lines = [line.strip() for line in text.splitlines() if line.strip()]
    month_pattern = r'(January|February|March|April|May|June|July|August|September|October|November|December)'

    # Prefer invoice date, not due date
    for line in lines:
        lower = line.lower()
        if "due date" in lower:
            continue
        if "date" in lower or "invoice" in lower:
            match = re.search(
                month_pattern + r'\s*[.,:]?\s*(\d{1,2})\s*[.,:]?\s*(\d{4})',
                line,
                re.IGNORECASE
            )
            if match:
                month = match.group(1).title()
                day = str(int(match.group(2)))
                year = match.group(3)
                return f"{month} {day}, {year}"

    # General fallback
    match = re.search(
        month_pattern + r'\s*[.,:]?\s*(\d{1,2})\s*[.,:]?\s*(\d{4})',
        text,
        re.IGNORECASE
    )
    if match:
        month = match.group(1).title()
        day = str(int(match.group(2)))
        year = match.group(3)
        return f"{month} {day}, {year}"

    # Numeric fallback
    numeric = re.search(r'(\d{4}[-/]\d{2}[-/]\d{2}|\d{2}[-/]\d{2}[-/]\d{4})', text)
    if numeric:
        return numeric.group(1)

    return None

def extract_money_after_label(text, label):
    pattern = rf'{label}\s*[:\-]?\s*[#$]?\s*(\d+(?:[.,]\d{{2}})?)'
    match = re.search(pattern, text, re.IGNORECASE | re.DOTALL)
    if match:
        return match.group(1).replace(",", "")
    return None

def extract_total_amount(text):
    for label in [
        "GRAND TOTAL",
        "Amount Due",
        "Total Amount Due",
        "Balance Due"
    ]:
        value = extract_money_after_label(text, label)
        if value:
            return value

    value = extract_money_after_label(text, "Total")
    return value

def extract_fields(text):
    lines = [line.strip() for line in text.splitlines() if line.strip()]

    vendor_name = extract_vendor_name(lines)
    invoice_date = extract_invoice_date(text)
    total_amount = extract_total_amount(text)

    return {
        "vendorName": vendor_name,
        "invoiceDate": invoice_date,
        "totalAmount": total_amount
    }

def process_uploaded_image(image_file):
    pil_image = Image.open(image_file).convert("RGB")
    ocr_texts = run_ocr_variants(pil_image)

    best_raw_text = max(ocr_texts, key=score_text)
    combined_text = "\n\n".join(ocr_texts)

    fields = extract_fields(combined_text)

    result = {
        "rawText": best_raw_text,
        "vendorName": fields["vendorName"],
        "invoiceDate": fields["invoiceDate"],
        "totalAmount": fields["totalAmount"]
    }

    return result

@app.route("/", methods=["GET"])
def home():
    return render_template_string(HTML_PAGE)

@app.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "ok"})

@app.route("/ocr", methods=["POST"])
def ocr():
    if "image" not in request.files:
        return jsonify({"error": "No image file uploaded"}), 400

    image_file = request.files["image"]

    try:
        result = process_uploaded_image(image_file)
        return jsonify(result)
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route("/upload", methods=["POST"])
def upload():
    if "image" not in request.files:
        return render_template_string(HTML_PAGE, error="No image file uploaded")

    image_file = request.files["image"]

    try:
        result = process_uploaded_image(image_file)
        return render_template_string(HTML_PAGE, result=result)
    except Exception as e:
        return render_template_string(HTML_PAGE, error=str(e))

if __name__ == "__main__":
    app.run(debug=True, port=5001)