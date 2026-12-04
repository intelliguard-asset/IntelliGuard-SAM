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


def test_health_does_not_block_while_ocr_runs(monkeypatch):
    import threading
    import time

    entered = threading.Event()
    release = threading.Event()

    def slow_process(_image_file):
        entered.set()
        release.wait(timeout=5)
        return {
            "rawText": "Done",
            "vendorName": "Vendor",
            "invoiceDate": "2026-12-04",
            "totalAmount": "10.00",
        }

    monkeypatch.setattr(app_module, "process_uploaded_image", slow_process)

    ocr_result = {}

    def run_ocr():
        ocr_result["response"] = client.post(
            "/ocr",
            files={"image": ("invoice.png", b"fake-image-data", "image/png")},
        )

    thread = threading.Thread(target=run_ocr)
    thread.start()
    assert entered.wait(timeout=2)

    try:
        health_response = client.get("/health")
        assert health_response.status_code == 200
        assert health_response.json() == {"status": "ok"}
    finally:
        release.set()
        thread.join(timeout=5)

    assert ocr_result["response"].status_code == 200