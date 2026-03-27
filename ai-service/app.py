from flask import Flask, request, jsonify, render_template_string
import pytesseract
from PIL import Image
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

def extract_vendor_name(lines):
    for i, line in enumerate(lines):
        if line.lower().startswith("seller:"):
            if i + 1 < len(lines):
                next_line = lines[i + 1].strip()
                if next_line:
                    return next_line

    for line in lines:
        cleaned = line.strip()
        if not cleaned:
            continue
        if "@" in cleaned:
            continue
        if "template.net" in cleaned.lower():
            continue
        if re.search(r'\d{3} \d{3} \d{4}', cleaned):
            continue
        return cleaned

    return None

def extract_invoice_date(text):
    numeric_date = re.search(
        r'(\d{4}[-/]\d{2}[-/]\d{2}|\d{2}[-/]\d{2}[-/]\d{4})',
        text
    )
    if numeric_date:
        return numeric_date.group(1)

    month_name_date = re.search(
        r'((January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},\s+\d{4})',
        text,
        re.IGNORECASE
    )
    if month_name_date:
        return month_name_date.group(1)

    return None

def extract_total_amount(text):
    total_match = re.search(
        r'(Total Amount Due|Total|Amount Due|Balance Due)\s*[:\-]?\s*\$?\s*(\d+[.,]\d{2})',
        text,
        re.IGNORECASE
    )
    if total_match:
        return total_match.group(2)
    return None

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
        image = Image.open(image_file)
        raw_text = pytesseract.image_to_string(image, lang="eng")
        fields = extract_fields(raw_text)

        return jsonify({
            "rawText": raw_text,
            "vendorName": fields["vendorName"],
            "invoiceDate": fields["invoiceDate"],
            "totalAmount": fields["totalAmount"]
        })

    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route("/upload", methods=["POST"])
def upload():
    if "image" not in request.files:
        return render_template_string(HTML_PAGE, error="No image file uploaded")

    image_file = request.files["image"]

    try:
        image = Image.open(image_file)
        raw_text = pytesseract.image_to_string(image, lang="eng")
        fields = extract_fields(raw_text)

        result = {
            "rawText": raw_text,
            "vendorName": fields["vendorName"],
            "invoiceDate": fields["invoiceDate"],
            "totalAmount": fields["totalAmount"]
        }

        return render_template_string(HTML_PAGE, result=result)

    except Exception as e:
        return render_template_string(HTML_PAGE, error=str(e))

if __name__ == "__main__":
    app.run(debug=True, port=5001)