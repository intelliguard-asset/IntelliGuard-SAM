"""Targeted fallback tests: field recovery without changing the API contract."""
from io import BytesIO

from PIL import Image

import app as app_module


def test_missing_date_uses_upper_document_ocr(monkeypatch):
    observed = []

    def fake_ocr(image, **kwargs):
        observed.append((image.size, kwargs["config"]))
        return "Invoice No 12345\nMay 11, 2025"

    monkeypatch.setattr(app_module.pytesseract, "image_to_string", fake_ocr)
    image = Image.new("RGB", (300, 1000), "white")
    fields = {"vendorName": "Supplier", "invoiceDate": None, "totalAmount": "125.50"}

    actual = app_module.recover_missing_invoice_fields(image, fields)

    assert actual["invoiceDate"] == "May 11, 2025"
    assert actual["vendorName"] == "Supplier"
    assert actual["totalAmount"] == "125.50"
    assert observed == [((300, 400), "--oem 3 --psm 11")]
    assert fields["invoiceDate"] is None


def test_partial_vendor_can_be_recovered_by_sharpening(monkeypatch):
    monkeypatch.setattr(
        app_module.pytesseract,
        "image_to_string",
        lambda *a, **k: "LICERIA\n&CO.\nINVOICE\n",
    )
    image = Image.new("RGB", (300, 500), "white")
    fields = {"vendorName": "& CO.", "invoiceDate": "August 12, 2030", "totalAmount": None}

    actual = app_module.recover_missing_invoice_fields(image, fields)

    assert actual["vendorName"] == "LICERIA & CO."
    assert actual["invoiceDate"] == fields["invoiceDate"]


def test_complete_fields_do_not_trigger_additional_tesseract(monkeypatch):
    def should_not_run(*args, **kwargs):
        raise AssertionError("extra OCR should not run")

    monkeypatch.setattr(app_module.pytesseract, "image_to_string", should_not_run)
    fields = {"vendorName": "Vendor", "invoiceDate": "May 11, 2025", "totalAmount": "100.00"}
    actual = app_module.recover_missing_invoice_fields(
        Image.new("RGB", (100, 100), "white"), fields
    )
    assert actual == fields


def test_uncertain_vendor_not_replaced_with_document_heading(monkeypatch):
    monkeypatch.setattr(
        app_module.pytesseract,
        "image_to_string",
        lambda *a, **k: "INVOICE & CO.\n",
    )
    fields = {"vendorName": "& CO.", "invoiceDate": "May 11, 2025", "totalAmount": None}
    actual = app_module.recover_missing_invoice_fields(
        Image.new("RGB", (200, 400), "white"), fields
    )
    assert actual["vendorName"] == "& CO."


def test_due_date_only_is_not_used_as_invoice_date(monkeypatch):
    monkeypatch.setattr(
        app_module.pytesseract,
        "image_to_string",
        lambda *a, **k: "DUE DATE: September 12, 2030",
    )
    fields = {"vendorName": "Supplier", "invoiceDate": None, "totalAmount": "100.00"}
    actual = app_module.recover_missing_invoice_fields(
        Image.new("RGB", (200, 400), "white"), fields
    )
    assert actual["invoiceDate"] is None


def test_implausible_fallback_date_is_rejected(monkeypatch):
    monkeypatch.setattr(
        app_module.pytesseract,
        "image_to_string",
        lambda *a, **k: "Date: 9123-46-78",
    )
    fields = {"vendorName": "Supplier", "invoiceDate": None, "totalAmount": "100.00"}
    actual = app_module.recover_missing_invoice_fields(
        Image.new("RGB", (200, 400), "white"), fields
    )
    assert actual["invoiceDate"] is None
