"""Conservative OCR total-recovery regression tests."""
from PIL import Image

import app as app_module


def image():
    return Image.new("RGB", (400, 1000), "white")


def test_agreed_full_page_total_never_triggers_extra_ocr(monkeypatch):
    def fail(*args, **kwargs):
        raise AssertionError("unneeded OCR pass")

    monkeypatch.setattr(app_module.pytesseract, "image_to_string", fail)
    full = ["Amount Due $125", "Amount Due $125", "Invoice"]
    assert app_module.recover_disputed_total(image(), full, "125.00") == "125.00"


def test_disputed_total_requires_two_matching_labelled_readings(monkeypatch):
    readings = iter(["Amount Due $814", "Amount Due $814"])
    monkeypatch.setattr(app_module.pytesseract, "image_to_string", lambda *a, **k: next(readings))
    full = ["Amount Due 0616", "Amount Due 0016", "Invoice"]
    assert app_module.recover_disputed_total(image(), full, "616.00") == "814.00"


def test_single_alternate_total_is_not_enough(monkeypatch):
    readings = iter(["Amount Due $814", "Amount Due $616"])
    monkeypatch.setattr(app_module.pytesseract, "image_to_string", lambda *a, **k: next(readings))
    full = ["Amount Due 0616", "Amount Due 0016"]
    assert app_module.recover_disputed_total(image(), full, "616.00") == "616.00"


def test_missing_total_is_not_guessed_from_unlabelled_digits(monkeypatch):
    monkeypatch.setattr(
        app_module.pytesseract, "image_to_string", lambda *a, **k: "$4,860\n$3,400"
    )
    assert app_module.recover_disputed_total(image(), ["Invoice"], None) is None


def test_strong_total_does_not_match_subtotal():
    assert app_module.recognize_strong_total("Sub Total $740.00") is None
    assert app_module.recognize_strong_total("GRAND TOTAL $4,860") == "4860.00"


def test_single_uncontested_full_page_total_preserved(monkeypatch):
    def fail(*args, **kwargs):
        raise AssertionError("unneeded OCR pass")

    monkeypatch.setattr(app_module.pytesseract, "image_to_string", fail)
    assert app_module.recover_disputed_total(
        image(), ["Amount Due $125", "Invoice"], "125.00"
    ) == "125.00"
