from math import isfinite, log

import httpx
import pytest
from fastapi.testclient import TestClient

from engine.main import app
from engine.physics import dry_weight, emc, evaluate, FINISH, NOW, SELL, SUN, simulate, sensitivity
from engine.schemas import Batch
from engine.weather import cache

client = TestClient(app)
PARAMS = {  # A, B, C, target, start min/max, dry, wet, fee: the 36-crop table (HANDOFF.md)
    "corn": (312.30,30.205,19.85,14,22,28,6400,4200,350),
    "rice": (594.61,51.776,21.732,14,20,26,7400,6500,300),
    "wheat": (529.43,50.998,17.609,13.5,18,24,6000,4500,300),
    "barley": (475.12,148.36,19.889,13.5,18,24,5200,3900,300),
    "sorghum": (797.33,52.238,24.98,13.5,19,25,5500,4000,320),
    "oats": (440,45,19.5,13,17,22,5400,4100,300),
    "soybean": (305.327,134.136,19.20,13,18,24,11500,8500,350),
    "peanut": (315,32,26.5,9,20,30,18000,11000,500),
    "sunflower": (340,41,27,9,16,22,12000,8500,400),
    "canola": (268.1,43.5,28.5,9,15,20,11000,7800,400),
    "coffee": (380,35,18.5,12,45,55,75000,22000,1500),
    "cocoa": (260,28,22,7.5,45,55,65000,18000,1200),
    "copra": (290,30,24,6,45,55,14000,5500,600),
    "black_pepper": (310,32,21,12,60,70,95000,28000,1800),
    "clove": (295,30,20.5,12,60,70,110000,32000,2000),
    "chili": (350,34,19,10,70,80,100000,18000,1500),
    "millet": (453.0,35,21,12.5,18,24,9000,6800,320),
    "rye": (490.5,45,19,13.5,18,24,4800,3600,300),
    "quinoa": (370.9,35,22,12,16,22,40000,30000,350),
    "sesame": (175.4,35,30,7,14,20,32000,24000,400),
    "mung_bean": (462.8,40,20,12,18,24,18000,13500,350),
    "chickpea": (406.7,40,20,12,16,22,15000,11500,350),
    "lentil": (490.7,40,21,12,16,22,14000,10800,350),
    "flaxseed": (253.8,35,27,9,12,18,11000,8500,400),
    "cashew": (228.2,32,24,9,20,26,22000,15000,600),
    "tea": (156.8,30,18,5,74,80,30000,3500,1500),
    "tobacco": (371.2,30,15,14,80,86,45000,5000,1500),
    "cassava": (390.1,35,19,13,60,66,4500,1400,250),
    "palm_kernel": (182.7,30,28,7,18,24,8000,5500,350),
    "vanilla": (411.1,30,13,25,78,84,1200000,220000,3000),
    "nutmeg": (247.2,32,22,10,40,46,110000,50000,1500),
    "cardamom": (288.5,32,21,10,72,78,120000,22000,1500),
    "turmeric": (290.9,32,20,10,76,82,30000,5000,1200),
    "ginger": (263.0,32,20,10,80,86,60000,8500,1500),
    "coriander": (297.9,35,22,10,16,22,28000,20000,400),
    "cinnamon": (321.9,32,20,12,50,56,45000,18000,1200),
}
CATEGORY = {"grain": ["corn","rice","wheat","barley","sorghum","oats","millet","rye","quinoa"],
            "oilseed": ["soybean","peanut","sunflower","canola","sesame","mung_bean","chickpea","lentil","flaxseed"],
            "cash": ["coffee","cocoa","copra","cashew","tea","tobacco","cassava","palm_kernel","vanilla"],
            "spice": ["black_pepper","clove","chili","nutmeg","cardamom","turmeric","ginger","coriander","cinnamon"]}
assert all(len(v) == 9 for v in CATEGORY.values())  # 36 crops, 9 per category


@pytest.fixture(autouse=True)
def offline(monkeypatch):
    monkeypatch.setattr(httpx, "get", lambda *a, **kw: pytest.fail("Unexpected network call"))


def inputs(i, crop="corn"):
    presets = client.get("/api/presets").json()
    p = presets["single_presets"][i]
    site = dict(lat=p["lat"], lon=p["lon"], location_name=p["location_name"],
                start_date=p["start_date"], crop_id=crop)
    return dict(**site, wet_weight_kg=1000), presets["coop_demo_preset"] | site


def post(route, body):
    r = client.post("/api/triage/"+route, json=body)
    assert r.status_code == 200, r.text
    return r.json()


def test_shrinkage():
    kg = dry_weight(1000,25)
    assert round(kg,1) == 872.1
    assert round((1-kg/1000)*100,1) == 12.8
    assert emc(28,.8) == pytest.approx(13.8078256277)


@pytest.mark.parametrize("crop", PARAMS)
def test_emc_and_clamps(crop):
    a,b,c,*_ = PARAMS[crop]
    db = -log(-(28+b)*log(.8)/a)/c
    assert emc(28,.8,crop) == pytest.approx(100*db/(1+db))
    assert emc(28,0,crop) == emc(28,.05,crop) < emc(28,.8,crop)
    assert emc(28,1,crop) == emc(28,.99,crop) > emc(28,.8,crop)


def test_catalog():
    r = client.get("/api/health",headers={"Origin":"http://localhost:5173"})
    assert r.json() == {"status":"ok","service":"tanora"}
    assert r.headers["access-control-allow-origin"] == "*"
    catalog = client.get("/api/crops").json()["crops"]
    assert [c["crop_id"] for c in catalog] == list(PARAMS)
    for item in catalog:
        assert item["standard_ref"] and item["label"] and len(item)==10
        assert item["crop_id"] in CATEGORY[item["category"]]
        keys = ("target_moisture_pct","default_moisture_min","default_moisture_max",
                "default_dry_price_per_kg","default_wet_price_per_kg","default_dryer_fee_per_kg")
        assert tuple(item[k] for k in keys) == PARAMS[item["crop_id"]][3:]
    assert len(client.get("/api/presets").json()["hub_locations"]) == 4


@pytest.mark.parametrize("crop", PARAMS)
@pytest.mark.parametrize("index", [0,1])
def test_batch(index, crop):
    body, _ = inputs(index,crop)
    data = post("batch", body)
    assert set(data) == {"meta","verdict","robustness","metrics","economics","hourly_series","whatsapp_text_id"}
    target, lo, hi, price, wet, fee = PARAMS[crop][3:]
    assert set(data["meta"]) == {"crop_id","crop_label","target_moisture_pct","start_date","location_name","data_source"}
    assert data["meta"]["crop_id"] == crop
    assert data["meta"]["target_moisture_pct"] == target
    kg = 1000*(100-(lo+hi)/2)/(100-target)
    m = data["metrics"]
    assert m["dry_weight_kg"] == pytest.approx(kg)
    assert m["shrinkage_pct"] == pytest.approx(100*(1-kg/1000))
    econ = data["economics"]
    assert econ["dryer_net_rp"] == int(kg*price-1000*fee)
    assert econ["sell_wet_net_rp"] == 1000*wet
    series = data["hourly_series"]
    assert len(series) == 72
    assert m["hours_above_target"] == sum(x["est_moisture_pct"]>target for x in series)
    for x in series:
        assert x["is_no_rain_trap"] == (x["rain_mm"]<.2 and x["emc_pct"]>target)
    reached = min(x["est_moisture_pct"] for x in series[:48]) <= target
    assert econ["sun_dry_net_rp"] == int(kg*price*(1 if reached else .82))
    assert (data["verdict"] == SUN) == reached


def test_archive_criteria():
    humid, sunny = cache().values()
    assert (humid["lat"],humid["lon"]) == (-7.03,110.92)
    assert (sunny["lat"],sunny["lon"]) == (-6.90,112.06)
    for item in (humid,sunny):
        assert item["payload"]["hourly_units"]["wind_speed_10m"] == "km/h"
        assert item["payload"]["hourly"]["time"][0] == item["start_date"]+"T00:00"
    data = post("batch",inputs(0)[0])
    rows = data["hourly_series"]
    assert all(sum(x["rain_mm"] for x in rows[j:j+24]) < 2 for j in [0,24,48])
    assert sum(x["emc_pct"]>14 for x in rows)>40
    assert data["metrics"]["hours_above_target"] == 72
    assert data["metrics"]["no_rain_stall_hours"] == 22
    sunny_data = post("batch",inputs(1)[0])
    assert sunny_data["metrics"]["total_rain_72h_mm"] == 0
    assert sunny_data["hourly_series"][35]["est_moisture_pct"] <= 14


@pytest.mark.parametrize("crop",PARAMS)
@pytest.mark.parametrize("index", [0,1])
def test_coop(index,crop):
    _, body = inputs(index,crop)
    data = post("coop",body)
    assert set(data) == {"meta","weather_summary","queue","coop_whatsapp_summary_id"}
    q = data["queue"]
    assert [x["rank"] for x in q] == [1,2,3,4,5]
    assert set(q[0]) == {"rank","farmer_name","wet_weight_kg","moisture_range","assigned_slot",
                         "verdict","hours_above_target","net_revenue_rp","reason_id","whatsapp_text_id"}
    assigned = [x["assigned_slot"] for x in q if x["assigned_slot"]]
    assert assigned == ["Slot 1: Day 1 AM","Slot 2: Day 1 PM"][:len(assigned)]
    if index==0 and crop=="corn":
        assert len(assigned)==2
        assert [x["verdict"] for x in q[:2]] == [NOW,NOW]
        assert q[0]["net_revenue_rp"] == int(4000*72.5/86*6400-4000*350)
    scores = []
    for x in q:
        assert x["farmer_name"] in data["coop_whatsapp_summary_id"]
        assert bool(x["assigned_slot"]) == (x["verdict"] in (NOW,FINISH))
        g = next(b for b in body["batches"] if b["farmer_name"]==x["farmer_name"])
        mid = (g["start_moisture_min"]+g["start_moisture_max"])/2
        scores.append(2*x["hours_above_target"]+3*(mid-PARAMS[crop][3])+5*g["wet_weight_kg"]/1000)
    assert scores == sorted(scores, reverse=True)


def test_slot_shortage_and_prices():
    b,c = inputs(0)
    c["dryer_slots_72h"] = 0
    assert all(x["assigned_slot"] is None for x in post("coop",c)["queue"])
    b.update(wet_buyer_price_per_kg=9000, dryer_fee_per_kg=1, target_dry_price_per_kg=4000)
    assert post("batch",b)["verdict"] == SELL


def test_second_day_finish():
    _, c = inputs(0)
    c["dryer_slots_72h"] = 3
    third = post("coop",c)["queue"][2]
    assert third["assigned_slot"] == "Slot 3: Day 2 AM"
    assert third["verdict"] == FINISH


def test_steps_and_sensitivity():
    g = Batch(**inputs(0)[0])
    row = dict(emc_pct=16,sun=600,wind=7.2,rain_mm=0,rh_pct=60)
    assert simulate([row]*2,15) == ([15,15],2)
    assert simulate([row|{"rain_mm":.21}]*72,25)[0][-1] == 27
    assert simulate([row],25,2)[0][0] < simulate([row],25,5)[0][0]
    assert evaluate([row]*72,g,g,25)[0] == FINISH
    assert evaluate([row|{"sun":0}]*72,g,g,25)[0] == NOW
    assert sensitivity([row]*72,g,g)["summary_text"] == "Verdict holds across 22–28% moisture"
    flip = sensitivity([row|{"emc_pct":21}]*72,g,g)
    assert flip["status"] == "FLIPS_AT_THRESHOLD"
    assert flip["flip_moisture_pct"] == 25


def test_validation_and_network(monkeypatch):
    body, _ = inputs(0)
    for changes in (dict(start_moisture_min=30),dict(crop_id="banana"),dict(spread_thickness_cm=0)):
        assert client.post("/api/triage/batch",json=body|changes).status_code == 422
    def fail(*a,**kw):
        raise httpx.ConnectError("offline")
    monkeypatch.setattr(httpx,"get",fail)
    assert client.post("/api/triage/batch",json=body|{"lat":1}).status_code == 503


def estimate(monkeypatch, recent, crop="corn", lat=-7.03, lon=110.92):
    def fake(*args):
        if isinstance(recent, Exception):
            raise recent
        return recent
    monkeypatch.setattr("engine.weather.recent_week", fake)
    r = client.post("/api/estimate-defaults", json=dict(crop_id=crop, lat=lat, lon=lon, start_date="2026-12-13"))
    assert r.status_code == 200, r.text
    return r.json()


def test_estimate_wet_week_indonesia(monkeypatch):
    e = estimate(monkeypatch, dict(rain_mm=30.0, avg_rh_pct=70.0))
    assert (e["region"], e["currency"], e["wet_week"]) == ("ID", "IDR", True)
    assert e["moisture_fresh"] == dict(min=24, max=29)  # +2, at most 5 points wide
    assert e["moisture_air_dried"] == dict(min=19, max=24)
    assert (e["target_dry_price_per_kg"], e["wet_buyer_price_per_kg"], e["dryer_fee_per_kg"]) == (6400, 4200, 350)
    assert e["spread_thickness_cm"] == 5 and "wet week" in e["basis"]


def test_estimate_humid_week_alone_counts(monkeypatch):
    assert estimate(monkeypatch, dict(rain_mm=0.0, avg_rh_pct=85.0))["wet_week"] is True


def test_estimate_dry_week_global(monkeypatch):
    e = estimate(monkeypatch, dict(rain_mm=2.0, avg_rh_pct=60.0), lat=42.03, lon=-93.63)
    assert (e["region"], e["currency"], e["wet_week"]) == ("GLOBAL", "USD", False)
    assert e["moisture_fresh"] == dict(min=22, max=27)
    assert e["moisture_air_dried"] == dict(min=17, max=22)


def test_estimate_air_dried_floor(monkeypatch):
    e = estimate(monkeypatch, dict(rain_mm=0.0, avg_rh_pct=50.0), crop="canola")
    assert e["moisture_air_dried"] == dict(min=11, max=15)  # never below target + 2


def test_estimate_weather_down(monkeypatch):
    e = estimate(monkeypatch, httpx.ConnectError("offline"))
    assert e["recent_7d"] is None and e["wet_week"] is False
    assert e["moisture_fresh"] == dict(min=22, max=27) and "could not be fetched" in e["basis"]


@pytest.mark.parametrize("crop", PARAMS)
def test_estimate_every_crop(monkeypatch, crop):
    e = estimate(monkeypatch, dict(rain_mm=0.0, avg_rh_pct=60.0), crop=crop)
    lo, hi = PARAMS[crop][4], PARAMS[crop][5]
    assert e["crop_id"] == crop and e["moisture_fresh"] == dict(min=lo, max=min(hi, lo + 5))


def test_estimate_unknown_crop():
    r = client.post("/api/estimate-defaults", json=dict(crop_id="kale", lat=0, lon=0, start_date="2026-12-13"))
    assert r.status_code == 422


def jakarta_payload(start="2026-12-13"):
    """72 humid hours like central Jakarta: 26-33 °C, RH 62-90 %, daytime sun, one afternoon shower."""
    from datetime import date, timedelta
    d0 = date.fromisoformat(start)
    h = {k: [] for k in ("time","temperature_2m","relative_humidity_2m","shortwave_radiation","precipitation","wind_speed_10m")}
    for i in range(72):
        hr = i % 24
        day = 6 <= hr <= 17
        h["time"].append(f"{d0 + timedelta(days=i//24)}T{hr:02d}:00")
        h["temperature_2m"].append(33.0 if 11 <= hr <= 14 else 30.0 if day else 26.0)
        h["relative_humidity_2m"].append(62.0 if 11 <= hr <= 14 else 72.0 if day else 90.0)
        h["shortwave_radiation"].append(650.0 if 10 <= hr <= 14 else 250.0 if day else 0.0)
        h["precipitation"].append(4.0 if i == 39 else 0.0)
        h["wind_speed_10m"].append(9.0)
    return {"hourly": h}


def test_one_tonne_red_chili_at_monas_jakarta(monkeypatch):
    """1,000 kg fresh red chili at Monas (-6.1754, 106.8272): 75% -> 10% leaves ~278 kg, and drying must pay."""
    monkeypatch.setattr("engine.app.weather", lambda site: (jakarta_payload(str(site.start_date)), "test"))
    body = dict(crop_id="chili", wet_weight_kg=1000, start_moisture_min=70, start_moisture_max=80,
                spread_thickness_cm=5, dryer_fee_per_kg=1500, wet_buyer_price_per_kg=18000,
                target_dry_price_per_kg=100000, lat=-6.1754, lon=106.8272,
                location_name="Jakarta, Indonesia", start_date="2026-12-13")
    data = post("batch", body)
    m, e = data["metrics"], data["economics"]
    assert m["dry_weight_kg"] == pytest.approx(1000*25/90)          # 277.8 kg
    assert m["shrinkage_pct"] == pytest.approx(100*(1-25/90))        # 72.2 %
    assert e["sell_wet_net_rp"] == 18_000_000
    assert e["dryer_net_rp"] == int(1000*25/90*100000 - 1000*1500)  # 26,277,777
    assert e["dryer_net_rp"] > e["sell_wet_net_rp"]                   # drying chili is worth it
    assert all(isinstance(v, int) and v >= 0 for k, v in e.items() if k != "best_option")
    assert data["verdict"] in (NOW, FINISH, SUN)
    series = data["hourly_series"]
    assert len(series) == 72
    assert all(isfinite(v) for x in series for v in (x["temp_c"], x["rh_pct"], x["emc_pct"], x["est_moisture_pct"]))
    assert all(10 <= x["est_moisture_pct"] <= 80 for x in series)
    assert data["robustness"]["status"] in ("HOLDS_ACROSS_RANGE", "FLIPS_AT_THRESHOLD")
    # The step-2 defaults for this place are the same prices the test uses.
    monkeypatch.setattr("engine.weather.recent_week", lambda *a: dict(rain_mm=40.0, avg_rh_pct=84.0))
    est = client.post("/api/estimate-defaults", json=dict(crop_id="chili", lat=-6.1754, lon=106.8272, start_date="2026-12-13")).json()
    assert (est["target_dry_price_per_kg"], est["wet_buyer_price_per_kg"], est["dryer_fee_per_kg"]) == (100000, 18000, 1500)
    assert est["region"] == "ID" and est["moisture_fresh"] == {"min": 72, "max": 77}


def weather_payload(start="2026-12-13", rh_shift=0.0, rain_at=(), rain_mm=0.0):
    """Jakarta-like hours with RH shifted and rain added at the given hours."""
    p = jakarta_payload(start)
    h = p["hourly"]
    h["relative_humidity_2m"] = [min(100.0, max(5.0, x + rh_shift)) for x in h["relative_humidity_2m"]]
    h["precipitation"] = [rain_mm if i in rain_at else 0.0 for i in range(72)]
    return p


def crop_body(crop, lat=-7.03, lon=110.92):
    A, B, C, target, lo, hi, dry, wet, fee = PARAMS[crop]
    return dict(crop_id=crop, wet_weight_kg=3000, start_moisture_min=lo, start_moisture_max=min(hi, lo + 5),
                spread_thickness_cm=5, target_dry_price_per_kg=dry, wet_buyer_price_per_kg=wet,
                dryer_fee_per_kg=fee, lat=lat, lon=lon, location_name="Grobogan, Indonesia", start_date="2026-12-13")


@pytest.mark.parametrize("rh_shift", [-25.0, -12.0, 0.0])
@pytest.mark.parametrize("crop", PARAMS)
def test_every_crop_respects_the_dry_value_ceiling(monkeypatch, crop, rh_shift):
    """No option, sun-first plan included, can be worth more than the dry crop itself."""
    monkeypatch.setattr("engine.app.weather", lambda site: (weather_payload(str(site.start_date), rh_shift), "test"))
    body = crop_body(crop)
    data = post("batch", body)
    e, m = data["economics"], data["metrics"]
    ceiling = m["dry_weight_kg"] * body["target_dry_price_per_kg"]
    assert e["sun_first_dryer_net_rp"] <= ceiling
    assert e["dryer_net_rp"] <= e["sun_first_dryer_net_rp"] + body["wet_weight_kg"] * body["dryer_fee_per_kg"]
    assert max(e["sun_dry_net_rp"], e["dryer_net_rp"]) <= ceiling
    assert all(isinstance(v, int) and v >= 0 for k, v in e.items() if k != "best_option")
    assert all(isfinite(x["emc_pct"]) and 0 < x["emc_pct"] < 60 for x in data["hourly_series"])


def test_cocoa_3000_kg_grobogan_sun_first_stays_below_ceiling(monkeypatch):
    """QA case: 3,000 kg cocoa, 49.5 % -> 7.5 %, Rp 65,000/kg: ceiling 1,638 kg x 65,000 = Rp 106.5M."""
    monkeypatch.setattr("engine.app.weather", lambda site: (weather_payload(str(site.start_date), -12.0), "test"))
    body = crop_body("cocoa") | dict(start_moisture_min=47, start_moisture_max=52)
    data = post("batch", body)
    e = data["economics"]
    assert data["metrics"]["dry_weight_kg"] == pytest.approx(3000 * 50.5 / 92.5)
    assert e["sun_first_dryer_net_rp"] <= 106_459_460
    if data["verdict"] == FINISH:
        assert e["sun_dry_net_rp"] + e["rupiah_saved_vs_gamble"] == e["sun_first_dryer_net_rp"]


@pytest.mark.parametrize("case", ["rain_72h", "rain_day1", "humid"])
def test_no_sun_first_plan_in_rain_or_humid_air(monkeypatch, case):
    """> 15 mm in 72 h, > 5 mm on day 1, or mean RH >= 85 %: dryer now (or sell wet), never sun first."""
    payload = {"rain_72h": dict(rh_shift=-12.0, rain_at=(40, 41, 60, 61), rain_mm=4.5),
               "rain_day1": dict(rh_shift=-12.0, rain_at=(8, 9), rain_mm=3.0),
               "humid": dict(rh_shift=10.0)}[case]
    monkeypatch.setattr("engine.app.weather", lambda site: (weather_payload(str(site.start_date), **payload), "test"))
    for crop in PARAMS:
        data = post("batch", crop_body(crop))
        assert data["verdict"] != FINISH, (crop, case)
        e = data["economics"]
        if data["verdict"] in (NOW, SELL):
            assert data["verdict"] == (NOW if e["dryer_net_rp"] >= e["sell_wet_net_rp"] else SELL)
