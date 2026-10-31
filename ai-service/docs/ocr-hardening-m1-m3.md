# IntelliGuard OCR — Reliability and Accuracy Improvements

## Scope

This work improves the Python OCR service without changing the ASP.NET Core backend, mobile application, Windows Agent, or existing successful OCR JSON response contract.

## Milestone 1 — Upload Reliability

- Added upload-size validation.
- Rejects empty uploads.
- Validates actual image formats.
- Rejects unsupported and corrupted images.
- Limits decoded image dimensions.
- Preserves meaningful HTTP error responses.
- Added six regression tests.

Result: 22 automated tests passing.

## Milestone 2 — Blurred Image Recognition

- Improved recovery of information from blurred invoices.
- Added selective image-processing and recognition fallbacks.
- Preserved the existing OCR response fields.
- Added six regression tests.

Benchmark: 57/60 fields correct (95.0%).
Automated tests: 28 passing.

## Milestone 3 — Financial Total Recovery

- Added targeted recognition for disputed invoice totals.
- Uses agreement between recognition passes before replacing a candidate.
- Avoids guessing values when evidence is insufficient.
- Added six regression tests.

Benchmark: 58/60 fields correct (96.7%).
Automated tests: 34 passing.
Failed benchmark HTTP requests: 0.

## Benchmark Method

Four sample invoices were evaluated under five conditions:

- Original
- Blurred
- Low contrast
- Dark
- Rotated 7 degrees

Each case evaluates vendor name, invoice date, and total amount.

Total: 20 image cases and 60 field comparisons.

## Results

| Version | Correct Fields | Accuracy |
|---|---:|---:|
| Previous baseline | 55/60 | 91.7% |
| Milestone 2 | 57/60 | 95.0% |
| Milestone 3 | 58/60 | 96.7% |

See benchmark-results/ocr_quality_m3.csv for the M3 results.

## Known Limitations

The heavily blurred sample4.jpg still has an unreadable invoice date and total.

Benchmark results are based on four sample invoices with synthetic image degradation. They do not establish production-wide OCR accuracy.

The OCR response contract remains:

- rawText
- vendorName
- invoiceDate
- totalAmount

A larger and more diverse invoice dataset is recommended before production deployment.