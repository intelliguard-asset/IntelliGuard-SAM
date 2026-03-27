# AI Service - OCR

This service is part of the IntelliGuard Smart Asset Manager project.

## Purpose
The AI service uses Python and Tesseract OCR to extract text from invoice images and return basic structured fields.

## Current MVP Fields
- vendorName
- invoiceDate
- totalAmount

## Tech Stack
- Python
- Flask
- Tesseract OCR
- pytesseract
- Pillow

## Endpoints
- GET /health
- POST /ocr

## Notes
This is an early MVP version for OCR testing and backend integration.