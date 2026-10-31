from io import BytesIO

from fastapi.testclient import TestClient
from PIL import Image

import app as app_module


client = TestClient(app_module.app)


def make_image(format_name="PNG", size=(2, 2)):
    buffer = BytesIO()
    image = Image.new("RGB", size, "white")
    image.save(buffer, format=format_name)
    return buffer.getvalue()


def upload_image(data, filename="invoice.png", content_type="image/png"):
    return client.post(
        "/ocr",
        files={"image": (filename, data, content_type)},
    )


def test_empty_image_rejected():
    response = upload_image(b"")

    assert response.status_code == 400
    assert response.json()["detail"] == "Uploaded image is empty."


def test_oversized_upload_rejected(monkeypatch):
    monkeypatch.setattr(app_module, "MAX_UPLOAD_BYTES", 4)

    response = upload_image(b"12345")

    assert response.status_code == 413


def test_corrupted_image_rejected():
    response = upload_image(b"this is not a real image")

    assert response.status_code == 400
    assert "valid image" in response.json()["detail"]


def test_unsupported_image_format_rejected():
    gif_data = make_image("GIF")

    response = upload_image(
        gif_data,
        filename="invoice.gif",
        content_type="image/gif",
    )

    assert response.status_code == 415


def test_excessive_image_dimensions_rejected(monkeypatch):
    monkeypatch.setattr(app_module, "MAX_IMAGE_PIXELS", 1)

    response = upload_image(make_image(size=(2, 2)))

    assert response.status_code == 413


def test_valid_image_preserves_response_contract(monkeypatch):
    expected = {
        "rawText": "Sample invoice text",
        "vendorName": "Test Vendor",
        "invoiceDate": "September 27, 2026",
        "totalAmount": "125.50",
    }

    monkeypatch.setattr(
        app_module,
        "deskew_image",
        lambda image: image,
    )

    monkeypatch.setattr(
        app_module,
        "run_ocr_variants",
        lambda image: ["Sample invoice text"],
    )

    monkeypatch.setattr(
        app_module,
        "extract_fields",
        lambda text: {
            "vendorName": expected["vendorName"],
            "invoiceDate": expected["invoiceDate"],
            "totalAmount": expected["totalAmount"],
        },
    )

    response = upload_image(make_image())

    assert response.status_code == 200
    assert response.json() == expected
