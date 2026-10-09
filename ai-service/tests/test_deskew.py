
from pathlib import Path

from PIL import Image

from app import deskew_image, estimate_skew_angle


SAMPLE_DIR = (
    Path(__file__).resolve().parents[1] / "sample-invoices"
)


def test_straight_invoice_does_not_rotate():
    with Image.open(SAMPLE_DIR / "sample3.jpg") as source:
        image = source.convert("RGB")

    assert estimate_skew_angle(image) == 0.0
    assert deskew_image(image) is image


def test_rotated_invoice_is_corrected():
    with Image.open(SAMPLE_DIR / "sample3.jpg") as source:
        image = source.convert("RGB").rotate(
            7,
            resample=Image.Resampling.BICUBIC,
            expand=True,
            fillcolor=(255, 255, 255),
        )

    angle = estimate_skew_angle(image)

    assert -8.0 < angle < -6.0

    corrected = deskew_image(image)

    assert abs(estimate_skew_angle(corrected)) < 1.0
