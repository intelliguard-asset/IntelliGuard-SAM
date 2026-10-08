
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


# Regression: sample2.jpg contains no identifiable vendor.
# "CASH RECEIPT" is a document heading, not a business name.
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


# An explicit seller should still be recognized correctly.
def test_vendor_name_preserves_explicit_seller():
    lines = [
        "CASH RECEIPT",
        "Seller:",
        "Northstar Technologies",
        "Date: 01-01-2018",
        "Total: 84.80",
    ]

    assert extract_vendor_name(lines) == "Northstar Technologies"
