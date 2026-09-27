from fastapi.testclient import TestClient

import app as app_module


client = TestClient(app_module.app)


def test_health():
    response = client.get("/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_ocr_requires_image():
    response = client.post("/ocr")

    assert response.status_code == 422


def test_ocr_returns_structured_result(monkeypatch):
    expected_result = {
        "rawText": "Sample invoice text",
        "vendorName": "Test Vendor",
        "invoiceDate": "September 27, 2026",
        "totalAmount": "125.50",
    }

    def fake_process_uploaded_image(_image_file):
        return expected_result

    monkeypatch.setattr(
        app_module,
        "process_uploaded_image",
        fake_process_uploaded_image,
    )

    response = client.post(
        "/ocr",
        files={
            "image": (
                "invoice.png",
                b"fake-image-data",
                "image/png",
            )
        },
    )

    assert response.status_code == 200
    assert response.json() == expected_result