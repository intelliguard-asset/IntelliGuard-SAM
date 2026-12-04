
import asyncio
import os
import re
import shutil
from datetime import datetime
from decimal import Decimal, InvalidOperation
from pathlib import Path
from typing import Optional

import cv2
cv2.setNumThreads(1)
import numpy as np
import pytesseract
import uvicorn
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.responses import HTMLResponse
from PIL import Image, ImageFilter, UnidentifiedImageError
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


# OCR upload safety limits
MAX_UPLOAD_BYTES = 10 * 1024 * 1024
MAX_IMAGE_PIXELS = 25_000_000
MAX_OCR_CONCURRENCY = max(1, int(os.getenv("MAX_OCR_CONCURRENCY", "2")))
ocr_semaphore = asyncio.Semaphore(MAX_OCR_CONCURRENCY)

SUPPORTED_IMAGE_FORMATS = {
    "JPEG",
    "PNG",
    "WEBP",
    "TIFF",
    "BMP",
}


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


def estimate_skew_angle(pil_image):
    """
    Estimate small document rotations using dominant text-line angles.

    Returns 0.0 when there is not enough consistent evidence to rotate.
    The supported correction range is 1 to 12 degrees in either direction.
    """
    rgb = np.asarray(pil_image.convert("RGB"))
    gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)

    # Normalize detection dimensions.
    scale = 1000.0 / gray.shape[1]

    resized = cv2.resize(
        gray,
        None,
        fx=scale,
        fy=scale,
        interpolation=(
            cv2.INTER_AREA if scale < 1 else cv2.INTER_CUBIC
        ),
    )

    blurred = cv2.GaussianBlur(resized, (3, 3), 0)

    binary = cv2.adaptiveThreshold(
        blurred,
        255,
        cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
        cv2.THRESH_BINARY_INV,
        35,
        15,
    )

    # Join nearby characters into longer text-line shapes.
    kernel = cv2.getStructuringElement(
        cv2.MORPH_RECT,
        (22, 2),
    )

    joined = cv2.morphologyEx(
        binary,
        cv2.MORPH_CLOSE,
        kernel,
    )

    edges = cv2.Canny(joined, 50, 150)

    lines = cv2.HoughLinesP(
        edges,
        rho=1,
        theta=np.pi / 1800,
        threshold=50,
        minLineLength=55,
        maxLineGap=12,
    )

    if lines is None:
        return 0.0

    angles = []
    lengths = []

    # Normalize OpenCV's output to one row per line segment.
    # Each segment contains x1, y1, x2, and y2.
    line_segments = np.asarray(lines).reshape(-1, 4)

    for x1, y1, x2, y2 in line_segments:
        angle = np.degrees(
            np.arctan2(y2 - y1, x2 - x1)
        )

        if -15 < angle < 15:
            angles.append(angle)
            lengths.append(
                np.hypot(x2 - x1, y2 - y1)
            )

    if len(angles) < 5:
        return 0.0

    angles = np.asarray(angles)
    lengths = np.asarray(lengths)

    boundaries = np.linspace(-15, 15, 121)

    votes, _ = np.histogram(
        angles,
        bins=boundaries,
        weights=lengths,
    )

    peak = int(np.argmax(votes))

    peak_angle = (
        boundaries[peak] + boundaries[peak + 1]
    ) / 2

    cluster = np.abs(angles - peak_angle) <= 1

    # Avoid uncertain corrections on low-feature documents.
    support = lengths[cluster].sum() / lengths.sum()

    if support < 0.25:
        return 0.0

    angle = float(
        np.average(
            angles[cluster],
            weights=lengths[cluster],
        )
    )

    if not 1.0 <= abs(angle) <= 12.0:
        return 0.0

    return angle


def deskew_image(pil_image):
    """Correct a small rotation when there is enough evidence."""

    angle = estimate_skew_angle(pil_image)

    if not angle:
        return pil_image

    return pil_image.rotate(
        angle,
        resample=Image.Resampling.BICUBIC,
        expand=True,
        fillcolor=(255, 255, 255),
    )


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
    """Identify a seller while avoiding document headings and customer details."""

    cleaned_lines = [
        line.strip()
        for line in lines
        if line.strip()
    ]

    excluded_patterns = [
        r"^(?:cash\s+receipt|receipt|cash\s+bill|invoice)$",
        r"^(?:thank\s+you|thank\s+you\s+for.*)$",
        r"^(?:bill\s+to|ship\s+to|buyer|customer|client)\b",
        r"^(?:date|due\s+date|invoice\s+date|invoice\s+no|invoice\s+number)\b",
        r"^(?:address|tel|telephone|phone|email|website)\b",
        r"^(?:subtotal|sub[\s-]*total|grand\s+total|total|balance|amount\s+due)\b",
        r"^(?:tax|sales\s+tax|payment|payment\s+method)\b",
        r"^(?:description|quantity|unit\s+price|price)\b",
        r"^(?:item|qty|thank you|terms?\s*(?:and|&)\s*conditions?)\b",
    ]

    def is_valid_vendor(candidate):
        candidate = candidate.strip().strip("[]").strip()

        if len(candidate) < 3:
            return False

        if not any(char.isalpha() for char in candidate):
            return False

        if "@" in candidate or "http" in candidate.lower():
            return False

        if re.search(r"\d{3,}", candidate):
            return False

        return not any(
            re.search(pattern, candidate, re.IGNORECASE)
            for pattern in excluded_patterns
        )

    # Priority 1: Explicit seller or vendor labels.
    for index, line in enumerate(cleaned_lines):
        match = re.match(
            r"^(?:seller|vendor|merchant|supplier)\s*:\s*(.*)$",
            line,
            re.IGNORECASE,
        )

        if not match:
            continue

        inline = match.group(1).strip()

        if inline and is_valid_vendor(inline):
            return inline.strip("[]")

        if index + 1 < len(cleaned_lines):
            next_line = cleaned_lines[index + 1]

            if is_valid_vendor(next_line):
                return next_line.strip("[]")

    # Priority 2: Company-name labels.
    for index, line in enumerate(cleaned_lines):
        match = re.match(
            r"^company\s+name\s*:\s*(.*)$",
            line,
            re.IGNORECASE,
        )

        if not match:
            continue

        inline = match.group(1).strip()

        if inline and is_valid_vendor(inline):
            return inline.strip("[]")

        if index + 1 < len(cleaned_lines):
            next_line = cleaned_lines[index + 1]

            if is_valid_vendor(next_line):
                return next_line.strip("[]")

    # Priority 3: Company names split across lines.
    for index, line in enumerate(cleaned_lines[:20]):
        if index == 0 or not re.fullmatch(
            r"&\s*co\.?",
            line,
            re.IGNORECASE,
        ):
            continue

        previous_line = cleaned_lines[index - 1]

        if (
            is_valid_vendor(previous_line)
            and len(previous_line.split()) <= 5
            and re.fullmatch(
                r"[A-Za-z][A-Za-z\s.'-]*",
                previous_line,
            )
        ):
            return f"{previous_line} {line}"

    # Priority 4: Recognizable business names.
    business_suffix = re.compile(
        r"(?:\b(?:inc|ltd|llc|corp|corporation|technologies|"
        r"solutions|enterprises)\b|&\s*co\b\.?)",
        re.IGNORECASE,
    )

    for line in cleaned_lines[:20]:
        if is_valid_vendor(line) and business_suffix.search(line):
            return line.strip("[]")

    # Priority 5: Existing template invoice placeholders.
    for line in cleaned_lines[:20]:
        if re.fullmatch(
            r"\[?your company name\]?",
            line,
            re.IGNORECASE,
        ):
            return line.strip("[]")

        if re.search(
            r"\byour company name\b",
            line,
            re.IGNORECASE,
        ):
            return "Your Company Name"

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


def normalize_amount(value):
    """Return monetary values as strings with two decimal places."""

    cleaned = re.sub(
        r"\s+",
        "",
        value,
    ).replace(",", "")

    try:
        return f"{Decimal(cleaned):.2f}"
    except InvalidOperation:
        return None


def extract_money_after_label(text, label):
    """Extract money from the current line or the immediate next line."""

    label_regex = re.compile(
        rf"(?<![\w-]){re.escape(label)}(?![\w-])",
        re.IGNORECASE,
    )

    amount = (
        r"(?:\d{1,3}(?:,\d{3})+|\d+)"
        r"(?:\s*\.\s*\d{2})?"
    )

    same_line = re.compile(
        rf"^\s*[:\-]?\s*(?:CAD\s*)?[#$]?\s*({amount})(?![\d,.])",
        re.IGNORECASE,
    )

    next_line = re.compile(
        rf"^\s*(?:CAD\s*)?[#$]?\s*({amount})\s*$",
        re.IGNORECASE,
    )

    lines = text.splitlines()

    for index, line in enumerate(lines):
        match = label_regex.search(line)

        if not match:
            continue

        remaining = line[match.end():]
        value_match = same_line.match(remaining)

        if value_match:
            return normalize_amount(value_match.group(1))

        if remaining.strip(" \t:-"):
            continue

        for candidate in lines[index + 1:]:
            if not candidate.strip():
                continue

            value_match = next_line.fullmatch(candidate.strip())

            if value_match:
                return normalize_amount(value_match.group(1))

            break

    return None


def extract_total_amount(text):
    for label in (
        "GRAND TOTAL",
        "Total Amount Due",
        "Amount Due",
        "Balance Due",
        "Balance",
        "Total",
    ):
        value = extract_money_after_label(text, label)

        if value is not None:
            return value

    return None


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


def is_plausible_invoice_date(value):
    """Reject impossible dates in auxiliary OCR without changing legacy parsing."""
    for fmt in ("%B %d, %Y", "%Y-%m-%d", "%Y/%m/%d", "%m-%d-%Y", "%d-%m-%Y", "%m/%d/%Y", "%d/%m/%Y"):
        try:
            year = datetime.strptime(value, fmt).year
            return 1990 <= year <= 2100
        except ValueError:
            continue
    return False


def recover_missing_invoice_fields(pil_image, fields):
    """Apply bounded fallback OCR only when critical fields are uncertain.

    Full-document recognition remains the primary source of truth. These
    additional passes target small text that is easily lost after blur,
    without rewriting values that the normal pipeline already extracted.
    """
    recovered = fields.copy()

    # Layout-preserving PSM 11 can recognize small dates more reliably when
    # given less surrounding content. Do not inspect the footer, where due
    # dates and payment dates may appear instead of the invoice date.
    if recovered["invoiceDate"] is None:
        upper = pil_image.crop(
            (0, 0, pil_image.width, max(1, int(pil_image.height * 0.4)))
        )
        upper_text = pytesseract.image_to_string(
            upper,
            lang="eng",
            config="--oem 3 --psm 11",
        )
        # Keep due dates and payment dates out of the fallback candidates.
        date_text = "\n".join(
            line for line in upper_text.splitlines()
            if not re.search(
                r"\b(?:due\s+date|pay\s+by|payment\s+date|shipping\s+date)\b",
                line,
                re.IGNORECASE,
            )
        )
        candidate_date = extract_invoice_date(date_text)
        if candidate_date is not None and is_plausible_invoice_date(candidate_date):
            recovered["invoiceDate"] = candidate_date

    # A blurred logo sometimes loses its business name but retains its
    # suffix (e.g., "& CO."). Only replace that incomplete suffix when
    # a second pass actually supplies a credible preceding name.
    vendor = recovered["vendorName"]
    if vendor and re.fullmatch(r"\s*&\s*co\.?\s*", vendor, re.IGNORECASE):
        sharpened = pil_image.filter(
            ImageFilter.UnsharpMask(radius=2, percent=350, threshold=0)
        )
        sharp_text = pytesseract.image_to_string(
            sharpened,
            lang="eng",
            config="--oem 3 --psm 3",
        )
        candidate_vendor = extract_vendor_name(sharp_text.splitlines())
        if candidate_vendor:
            normalized = re.sub(r"\s*&\s*", " & ", candidate_vendor).strip()
            if (
                re.search(r"\b[A-Za-z]{3,}\s*&\s*CO\.?$", normalized, re.IGNORECASE)
                and not re.search(r"\b(?:invoice|receipt)\b", normalized, re.IGNORECASE)
            ):
                recovered["vendorName"] = normalized

    return recovered


def recognize_strong_total(text):
    """Read a specifically labelled payment total, not a nearby subtotal."""
    for label in ("Grand Total", "Total Amount Due", "Amount Due", "Balance Due"):
        value = extract_money_after_label(text, label)
        if value is not None:
            return value
    return None


def recover_disputed_total(pil_image, ocr_texts, current_total):
    """Conservatively recheck disputed totals in the lower-right document region.

    OCR of a complete blurred page can confuse currency symbols and digits.
    Replacing a recognised amount is risky, so we only consider a change if
    the primary OCR passes actually disagree, and both targeted readings of
    the labelled total agree. No values are calculated or guessed.
    """
    readings = [extract_total_amount(text) for text in ocr_texts]
    known_readings = {value for value in readings if value is not None}

    if current_total is not None and len(known_readings) <= 1:
        return current_total

    # A bounded region avoids surrounding line-item prices and customer data.
    w, h = pil_image.size
    region = pil_image.crop((int(w * 0.55), int(h * 0.53), w, int(h * 0.81)))
    if region.width < 2 or region.height < 2:
        return current_total

    sharpened = region.filter(
        ImageFilter.UnsharpMask(radius=2, percent=350, threshold=0)
    )
    enlarged = region.resize(
        (region.width * 3, region.height * 3),
        Image.Resampling.LANCZOS,
    ).filter(ImageFilter.UnsharpMask(radius=3, percent=300, threshold=0))

    first = recognize_strong_total(pytesseract.image_to_string(
        sharpened, lang="eng", config="--oem 3 --psm 6"
    ))
    second = recognize_strong_total(pytesseract.image_to_string(
        enlarged, lang="eng", config="--oem 3 --psm 6"
    ))

    if first is not None and first == second:
        return first
    return current_total


def process_uploaded_image(image_file):
    try:
        with Image.open(image_file) as source_image:

            if source_image.format not in SUPPORTED_IMAGE_FORMATS:
                raise HTTPException(
                    status_code=415,
                    detail="Unsupported image format.",
                )

            pixel_count = (
                source_image.width * source_image.height
            )

            if pixel_count > MAX_IMAGE_PIXELS:
                raise HTTPException(
                    status_code=413,
                    detail="Image dimensions exceed the allowed limit.",
                )

            pil_image = source_image.convert("RGB")

    except Image.DecompressionBombError as exc:
        raise HTTPException(
            status_code=413,
            detail="Image dimensions exceed the allowed limit.",
        ) from exc

    except (UnidentifiedImageError, OSError, ValueError) as exc:
        raise HTTPException(
            status_code=400,
            detail="Uploaded file is not a valid image.",
        ) from exc

    # Correct small rotations before Tesseract OCR.
    corrected_image = deskew_image(pil_image)

    ocr_texts = run_ocr_variants(
        corrected_image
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

    fields = recover_missing_invoice_fields(corrected_image, fields)
    fields["totalAmount"] = recover_disputed_total(
        corrected_image, ocr_texts, fields["totalAmount"]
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

        image.file.seek(0, os.SEEK_END)
        upload_size = image.file.tell()

        await image.seek(0)

        if upload_size == 0:
            raise HTTPException(
                status_code=400,
                detail="Uploaded image is empty.",
            )

        if upload_size > MAX_UPLOAD_BYTES:
            raise HTTPException(
                status_code=413,
                detail="Image exceeds the 10 MB upload limit.",
            )

        try:
            await asyncio.wait_for(ocr_semaphore.acquire(), timeout=15.0)
        except asyncio.TimeoutError as exc:
            raise HTTPException(
                status_code=503,
                detail="OCR service is busy. Please retry shortly.",
            ) from exc

        try:
            result = await asyncio.to_thread(
                process_uploaded_image,
                image.file,
            )
        finally:
            ocr_semaphore.release()

        return result

    except HTTPException:
        raise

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
