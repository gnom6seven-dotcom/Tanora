import json
from datetime import date, timedelta
from pathlib import Path

import httpx

CACHE = Path(__file__).parent / "data" / "presets_cache.json"
ARCHIVE = "https://archive-api.open-meteo.com/v1/archive"
FORECAST = "https://api.open-meteo.com/v1/forecast"
FIELDS = ("temperature_2m", "relative_humidity_2m", "shortwave_radiation",
          "precipitation", "wind_speed_10m")


def fetch(lat, lon, start, end, url=ARCHIVE):
    params = dict(latitude=lat, longitude=lon, start_date=str(start), end_date=str(end),
                  hourly=",".join(FIELDS), timezone="auto", wind_speed_unit="kmh")
    response = httpx.get(url, params=params, timeout=25)
    response.raise_for_status()
    return response.json()


def cache():
    return json.loads(CACHE.read_text(encoding="utf8"))


def weather(site):
    for item in cache().values():
        if (site.lat, site.lon, str(site.start_date)) == (item["lat"], item["lon"], item["start_date"]):
            return item["payload"], "Open-Meteo Archive (cached)"
    end = site.start_date + timedelta(days=2)
    if end <= date.today() - timedelta(days=5):
        return fetch(site.lat, site.lon, site.start_date, end), "Open-Meteo Archive"
    return fetch(site.lat, site.lon, site.start_date, end, FORECAST), "Open-Meteo Forecast"


def recent_week(lat, lon, start):
    """Rain total and mean daily RH for the 7 days before start: archive when old enough, else forecast."""
    first, last = start - timedelta(days=7), start - timedelta(days=1)
    url = ARCHIVE if last <= date.today() - timedelta(days=6) else FORECAST
    params = dict(latitude=lat, longitude=lon, start_date=str(first), end_date=str(last),
                  daily="precipitation_sum,relative_humidity_2m_mean", timezone="auto")
    response = httpx.get(url, params=params, timeout=15)
    response.raise_for_status()
    daily = response.json()["daily"]
    rain = [x for x in daily["precipitation_sum"] if x is not None]
    rh = [x for x in daily["relative_humidity_2m_mean"] if x is not None]
    if not rain or not rh:
        raise ValueError("No recent weather")
    return dict(rain_mm=round(sum(rain), 1), avg_rh_pct=round(sum(rh)/len(rh), 1))
