
r"""Benchmark IntelliGuard OCR against degraded invoice images.

Run from ai-service:
    .\venv\Scripts\python.exe benchmark_ocr_quality.py

Results are saved to benchmark-results/ocr_quality_results.csv.
Original invoice images are never modified.
"""

import argparse
import csv
import io
import json
import re
import time
import uuid
from decimal import Decimal, InvalidOperation
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from PIL import Image, ImageEnhance, ImageFilter


SERVICE_DIR = Path(__file__).resolve().parent
SAMPLE_DIR = SERVICE_DIR / "sample-invoices"
DEFAULT_OUTPUT = (
    SERVICE_DIR / "benchmark-results" / "ocr_quality_results.csv"
)

EXPECTED = {
    "sample1.png": {
        "vendorName": "YOUR COMPANY NAME",
        "invoiceDate": "November 5, 2050",
        "totalAmount": "160.00",
    },
    "sample2.jpg": {
        "vendorName": None,
        "invoiceDate": "01-01-2018",
        "totalAmount": "84.80",
    },
    "sample3.jpg": {
        "vendorName": "Your Company Name",
        "invoiceDate": "May 11, 2025",
        "totalAmount": "814.00",
    },
    "sample4.jpg": {
        "vendorName": "LICERIA & CO.",
        "invoiceDate": "August 12, 2030",
        "totalAmount": "4860.00",
    },
}

VARIANTS = (
    "original",
    "blurred",
    "low_contrast",
    "dark",
    "rotated_7deg",
)

CSV_FIELDS = (
    "sample",
    "variant",
    "http_status",
    "duration_seconds",
    "expected_vendor",
    "actual_vendor",
    "vendor_correct",
    "expected_date",
    "actual_date",
    "date_correct",
    "expected_total",
    "actual_total",
    "total_correct",
    "fields_correct",
    "error",
)


def build_test_image(path, variant):
    """Generate a test image without modifying the original."""

    if variant == "original":
        mime = (
            "image/png"
            if path.suffix.lower() == ".png"
            else "image/jpeg"
        )
        return path.read_bytes(), path.name, mime

    with Image.open(path) as source:
        image = source.convert("RGB")

    if variant == "blurred":
        image = image.filter(
            ImageFilter.GaussianBlur(radius=1.8)
        )

    elif variant == "low_contrast":
        image = ImageEnhance.Contrast(image).enhance(0.35)

    elif variant == "dark":
        image = ImageEnhance.Brightness(image).enhance(0.50)

    elif variant == "rotated_7deg":
        image = image.rotate(
            7,
            resample=Image.Resampling.BICUBIC,
            expand=True,
            fillcolor=(255, 255, 255),
        )

    else:
        raise ValueError(f"Unknown variant: {variant}")

    buffer = io.BytesIO()
    image.save(buffer, format="PNG")

    return (
        buffer.getvalue(),
        f"{path.stem}_{variant}.png",
        "image/png",
    )


def post_image(url, image_bytes, filename, mime, timeout):
    """Send an image to the FastAPI OCR endpoint."""

    boundary = f"----IntelliGuard{uuid.uuid4().hex}"

    body = (
        f"--{boundary}\r\n"
        f'Content-Disposition: form-data; '
        f'name="image"; filename="{filename}"\r\n'
        f"Content-Type: {mime}\r\n\r\n"
    ).encode("utf-8")

    body += image_bytes
    body += f"\r\n--{boundary}--\r\n".encode("utf-8")

    request = Request(
        url,
        data=body,
        headers={
            "Content-Type": (
                f"multipart/form-data; boundary={boundary}"
            )
        },
        method="POST",
    )

    with urlopen(request, timeout=timeout) as response:
        payload = json.loads(
            response.read().decode("utf-8")
        )
        return response.status, payload


def normalize_text(value):
    if value is None:
        return None

    return re.sub(
        r"\s+",
        " ",
        str(value),
    ).strip().casefold()


def normalize_money(value):
    if value is None:
        return None

    try:
        return Decimal(
            str(value).replace(",", "").strip()
        )
    except InvalidOperation:
        return None


def compare_fields(expected, actual):
    """Compare extracted values with the known invoice values."""

    if expected["vendorName"] is None:
        vendor_ok = actual.get("vendorName") is None
    else:
        vendor_ok = (
            normalize_text(actual.get("vendorName"))
            == normalize_text(expected["vendorName"])
        )

    date_ok = (
        normalize_text(actual.get("invoiceDate"))
        == normalize_text(expected["invoiceDate"])
    )

    total_ok = (
        normalize_money(actual.get("totalAmount"))
        == normalize_money(expected["totalAmount"])
    )

    return vendor_ok, date_ok, total_ok


def main():
    parser = argparse.ArgumentParser(
        description="IntelliGuard OCR image-quality benchmark"
    )

    parser.add_argument(
        "--samples",
        nargs="+",
        choices=tuple(EXPECTED),
        default=list(EXPECTED),
    )

    parser.add_argument(
        "--variants",
        nargs="+",
        choices=VARIANTS,
        default=list(VARIANTS),
    )

    parser.add_argument(
        "--url",
        default="http://localhost:5001/ocr",
    )

    parser.add_argument(
        "--timeout",
        type=int,
        default=120,
    )

    parser.add_argument(
        "--output",
        type=Path,
        default=DEFAULT_OUTPUT,
    )

    args = parser.parse_args()

    for name in args.samples:
        if not (SAMPLE_DIR / name).is_file():
            parser.error(
                f"Missing sample image: {SAMPLE_DIR / name}"
            )

    health_url = args.url.removesuffix("/ocr") + "/health"

    try:
        with urlopen(health_url, timeout=10) as response:
            if response.status != 200:
                raise ValueError(
                    f"HTTP {response.status}"
                )
    except (
        HTTPError,
        URLError,
        ValueError,
        TimeoutError,
    ) as exc:
        parser.error(
            f"OCR service unavailable at {health_url}: {exc}. "
            "Start the Docker container first."
        )

    rows = []
    total_cases = len(args.samples) * len(args.variants)

    print(
        f"OCR benchmark: {total_cases} cases using {args.url}",
        flush=True,
    )

    for sample in args.samples:
        expected = EXPECTED[sample]
        path = SAMPLE_DIR / sample

        for variant in args.variants:
            print(
                f"[{len(rows) + 1}/{total_cases}] "
                f"{sample} / {variant} ... ",
                end="",
                flush=True,
            )

            started = time.perf_counter()

            row = {
                "sample": sample,
                "variant": variant,
                "expected_vendor": expected["vendorName"],
                "expected_date": expected["invoiceDate"],
                "expected_total": expected["totalAmount"],
                "http_status": "",
                "actual_vendor": "",
                "actual_date": "",
                "actual_total": "",
                "vendor_correct": False,
                "date_correct": False,
                "total_correct": False,
                "fields_correct": 0,
                "error": "",
            }

            try:
                content, filename, mime = build_test_image(
                    path,
                    variant,
                )

                status, result = post_image(
                    args.url,
                    content,
                    filename,
                    mime,
                    args.timeout,
                )

                row["http_status"] = status
                row["actual_vendor"] = result.get("vendorName")
                row["actual_date"] = result.get("invoiceDate")
                row["actual_total"] = result.get("totalAmount")

                vendor_ok, date_ok, total_ok = compare_fields(
                    expected,
                    result,
                )

                row["vendor_correct"] = vendor_ok
                row["date_correct"] = date_ok
                row["total_correct"] = total_ok

                row["fields_correct"] = sum(
                    (vendor_ok, date_ok, total_ok)
                )

                print(
                    f"{row['fields_correct']}/3 fields correct",
                    flush=True,
                )

            except (
                HTTPError,
                URLError,
                TimeoutError,
                ValueError,
                OSError,
                json.JSONDecodeError,
            ) as exc:
                if isinstance(exc, HTTPError):
                    row["http_status"] = exc.code

                row["error"] = str(exc)

                print(
                    f"ERROR: {exc}",
                    flush=True,
                )

            row["duration_seconds"] = round(
                time.perf_counter() - started,
                2,
            )

            rows.append(row)

    args.output.parent.mkdir(
        parents=True,
        exist_ok=True,
    )

    with args.output.open(
        "w",
        newline="",
        encoding="utf-8",
    ) as output:
        writer = csv.DictWriter(
            output,
            fieldnames=CSV_FIELDS,
        )
        writer.writeheader()
        writer.writerows(rows)

    fields_passed = sum(
        int(row["fields_correct"])
        for row in rows
    )

    possible = 3 * len(rows)

    errors = sum(
        bool(row["error"])
        for row in rows
    )

    print(
        f"\nOverall field accuracy: "
        f"{fields_passed}/{possible} "
        f"({fields_passed / possible:.1%})"
    )

    print(f"Failed HTTP requests: {errors}")

    for variant in args.variants:
        group = [
            row
            for row in rows
            if row["variant"] == variant
        ]

        correct = sum(
            int(row["fields_correct"])
            for row in group
        )

        print(
            f"  {variant}: "
            f"{correct}/{3 * len(group)} fields correct"
        )

    print(f"CSV report: {args.output}")

    return 1 if errors else 0


if __name__ == "__main__":
    raise SystemExit(main())
