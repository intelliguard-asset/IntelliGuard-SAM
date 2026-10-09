
# IntelliGuard OCR Reliability Report

## Overview

This report documents reliability improvements made to IntelliGuard's
Python FastAPI and Tesseract OCR microservice.

The OCR service extracts the following structured fields from invoice
images:

- `rawText`
- `vendorName`
- `invoiceDate`
- `totalAmount`

The objective was to improve extraction accuracy while maintaining
compatibility with the existing IntelliGuard backend API.

## 1. Implemented Improvements

### Vendor Extraction

Improved vendor detection to distinguish business names from generic
document headings.

Previously, the OCR service incorrectly extracted "CASH RECEIPT" as
the vendor for an invoice without an identifiable merchant.

The updated extraction logic returns `null` when a vendor cannot
be identified reliably from the supported patterns.

### Monetary Amount Parsing

Improved monetary value extraction and normalization.

Examples:

| Input | Normalized Output |
|---|---|
| $814 | 814.00 |
| $4,860 | 4860.00 |
| $4,860.00 | 4860.00 |

The parser also distinguishes final totals from subtotals.

The existing `totalAmount` string response type was preserved.

### Automatic Document Deskewing

Added automatic detection and correction of small document rotations.

The implementation uses OpenCV to identify dominant text-line angles
and applies a correction when there is sufficient evidence of skew.

This improves OCR performance on invoices photographed at an angle
while avoiding unnecessary rotation of straight documents.

## 2. Testing Methodology

Four sample invoices were used for controlled testing.

Each sample was tested under five conditions:

1. Original image
2. Gaussian blur
3. Reduced contrast
4. Reduced brightness
5. Seven-degree rotation

This produced 20 image test cases.

Each result was evaluated against three expected structured fields:

- Vendor name
- Invoice date
- Total amount

A total of 60 field comparisons were performed.

The benchmark sends actual HTTP requests to the OCR service running
inside Docker.

Results are saved as CSV files in `benchmark-results/`.

## 3. Results

### Before Automatic Deskewing

| Condition | Correct Fields | Accuracy |
|---|---:|---:|
| Original | 12/12 | 100.0% |
| Blurred | 7/12 | 58.3% |
| Low Contrast | 12/12 | 100.0% |
| Dark | 12/12 | 100.0% |
| Rotated 7 Degrees | 5/12 | 41.7% |
| **Overall** | **48/60** | **80.0%** |

### After Automatic Deskewing

| Condition | Correct Fields | Accuracy |
|---|---:|---:|
| Original | 12/12 | 100.0% |
| Blurred | 7/12 | 58.3% |
| Low Contrast | 12/12 | 100.0% |
| Dark | 12/12 | 100.0% |
| Rotated 7 Degrees | 12/12 | 100.0% |
| **Overall** | **55/60** | **91.7%** |

### Observed Improvement

Overall field accuracy increased by 11.7 percentage points.

Accuracy on the rotated-image subset increased from 41.7% to 100%.

The improvement did not reduce measured accuracy on the original,
darkened, or low-contrast samples.

All 20 HTTP benchmark requests completed successfully.

These results describe a small, controlled synthetic benchmark.
They should not be interpreted as general production OCR accuracy.

## 4. Automated Testing

The Python test suite contains 16 automated tests covering:

- API health and upload validation
- Structured OCR responses
- Vendor extraction
- Invoice date extraction
- Monetary amount parsing
- Subtotal handling
- Automatic deskewing

The latest completed test run passed all 16 tests.

One non-blocking Starlette/httpx deprecation warning remains.

## 5. Blur Recovery Investigation

Blurred invoices remain the main unresolved reliability issue.

Two invoices were examined more closely.

### Sample 3

Expected fields:

- Vendor: Your Company Name
- Date: May 11, 2025
- Total: 814.00

Baseline blurred-image extraction returned:

- Vendor: Your Company Name
- Date: null
- Total: 616.00

Light sharpening recovered the correct date, but the total
remained incorrect at 614.00.

Other sharpening techniques also produced incorrect totals.

### Sample 4

Expected fields:

- Vendor: LICERIA & CO.
- Date: August 12, 2030
- Total: 4860.00

Baseline blurred-image extraction returned:

- Vendor: & CO.
- Date: null
- Total: null

Light sharpening recovered the vendor name but did not recover
the date or monetary total.

### Investigation Conclusion

Sharpening improves recognition of some text but does not reliably
recover missing financial values in these samples.

No sharpening technique was incorporated into the production OCR
pipeline based solely on these results.

The current service combines OCR text from multiple Tesseract passes
during field extraction. This remains an area for further investigation.

## 6. Known Limitations

The current OCR implementation can still return incorrect values
when the source image is blurred or text recognition is unreliable.

The service does not yet provide per-field confidence scores.

The tested deskewing approach focuses on small rotations and has
not been validated against all receipt layouts, camera perspectives,
or real-world document damage.

The benchmark uses four sample invoices with synthetic image
degradation. Additional real-world invoice testing is required.

## 7. Recommended Next Steps

1. Investigate field-level OCR confidence and disagreement between
   Tesseract recognition passes.
2. Reduce the likelihood of returning incorrect monetary totals.
3. Evaluate alternative preprocessing methods for blurred receipts.
4. Expand the test dataset to include real photographs and thermal
   receipts.
5. Verify end-to-end integration with the ASP.NET backend and
   PostgreSQL persistence workflow.

## 8. Reproducing the Tests

From the `ai-service` directory:

Run automated tests:

```powershell
.\venv\Scripts\python.exe -m pytest -v
```

Run the image-quality benchmark:

```powershell
.\venv\Scripts\python.exe benchmark_ocr_quality.py
```

The benchmark requires the OCR service to be running at:

`http://localhost:5001`

The Docker image can be built from the repository root:

```powershell
docker build -t intelliguard-ocr:dev ./ai-service
```

The benchmark reports are stored in:

- `benchmark-results/ocr_quality_baseline.csv`
- `benchmark-results/ocr_quality_results.csv`

## Summary

The IntelliGuard OCR microservice now includes improved vendor
extraction, normalized monetary output, and automatic deskewing.

In the controlled 20-image benchmark, measured field accuracy
increased from 80.0% to 91.7%.

The remaining priority is improving reliability when invoice text
is degraded, particularly preventing incorrect financial values
from being accepted without sufficient confidence.
