"""Tanora. Moisture is wet-basis percent except for the intermediate db ratio."""
from math import exp, isfinite, log
from statistics import mean

from .crops import CROPS
from .weather import FIELDS

SUN = "SUN_DRY_SAFE"
FINISH = "SUN_FIRST_DRYER_FINISH"
NOW = "DRYER_NOW"
SELL = "SELL_WET_TODAY"
REASONS = {
    SUN: "Estimasi mencapai target dalam 48 jam. Ukur sebelum disimpan.",
    FINISH: "Jemur dahulu, lalu selesaikan dengan pengering.",
    NOW: "Pengeringan alami terhambat. Gunakan pengering segera.",
    SELL: "Pengering tidak tersedia atau kurang menguntungkan. Jual basah hari ini.",
}


def emc(temp_c, rh_fraction, crop_id="corn"):
    a, b, c = CROPS[crop_id].coefficients
    rh = min(.99, max(.05, rh_fraction))
    db = -log(-(temp_c+b)*log(rh)/a)/c
    return 100*db/(1+db)


def dry_weight(wet_kg, start, target=14):
    return wet_kg*(100-start)/(100-target)


def conditions(payload, crop_id="corn"):
    h = payload["hourly"]
    target = CROPS[crop_id].target_moisture_pct
    rows = []
    for stamp, t, rh, sun, rain, wind in zip(h["time"], *(h[k] for k in FIELDS), strict=True):
        if not all(isfinite(x) for x in (t,rh,sun,rain,wind)) or not 0 <= rh <= 100:
            raise ValueError("Invalid weather")
        floor = emc(t, rh/100, crop_id)
        rows.append(dict(timestamp=stamp, temp_c=t, rh_pct=rh, rain_mm=rain,
                         emc_pct=floor, is_no_rain_trap=rain < .2 and floor > target,
                         sun=sun, wind=wind))
    return rows


def simulate(rows, start, thickness=5, target=14):
    m, stalls = start, 0
    trace = []
    for r in rows:
        floor = r["emc_pct"]
        if r["rain_mm"] > .2:
            m = min(start+2, m+.15)
        elif floor >= m:
            stalls += int(m > target)
        else:
            # Screening coefficient per hour at 800 W/m², 7.2 km/h, 5 cm.
            k = .10 * min(max(0,r["sun"])/800, 1.2) * min(.8+r["wind"]/36, 1.4)
            m += (floor-m)*(1-exp(-min(.32, k*5/thickness)))
        trace.append(m)
    return trace, stalls


def summary(rows):
    return dict(avg_rh_72h=round(mean(r["rh_pct"] for r in rows),2),
                total_rain_72h_mm=round(sum(r["rain_mm"] for r in rows),2))


def evaluate(rows, grain, prices, start):
    target = CROPS[prices.crop_id].target_moisture_pct
    trace, stalls = simulate(rows, start, grain.spread_thickness_cm, target)
    wet = grain.wet_weight_kg
    dry = dry_weight(wet, start, target)
    gross = dry * prices.target_dry_price_per_kg
    sale = int(wet * prices.wet_buyer_price_per_kg)
    dryer = int(gross - wet * prices.dryer_fee_per_kg)
    reached = min(start, *trace[:48]) <= target
    sun = int(gross if reached else .82*gross)
    # Reserve day two for mechanical finishing: the fee is charged on the day-one exit mass, which is
    # never more than the wet mass. Same dry weight as the dryer option, so it can never beat the dry-crop value.
    into_dryer = min(wet, dry_weight(wet, start, trace[23]))
    finish = min(int(gross - into_dryer*prices.dryer_fee_per_kg), int(gross))
    # Sun-first needs a day the sun can actually use: no plan that starts on a wet field.
    weather_ok = (sum(r["rain_mm"] for r in rows) <= 15 and mean(r["rh_pct"] for r in rows) < 85
                  and sum(r["rain_mm"] for r in rows[:24]) <= 5)
    if reached:
        verdict = SUN
    elif weather_ok and start-trace[23] >= 3 and finish >= sale:
        verdict = FINISH
    elif dryer >= sale:
        verdict = NOW
    else:
        verdict = SELL
    net = {SUN:sun, FINISH:finish, NOW:dryer, SELL:sale}[verdict]
    economics = dict(sun_dry_net_rp=sun, dryer_net_rp=dryer, sell_wet_net_rp=sale, sun_first_dryer_net_rp=finish,
                     best_option=verdict, rupiah_saved_vs_gamble=max(0, net-sun))
    return verdict, trace, economics, net, stalls


def sensitivity(rows, grain, prices):
    lo, hi = int(grain.start_moisture_min), int(grain.start_moisture_max)
    first = evaluate(rows, grain, prices, lo)[0]
    for step in range(lo+1, hi+1):
        verdict = evaluate(rows, grain, prices, step)[0]
        if verdict != first:
            return dict(status="FLIPS_AT_THRESHOLD", flip_moisture_pct=step,
                        summary_text=f"Verdict flips to {verdict} at >= {step}% — measure with meter first")
    return dict(status="HOLDS_ACROSS_RANGE", flip_moisture_pct=None,
                summary_text=f"Verdict holds across {lo}–{hi}% moisture")


def risk(grain, hours, target):
    return hours*2 + (grain.midpoint-target)*3 + grain.wet_weight_kg/1000*5
