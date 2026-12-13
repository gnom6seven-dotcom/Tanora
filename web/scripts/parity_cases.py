"""Runs the Python engine's /api/triage/batch route on many inputs and writes inputs + results as JSON,
so web/scripts/parity.mjs can check that web/src/localEngine.ts gives the same answers.

Run from the repo root:  engine/.venv/env/Scripts/python.exe web/scripts/parity_cases.py OUT.json
"""
import json
import random
import sys
from datetime import date, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))  # so `engine` imports from the repo root

from fastapi.testclient import TestClient

import engine.app as engine_app
from engine.crops import CROPS

CACHE = json.load(open(ROOT / "engine/data/presets_cache.json", encoding="utf8"))


def synthetic(start, rh_shift=0.0, rain=(), rain_mm=0.0, seed=None):
    """Jakarta-like days (26-33 C, RH 62-90 %), optionally shifted, rained on, or randomised."""
    rnd = random.Random(seed)
    d0 = date.fromisoformat(start)
    h = {k: [] for k in ("time", "temperature_2m", "relative_humidity_2m", "shortwave_radiation", "precipitation", "wind_speed_10m")}
    for i in range(72):
        hr, day = i % 24, 6 <= i % 24 <= 17
        jitter = (lambda a: rnd.uniform(-a, a)) if seed is not None else (lambda a: 0.0)
        h["time"].append(f"{d0 + timedelta(days=i // 24)}T{hr:02d}:00")
        h["temperature_2m"].append(round((33.0 if 11 <= hr <= 14 else 30.0 if day else 26.0) + jitter(3), 1))
        h["relative_humidity_2m"].append(float(round(min(100, max(5, (62 if 11 <= hr <= 14 else 72 if day else 90) + rh_shift + jitter(12))))))
        h["shortwave_radiation"].append(round(max(0.0, (650.0 if 10 <= hr <= 14 else 250.0 if day else 0.0) + jitter(150) * day), 1))
        h["precipitation"].append(rain_mm if i in rain else (round(rnd.choice([0, 0, 0, 0, 0.1, 0.3, 1.2]), 1) if seed is not None else 0.0))
        h["wind_speed_10m"].append(round(9.0 + jitter(6), 1))
    return {"hourly": h}


def weathers(start):
    yield "humid", synthetic(start)
    yield "dry", synthetic(start, rh_shift=-25)
    yield "mild", synthetic(start, rh_shift=-12)
    yield "storm", synthetic(start, rh_shift=-12, rain=(40, 41, 60, 61), rain_mm=4.5)
    yield "wet_day1", synthetic(start, rh_shift=-12, rain=(8, 9), rain_mm=3.0)
    for s in range(4):
        yield f"random{s}", synthetic(start, rh_shift=random.Random(s).uniform(-30, 5), seed=s)


def body(crop, start, lo, hi, weight, depth, prices):
    return dict(crop_id=crop, lat=-7.03, lon=110.92, location_name="Grobogan, Indonesia", start_date=start,
                wet_weight_kg=weight, start_moisture_min=lo, start_moisture_max=hi, spread_thickness_cm=depth, **prices)


def cases():
    start = "2026-12-13"
    for crop, c in CROPS.items():
        prices = dict(target_dry_price_per_kg=c.default_dry_price_per_kg, wet_buyer_price_per_kg=c.default_wet_price_per_kg,
                      dryer_fee_per_kg=c.default_dryer_fee_per_kg)
        lo, hi = c.default_moisture_min, min(c.default_moisture_max, c.default_moisture_min + 5)
        for name, payload in weathers(start):
            yield f"{crop}/{name}", body(crop, start, lo, hi, 3000, 5, prices), payload
        # Real Open-Meteo hours from the engine's cache, at an odd weight, depth and a fractional range.
        for key, item in CACHE.items():
            b = body(crop, item["start_date"], lo + 0.5, hi + 0.5, 1234.5, 3, prices) | dict(lat=item["lat"], lon=item["lon"])
            yield f"{crop}/cache:{key}", b, item["payload"]
        # A wet sale priced high enough to win, and a wide range that may flip.
        yield f"{crop}/sell_wins", body(crop, start, lo, hi, 500, 8, prices | dict(wet_buyer_price_per_kg=prices["target_dry_price_per_kg"])), synthetic(start, 5)
        yield f"{crop}/wide", body(crop, start, max(1, lo - 6), min(99, hi + 6), 777, 5, prices), synthetic(start, -15)


def main(out):
    client = TestClient(engine_app.app)
    rows = []
    for name, req, payload in cases():
        engine_app.weather = lambda site, p=payload: (p, "test")
        r = client.post("/api/triage/batch", json=req)
        assert r.status_code == 200, (name, r.text)
        rows.append(dict(name=name, req=req, payload=payload, result=r.json()))
    json.dump(rows, open(out, "w", encoding="utf8"))
    print(f"{len(rows)} cases written to {out}")


if __name__ == "__main__":
    main(sys.argv[1])
