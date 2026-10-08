
from app import (
    extract_fields,
    extract_invoice_date,
    extract_total_amount,
    extract_vendor_name,
)


def test_vendor_name_from_seller_section():
    lines = [
        "Invoice",
        "Seller:",
        "Northstar Technologies",
        "123 Main Street",
    ]

    assert extract_vendor_name(lines) == "Northstar Technologies"


def test_invoice_date_ignores_due_date():
    text = """
    Due Date: October 15, 2026
    Invoice Date: September 27, 2026
    """

    assert extract_invoice_date(text) == "September 27, 2026"


def test_numeric_invoice_date():
    text = "Invoice Date: 01-01-2018"

    assert extract_invoice_date(text) == "01-01-2018"


def test_total_amount_prefers_grand_total():
    text = """
    Subtotal: $100.00
    Tax: $13.00
    GRAND TOTAL: $113.00
    """

    assert extract_total_amount(text) == "113.00"


def test_extract_fields_returns_expected_structure():
    text = """
    Seller:
    Northstar Technologies

    Invoice Date: September 27, 2026

    Total Amount Due: $125.50
    """

    result = extract_fields(text)

    assert result == {
        "vendorName": "Northstar Technologies",
        "invoiceDate": "September 27, 2026",
        "totalAmount": "125.50",
    }


def test_vendor_name_ignores_cash_receipt_heading():
    lines = [
        "CASH RECEIPT",
        "Address: 1234 Lorem Ipsum, Dolor",
        "Tel: 123-456-7890",
        "Date: 01-01-2018",
        "Total 84.80",
        "THANK YOU",
    ]

    assert extract_vendor_name(lines) is None


def test_vendor_name_preserves_explicit_seller():
    lines = [
        "CASH RECEIPT",
        "Seller:",
        "Northstar Technologies",
        "Date: 01-01-2018",
        "Total: 84.80",
    ]

    assert extract_vendor_name(lines) == "Northstar Technologies"


# --------------------------------------------------
# Amount normalization regression tests
# --------------------------------------------------


def test_total_amount_normalizes_whole_dollars():
    """
    Sample 3 contains an amount due of $814.
    OCR should return a consistent decimal format.
    """
    text = "Amount Due: $814"

    assert extract_total_amount(text) == "814.00"


def test_total_amount_handles_thousands_separator():
    """
    Amounts containing commas should not be
    incorrectly truncated during extraction.
    """
    text = "GRAND TOTAL: $4,860.00"

    assert extract_total_amount(text) == "4860.00"


def test_total_amount_handles_large_whole_dollars():
    """
    Sample 4 contains a grand total of $4860.
    Whole-dollar amounts should include cents.
    """
    text = "GRAND TOTAL: $4,860"

    assert extract_total_amount(text) == "4860.00"


def test_total_amount_does_not_confuse_subtotal():
    """
    The final total should take priority over
    subtotal when both are present.
    """
    text = """
    Sub-total: $76.80
    Total: $84.80
    """

    assert extract_total_amount(text) == "84.80"
