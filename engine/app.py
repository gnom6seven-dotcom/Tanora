import httpx
from fastapi import FastAPI
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .crops import CROPS
from .physics import FINISH, NOW, REASONS, SELL, conditions, dry_weight, evaluate, risk, sensitivity, summary
from . import weather as wx
from .schemas import Batch, Coop, EstimateRequest
from .weather import cache, weather

app = FastAPI(title="Tanora")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_headers=["*"], allow_methods=["*"])


@app.exception_handler(RequestValidationError)
async def invalid(request, exc):
    issue = exc.errors()[0]
    msg = ".".join(map(str, issue["loc"])) + " " + issue["msg"]
    return JSONResponse({"error": {"code": "BAD_INPUT", "message": msg}}, status_code=422)


class WeatherUnavailable(Exception):
    pass


@app.exception_handler(WeatherUnavailable)
async def unavailable(request, exc):
    return JSONResponse({"error": {"code": "WEATHER_UNAVAILABLE",
                         "message": "72-hour weather unavailable. Try a cached preset."}}, status_code=503)


def context(req):
    try:
        raw, source = weather(req)
        crop = CROPS[req.crop_id]
        rows = conditions(raw, req.crop_id)
        if len(rows) < 72:
            raise WeatherUnavailable()
        meta = dict(crop_id=req.crop_id, crop_label=crop.label,
                    target_moisture_pct=crop.target_moisture_pct, location_name=req.location_name,
                    start_date=req.start_date, data_source=source)
        return meta, rows[:72]
    except (httpx.HTTPError, ValueError, TypeError, KeyError, OSError) as exc:
        raise WeatherUnavailable() from exc


@app.get("/api/health")
def health():
    return {"status":"ok", "service":"tanora"}


@app.get("/api/crops")
def crops():
    return {"crops": [c.public() for c in CROPS.values()]}


@app.get("/api/presets")
def presets():
    singles = [{k:v for k,v in p.items() if k != "payload"} for p in cache().values()]
    humid = next(p for p in singles if p["id"] == "humid_trap")
    demo = dict(lat=humid["lat"], lon=humid["lon"], location_name=humid["location_name"],
                crop_id="corn", dryer_slots_72h=2, start_date=humid["start_date"], batches=[
                    dict(farmer_name=name, wet_weight_kg=kg, start_moisture_min=lo,
                         start_moisture_max=hi, spread_thickness_cm=depth)
                    for name, kg, lo, hi, depth in [
                        ("Pak Slamet",4000,26,29,5), ("Bu Hartini",3200,25,29,4),
                        ("Pak Joko",2500,24,27,4), ("Pak Ahmad",2000,23,26,3.5),
                        ("Bu Wati",1500,22,24,2)]])
    hubs = [dict(id=name.lower(), name=name, lat=lat, lon=lon, default_crop=crop)
            for name, lat, lon, crop in [
                ("Grobogan",-7.03,110.92,"corn"), ("Tuban",-6.90,112.06,"corn"),
                ("Gayo",4.62,96.85,"coffee"), ("Lampung",-5.43,105.26,"cocoa")]]
    return dict(single_presets=singles, hub_locations=hubs, coop_demo_preset=demo)


def in_indonesia(lat, lon):
    return -11 <= lat <= 6 and 95 <= lon <= 141


SPREAD = 5  # widest starting-moisture range Step 2 proposes, in points


def estimate(crop, lat, lon, recent):
    """Step 2 defaults. Mirrors applyRule in web/src/estimate.ts; keep the two in step."""
    wet = bool(recent) and (recent["rain_mm"] > 25 or recent["avg_rh_pct"] > 82)
    # Wet week: +2 points at most; the range shown stays at most SPREAD points wide so it reads as an estimate, not a shrug.
    lo = crop.default_moisture_min + 2*wet
    hi = min(crop.default_moisture_max + 2*wet, lo + SPREAD)
    floor = crop.target_moisture_pct + 2
    region = "ID" if in_indonesia(lat, lon) else "GLOBAL"
    if recent is None:
        basis = "Recent weather could not be fetched, so regional crop defaults are used."
    else:
        verdict = ("a wet week, so the harvest range is shifted up" if wet
                   else "not a wet week, so the crop\u2019s usual harvest range is used")
        basis = (f"Last 7 days here: {recent['rain_mm']:.1f} mm rain, "
                 f"{recent['avg_rh_pct']:.0f}% mean RH \u2014 {verdict}.")
    return dict(crop_id=crop.crop_id, region=region, currency="IDR" if region == "ID" else "USD",
                recent_7d=recent, wet_week=wet,
                moisture_fresh=dict(min=lo, max=hi),
                moisture_air_dried=dict(min=max(floor, lo-5), max=max(floor+1, hi-5)),
                target_dry_price_per_kg=crop.default_dry_price_per_kg,
                wet_buyer_price_per_kg=crop.default_wet_price_per_kg,
                dryer_fee_per_kg=crop.default_dryer_fee_per_kg,
                spread_thickness_cm=5.0, basis=basis)


@app.post("/api/estimate-defaults")
def estimate_defaults(req: EstimateRequest):
    try:
        recent = wx.recent_week(req.lat, req.lon, req.start_date)
    except (httpx.HTTPError, ValueError, TypeError, KeyError, OSError):
        recent = None  # never a 503 here: crop defaults are still a usable estimate
    return estimate(CROPS[req.crop_id], req.lat, req.lon, recent)


def rupiah(amount):
    return f"Rp {amount:,}".replace(",", ".")


@app.post("/api/triage/batch")
def batch(req: Batch):
    meta, rows = context(req)
    start = req.midpoint
    target = meta["target_moisture_pct"]
    verdict, trace, econ, net, stalls = evaluate(rows, req, req, start)
    robust = sensitivity(rows, req, req)
    weight = dry_weight(req.wet_weight_kg, start, target)
    metrics = dict(**summary(rows), hours_above_target=sum(m>target for m in trace),
                   min_emc_72h=min(r["emc_pct"] for r in rows), no_rain_stall_hours=stalls,
                   shrinkage_pct=100*(1-weight/req.wet_weight_kg), dry_weight_kg=weight)
    series = [dict(timestamp=r["timestamp"], temp_c=r["temp_c"], rh_pct=r["rh_pct"],
                   rain_mm=r["rain_mm"], emc_pct=r["emc_pct"],
                   est_moisture_pct=m, is_no_rain_trap=r["is_no_rain_trap"])
              for r,m in zip(rows,trace)]
    warning = " Ukur kadar air dahulu karena keputusan bisa berubah." if robust["flip_moisture_pct"] else ""
    return dict(meta=meta, verdict=verdict, robustness=robust, metrics=metrics, economics=econ,
                hourly_series=series, whatsapp_text_id=(
                    f"Tanora {req.location_name}, {req.start_date} | {meta['crop_label']} "
                    f"{req.wet_weight_kg:g} kg, target {target:g}%. "
                    f"{REASONS[verdict]} Estimasi bersih {rupiah(net)}.{warning}"))


@app.post("/api/triage/coop")
def coop(req: Coop):
    meta, rows = context(req)
    ranked = []
    target = meta["target_moisture_pct"]
    max_stalls = 0
    for grain in req.batches:
        verdict, trace, econ, net, stalls = evaluate(rows, grain, req, grain.midpoint)
        max_stalls = max(max_stalls, stalls)
        hours = sum(m > target for m in trace)
        ranked.append((risk(grain, hours, target), grain, verdict, hours, net, econ))
    used = 0
    queue = []
    messages = [f"Tanora | {req.location_name} | {req.start_date} | {req.dryer_slots_72h} slot"]
    for rank, (_, g, verdict, hours, net, econ) in enumerate(
            sorted(ranked, key=lambda item: -item[0]), 1):
        slot = None
        wet = econ["sell_wet_net_rp"]
        # A first-day reservation cannot use the 24-hour pre-drying discount.
        if verdict == FINISH and used < 2:
            verdict, net = NOW, econ["dryer_net_rp"]
            if net < wet:
                verdict, net = SELL, wet
        if verdict in (NOW, FINISH):
            if used < req.dryer_slots_72h:
                used += 1
                slot = f"Slot {used}: Day {(used+1)//2} {'AM' if used%2 else 'PM'}"
            else:
                verdict, net = SELL, wet
        reason = REASONS[verdict]
        line = f"{rank}. {g.farmer_name} ({g.wet_weight_kg:g} kg) | {slot or 'Tanpa slot'} | {reason}"
        messages.append(line)
        queue.append(dict(rank=rank, farmer_name=g.farmer_name, wet_weight_kg=g.wet_weight_kg,
                          moisture_range=f"{g.start_moisture_min:g}–{g.start_moisture_max:g}%",
                          assigned_slot=slot, verdict=verdict, hours_above_target=hours,
                          net_revenue_rp=net, reason_id=reason,
                          whatsapp_text_id=f"Tanora {req.start_date} | {line} Estimasi bersih {rupiah(net)}."))
    return dict(meta=meta, weather_summary=dict(**summary(rows), no_rain_stall_hours=max_stalls), queue=queue,
                coop_whatsapp_summary_id="\n".join(messages))
