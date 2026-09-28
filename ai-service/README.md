# AI Service - OCR

This service is the OCR microservice for the IntelliGuard Smart Asset Manager project.

## Purpose

The AI service uses Python, Tesseract OCR, and OpenCV to process invoice images and extract structured invoice information.

The service runs as an independent FastAPI REST microservice and can also be deployed inside Docker with Tesseract included.

## Current MVP Fields

The OCR service currently extracts:

- `vendorName`
- `invoiceDate`
- `totalAmount`

Example response:

```json
{
  "rawText": "Extracted invoice text...",
  "vendorName": "Example Company",
  "invoiceDate": "September 27, 2026",
  "totalAmount": "125.50"
}
```

## Tech Stack

- Python 3.12
- FastAPI
- Uvicorn
- Tesseract OCR
- pytesseract
- OpenCV
- Pillow
- Docker
- pytest

## Image Processing

Invoice images are processed using OpenCV before OCR.

Current preprocessing includes:

- Grayscale conversion
- Image resizing
- Gaussian blur
- Binary thresholding

The service also runs multiple Tesseract page segmentation modes and selects OCR output based on text quality indicators.

## API Endpoints

### GET `/health`

Health check endpoint.

Example response:

```json
{
  "status": "ok"
}
```

### POST `/ocr`

Accepts an invoice image as multipart form data using the field name:

```text
image
```

The service processes the image and returns:

- Raw OCR text
- Vendor name
- Invoice date
- Total amount

Interactive FastAPI documentation is available at:

```text
/docs
```

when the service is running.

## Run Locally

Install the Python dependencies:

```powershell
python -m pip install -r requirements.txt
```

Start the service:

```powershell
python app.py
```

The API runs on:

```text
http://127.0.0.1:5001
```

## Docker

Build the OCR image from the repository root:

```powershell
docker build -t intelliguard-ocr:dev .\ai-service
```

Run the container:

```powershell
docker run --rm -d `
  --name intelliguard-ocr `
  -p 5001:5001 `
  intelliguard-ocr:dev
```

Tesseract is installed inside the Docker image, so developers do not need to manually configure a local Tesseract installation when using the container.

## Automated Tests

Development and testing dependencies are stored in:

```text
requirements-dev.txt
```

Install them with:

```powershell
python -m pip install -r requirements-dev.txt
```

Run the automated tests:

```powershell
python -m pytest -q
```

The current test suite covers:

- Health endpoint behavior
- OCR upload validation
- OCR API response structure
- Vendor name extraction
- Invoice date extraction
- Numeric date extraction
- Total amount extraction
- Structured field extraction

## Current Status

The FastAPI OCR service is operational and has been verified both locally and inside Docker.

The current sample invoice set successfully extracts the required MVP fields.

Remaining production work includes:

- Testing a wider range of invoice layouts and image qualities
- Evaluating blurry, skewed, dark, or low-quality invoice images
- Improving preprocessing where testing identifies OCR failures
- Integrating the OCR service with the ASP.NET Core invoice workflow
- Performing full end-to-end testing from mobile capture through database persistence
- Documenting final OCR accuracy, known limitations, and verification results