"""Re-fetch both real 72-hour demos. Replace the cache only after validation."""
import json
from datetime import date, timedelta

from engine.physics import conditions, simulate
from engine.weather import CACHE, fetch

WINDOWS = [
    ("humid_trap", "Grobogan", -7.03, 110.92, "2025-06-01", "Humid Trap",
     "EMC jagung di atas 14% selama lebih dari 40 jam meskipun hujan ringan."),
    ("sunny_safe", "Tuban", -6.90, 112.06, "2024-09-17", "Sunny Safe",
     "Estimasi jagung dari 25% ke 14% dalam 36 jam pada lapisan 5 cm."),
]


def verify(key, raw):
    rows = conditions(raw)
    if len(rows) != 72 or raw["hourly_units"]["wind_speed_10m"] != "km/h":
        raise ValueError("Expected 72 records with wind in km/h")
    daily = [round(sum(r["rain_mm"] for r in rows[i:i+24]),3) for i in (0,24,48)]
    trace, stalls = simulate(rows, 25)
    high = sum(r["emc_pct"] > 14 for r in rows)
    hit = next((i for i,m in enumerate(trace,1) if m <= 14), None)
    print(key, daily, high, stalls, hit, trace[23], trace[47])
    if key == "humid_trap" and (max(daily) >= 2 or high <= 40 or hit):
        raise ValueError("Humid criteria failed")
    if key == "sunny_safe" and (sum(daily) or not hit or hit > 36):
        raise ValueError("Sunny criteria failed")


def main():
    output = {}
    for key, city, lat, lon, stamp, label, desc in WINDOWS:
        raw = fetch(lat, lon, stamp, date.fromisoformat(stamp)+timedelta(days=2))
        verify(key, raw)
        output[key] = dict(id=key, label=label, location_name=city, crop_id="corn",
                           lat=lat, lon=lon, start_date=stamp, description=desc, payload=raw)
    CACHE.parent.mkdir(exist_ok=True)
    tmp = CACHE.with_suffix(".tmp")
    tmp.write_text(json.dumps(output, indent=2), encoding="utf8")
    tmp.replace(CACHE)


if __name__ == "__main__":
    main()
