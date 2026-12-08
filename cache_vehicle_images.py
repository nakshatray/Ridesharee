"""
cache_vehicle_images.py
-----------------------
Run this once to pre-populate image_url for all vehicles in the DB
that currently have NULL image_url.

Usage:
    python cache_vehicle_images.py
"""

import os
import sys
import time
import requests
from dotenv import load_dotenv

# Load .env
load_dotenv(os.path.join(os.path.dirname(__file__), ".env"))

PIXABAY_API_KEY = os.getenv("PIXABAY_API_KEY", "")
DEFAULT_VEHICLE_IMAGE = "https://images.pixabay.com/photo/2012/05/29/00/43/car-49278_1280.jpg"

# ── DB Setup ─────────────────────────────────────────────────────────────────
sys.path.insert(0, os.path.dirname(__file__))
from app.database import SessionLocal
from app.models import Vehicle


def fetch_pixabay_image(keyword: str) -> str | None:
    if not PIXABAY_API_KEY:
        return None
    try:
        resp = requests.get(
            "https://pixabay.com/api/",
            params={
                "key": PIXABAY_API_KEY,
                "q": keyword,
                "image_type": "photo",
                "category": "transportation",
                "per_page": 5,
                "safesearch": "true",
                "order": "popular",
            },
            timeout=10,
        )
        if resp.status_code == 200:
            hits = resp.json().get("hits", [])
            if hits:
                # Use previewURL (cdn.pixabay.com) — embeddable directly in <img> tags
                # Replace _150.jpg with _640.jpg for higher resolution
                preview = hits[0].get("previewURL", "")
                if preview:
                    return preview.replace("_150.jpg", "_640.jpg")
                return hits[0].get("webformatURL") or hits[0].get("largeImageURL")
    except Exception as e:
        print(f"  [WARN] Pixabay error for '{keyword}': {e}")
    return None


def main():
    db = SessionLocal()
    try:
        vehicles = db.query(Vehicle).filter(Vehicle.image_url == None).all()
        print(f"Found {len(vehicles)} vehicles with NULL image_url.\n")

        for i, v in enumerate(vehicles, 1):
            keyword = v.image_keyword or f"{v.brand} {v.model}"
            print(f"[{i}/{len(vehicles)}] {v.brand} {v.model} -- searching: '{keyword}'")

            img = fetch_pixabay_image(keyword)
            if not img:
                img = fetch_pixabay_image(f"{v.brand} {v.vehicle_type}")
            if not img:
                img = DEFAULT_VEHICLE_IMAGE
                print(f"  -> Using default image")
            else:
                print(f"  -> {img[:80]}...")

            v.image_url = img
            db.commit()

            # Rate limit: Pixabay free tier ~100 req/min
            time.sleep(0.7)

        print(f"\nDone! Cached images for {len(vehicles)} vehicles.")
    finally:
        db.close()


if __name__ == "__main__":
    main()
