import os
import re
import shutil
from pathlib import Path
from typing import Optional

import cv2
import numpy as np
import pytesseract
import uvicorn
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.responses import HTMLResponse
from PIL import Image, UnidentifiedImageError
from pydantic import BaseModel


app = FastAPI(
    title="IntelliGuard OCR Service",
    description="Invoice OCR microservice for the IntelliGuard Smart Asset Manager.",
    version="1.0.0",
)


def configure_tesseract():
    """
    Configure Tesseract in a portable way.

    Priority:
    1. TESSERACT_CMD environment variable
    2. Default Windows installation path
    3. System PATH for Docker/Linux
    """
    env_path = os.getenv("TESSERACT_CMD")

    if env_path:
        pytesseract.pytesseract.tesseract_cmd = env_path
        return

    windows_path = Path(
        r"C:\Program Files\Tesseract-OCR\tesseract.exe"
    )

    if os.name == "nt" and windows_path.exists():
        pytesseract.pytesseract.tesseract_cmd = str(windows_path)
        return

    system_path = shutil.which("tesseract")

    if system_path:
        pytesseract.pytesseract.tesseract_cmd = system_path


configure_tesseract()


class OcrResult(BaseModel):
    rawText: str
    vendorName: Optional[str] = None
    invoiceDate: Optional[str] = None
    totalAmount: Optional[str] = None


HTML_PAGE = """
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>IntelliGuard OCR Service</title>
</head>
<body>
    <h1>IntelliGuard OCR Invoice Tester</h1>

    <p>
        Upload an invoice image to test the OCR service.
        The response will be returned as JSON.
    </p>

    <form action="/ocr" method="post" enctype="multipart/form-data">
        <input type="file" name="image" accept="image/*" required>
        <button type="submit">Upload and Scan</button>
    </form>
</body>
</html>
"""


def preprocess_image(pil_image):
    image = np.array(pil_image)

    if len(image.shape) == 3:
        gray = cv2.cvtColor(
            image,
            cv2.COLOR_RGB2GRAY,
        )
    else:
        gray = image

    enlarged = cv2.resize(
        gray,
        None,
        fx=2,
        fy=2,
        interpolation=cv2.INTER_CUBIC,
    )

    denoised = cv2.GaussianBlur(
        enlarged,
        (3, 3),
        0,
    )

    thresh = cv2.threshold(
        denoised,
        0,
        255,
        cv2.THRESH_BINARY + cv2.THRESH_OTSU,
    )[1]

    return thresh


def run_ocr_variants(pil_image):
    processed = preprocess_image(pil_image)

    texts = []

    text_psm3 = pytesseract.image_to_string(
        pil_image,
        lang="eng",
        config="--oem 3 --psm 3",
    )
    texts.append(text_psm3)

    text_psm11 = pytesseract.image_to_string(
        pil_image,
        lang="eng",
        config="--oem 3 --psm 11",
    )
    texts.append(text_psm11)

    text_processed = pytesseract.image_to_string(
        processed,
        lang="eng",
        config="--oem 3 --psm 6",
    )
    texts.append(text_processed)

    return texts


def score_text(text):
    score = 0
    lower = text.lower()

    if (
        "amount due" in lower
        or "grand total" in lower
        or "total amount due" in lower
    ):
        score += 3

    if "invoice" in lower:
        score += 2

    if re.search(
        r"(january|february|march|april|may|june|july|august|"
        r"september|october|november|december)",
        lower,
    ):
        score += 2

    if (
        "seller" in lower
        or "company name" in lower
        or "& co" in lower
    ):
        score += 2

    return score + len(text) / 1000.0


def extract_vendor_name(lines):
    for i, line in enumerate(lines):
        if line.lower().startswith("seller:"):
            if i + 1 < len(lines):
                next_line = lines[i + 1].strip()

                if next_line:
                    return next_line

    for line in lines:
        cleaned = line.strip()
        lower = cleaned.lower()

        if lower.startswith("bill to "):
            candidate = cleaned[8:].strip()

            if candidate:
                return candidate

    for line in lines:
        if "company name" in line.lower():
            cleaned = line.strip()
            cleaned = re.sub(
                r"(?i)^bill to\s+",
                "",
                cleaned,
            ).strip()

            if cleaned:
                return cleaned

    for i in range(len(lines) - 1):
        line1 = lines[i].strip()
        line2 = lines[i + 1].strip()

        if (
            re.fullmatch(
                r"[A-Za-z][A-Za-z\s]{2,}",
                line1,
            )
            and "&" in line2
        ):
            return f"{line1} {line2}"

    for line in lines:
        cleaned = line.strip()

        if "& CO" in cleaned.upper():
            return cleaned

    ignore_words = [
        "bill to",
        "invoice",
        "invoice no",
        "invoice number",
        "date",
        "due date",
        "client name",
        "company address",
        "phone number",
        "email",
        "email/ website",
        "payment method",
        "description",
        "subtotal",
        "sub total",
        "tax",
        "grand total",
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

        if any(
            word in cleaned.lower()
            for word in ignore_words
        ):
            continue

        if re.search(r"\d{3,}", cleaned):
            continue

        return cleaned

    return None


def extract_invoice_date(text):
    lines = [
        line.strip()
        for line in text.splitlines()
        if line.strip()
    ]

    month_pattern = (
        r"(January|February|March|April|May|June|July|August|"
        r"September|October|November|December)"
    )

    for line in lines:
        lower = line.lower()

        if "due date" in lower:
            continue

        if "date" in lower or "invoice" in lower:
            match = re.search(
                month_pattern
                + r"\s*[.,:]?\s*(\d{1,2})\s*[.,:]?\s*(\d{4})",
                line,
                re.IGNORECASE,
            )

            if match:
                month = match.group(1).title()
                day = str(int(match.group(2)))
                year = match.group(3)

                return f"{month} {day}, {year}"

    match = re.search(
        month_pattern
        + r"\s*[.,:]?\s*(\d{1,2})\s*[.,:]?\s*(\d{4})",
        text,
        re.IGNORECASE,
    )

    if match:
        month = match.group(1).title()
        day = str(int(match.group(2)))
        year = match.group(3)

        return f"{month} {day}, {year}"

    numeric = re.search(
        r"(\d{4}[-/]\d{2}[-/]\d{2}|"
        r"\d{2}[-/]\d{2}[-/]\d{4})",
        text,
    )

    if numeric:
        return numeric.group(1)

    return None


def extract_money_after_label(text, label):
    pattern = (
        rf"{label}\s*[:\-]?\s*[#$]?\s*"
        rf"(\d+(?:[.,]\d{{2}})?)"
    )

    match = re.search(
        pattern,
        text,
        re.IGNORECASE | re.DOTALL,
    )

    if match:
        return match.group(1).replace(",", "")

    return None


def extract_total_amount(text):
    for label in [
        "GRAND TOTAL",
        "Amount Due",
        "Total Amount Due",
        "Balance Due",
    ]:
        value = extract_money_after_label(
            text,
            label,
        )

        if value:
            return value

    return extract_money_after_label(
        text,
        "Total",
    )


def extract_fields(text):
    lines = [
        line.strip()
        for line in text.splitlines()
        if line.strip()
    ]

    vendor_name = extract_vendor_name(lines)
    invoice_date = extract_invoice_date(text)
    total_amount = extract_total_amount(text)

    return {
        "vendorName": vendor_name,
        "invoiceDate": invoice_date,
        "totalAmount": total_amount,
    }


def process_uploaded_image(image_file):
    pil_image = Image.open(
        image_file
    ).convert("RGB")

    ocr_texts = run_ocr_variants(
        pil_image
    )

    best_raw_text = max(
        ocr_texts,
        key=score_text,
    )

    combined_text = "\n\n".join(
        ocr_texts
    )

    fields = extract_fields(
        combined_text
    )

    return {
        "rawText": best_raw_text,
        "vendorName": fields["vendorName"],
        "invoiceDate": fields["invoiceDate"],
        "totalAmount": fields["totalAmount"],
    }


@app.get(
    "/",
    response_class=HTMLResponse,
)
async def home():
    return HTML_PAGE


@app.get("/health")
async def health():
    return {
        "status": "ok",
    }


@app.post(
    "/ocr",
    response_model=OcrResult,
)
async def ocr(
    image: UploadFile = File(...),
):
    try:
        await image.seek(0)

        result = process_uploaded_image(
            image.file,
        )

        return result

    except UnidentifiedImageError as exc:
        raise HTTPException(
            status_code=400,
            detail="Uploaded file is not a valid image.",
        ) from exc

    except pytesseract.TesseractNotFoundError as exc:
        raise HTTPException(
            status_code=503,
            detail="Tesseract OCR engine is not available.",
        ) from exc

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail="OCR processing failed.",
        ) from exc

    finally:
        await image.close()


if __name__ == "__main__":
    uvicorn.run(
        "app:app",
        host="0.0.0.0",
        port=5001,
        reload=False,
    )