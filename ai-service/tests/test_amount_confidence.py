
"""Regression tests for OCR invoice-total reliability."""

from io import BytesIO

from PIL import Image

import app as ocr_app


def process_with_ocr_passes(monkeypatch, texts):
    """Simulate Tesseract passes without running image recognition."""

    monkeypatch.setattr(
        ocr_app,
        "deskew_image",
        lambda image: image,
    )

    monkeypatch.setattr(
        ocr_app,
        "run_ocr_variants",
        lambda image: texts,
    )

    image_file = BytesIO()

    Image.new(
        "RGB",
        (20, 20),
        "white",
    ).save(image_file, format="PNG")

    image_file.seek(0)

    return ocr_app.process_uploaded_image(image_file)


def test_accepts_amount_when_all_passes_agree(monkeypatch):
    texts = [
        "Amount Due: $814",
        "Amount Due: $814.00",
        "Grand Total: $814.00",
    ]

    result = process_with_ocr_passes(monkeypatch, texts)

    assert result["totalAmount"] == "814.00"


def test_accepts_two_agreeing_passes(monkeypatch):
    """One unreadable pass should not invalidate two agreeing passes."""

    texts = [
        "Unreadable receipt",
        "Total: $84.80",
        "Total: 84.80",
    ]

    result = process_with_ocr_passes(monkeypatch, texts)

    assert result["totalAmount"] == "84.80"


def test_rejects_amount_found_in_only_one_pass(monkeypatch):
    """Avoid trusting a single potentially incorrect OCR amount."""

    texts = [
        "Invoice text is unclear",
        "Amount Due",
        "Amount Due: $16",
    ]

    result = process_with_ocr_passes(monkeypatch, texts)

    assert result["totalAmount"] is None


def test_rejects_conflicting_amounts(monkeypatch):
    """Conflicting recognized amounts require further review."""

    texts = [
        "Amount Due: $814",
        "Amount Due: $814",
        "Amount Due: $614",
    ]

    result = process_with_ocr_passes(monkeypatch, texts)

    assert result["totalAmount"] is None


def test_rejects_unrecognized_amounts(monkeypatch):
    texts = [
        "Invoice total unreadable",
        "No recognizable prices",
        "Damaged receipt text",
    ]

    result = process_with_ocr_passes(monkeypatch, texts)

    assert result["totalAmount"] is None


def test_does_not_join_unrelated_ocr_passes(monkeypatch):
    """
    A label in one OCR pass must not borrow a number from another.
    """

    texts = [
        "Amount Due",
        "814.00",
        "Unreadable receipt",
    ]

    result = process_with_ocr_passes(monkeypatch, texts)

    assert result["totalAmount"] is None


def test_existing_api_response_structure_is_preserved(monkeypatch):
    texts = [
        "Seller:\nNorthstar Technologies\nTotal: $125.50",
        "Total: $125.50",
        "Total: $125.50",
    ]

    result = process_with_ocr_passes(monkeypatch, texts)

    assert set(result) == {
        "rawText",
        "vendorName",
        "invoiceDate",
        "totalAmount",
    }

    assert result["totalAmount"] == "125.50"
