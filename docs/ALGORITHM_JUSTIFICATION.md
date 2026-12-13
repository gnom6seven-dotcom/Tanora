# DryGate | Algorithm justification

*Technical appendix for judges. All moisture percentages are wet basis unless marked otherwise.*

## In 60 seconds

- **The problem.** After harvest, a farmer or Gapoktan must choose: sun-dry, pay for a mechanical dryer, or sell wet today at a discount. "It isn't raining" is the usual signal to sun-dry. It is not enough.
- **The insight.** Humid air sets a floor on how dry a crop can get: the equilibrium moisture content (EMC). On a rainless but humid day, that floor can sit above the safe storage target. We call these hours the **no-rain humid trap**.
- **The method.** DryGate takes 72 hours of Open-Meteo weather and computes the hourly EMC floor for 16 crops. It steps a conservative moisture trajectory and checks whether the verdict survives the farmer's uncertainty about starting moisture. Then it prices every option in Rupiah after dry-matter shrinkage.
- **The output.** One of four verdicts, a robustness line, a Rupiah break-even ledger, a WhatsApp message, and for co-ops a ranked dryer-slot queue.
- **The boundary.** A decision-support estimate from public weather data, not a moisture meter, toxin test or price quote. See "What this doesn't do".

## How the screen maps to the math

| On screen | Computed from | Section |
| --- | --- | --- |
| Black EMC line in the 72-hour chart | Modified Chung–Pfost with per-crop A, B, C | 1 |
| Shaded crimson hours | Rain < 0.2 mm and EMC above the crop target | 2 |
| Coloured moisture trajectory | Bounded hourly step toward EMC | 2 |
| Red dashed line | Crop target (14% corn/paddy, 12% coffee, 7.5% cocoa, 13% soybean) | 1 |
| Verdict stamp | Decision rule on the trajectory and Rupiah | 4 |
| "Verdict holds 22–28%" / "Flips at X%" | Re-run for every integer starting moisture | 4 |
| Dryer / Sun-Dry / Sell Wet ledger | Dry-matter balance and editable prices | 3 |
| Co-op rank and slot | Transparent risk score, half-day slots | 4 |

## What the two demos show

| Site and local dates | Rain on days 1, 2, 3 (mm) | Hours with corn EMC above 14% | Hours stalled above target | First hour at or below 14% |
| --- | --- | ---: | ---: | --- |
| Grobogan, 1–3 June 2025 | 0.8, 0, 0 | 48 | 22 | Never within 72 hours |
| Tuban, 17–19 September 2024 | 0, 0, 0 | 7 | 0 | 34 |

For a 3,000 kg corn batch at the default prices, Grobogan returns **SUN_FIRST_DRYER_FINISH** and Tuban returns **SUN_DRY_SAFE**. Both verdicts hold across the 22–28% starting range. Both days had almost no rain. The difference comes from the air's humidity, which is exactly what a rain forecast hides.

The [Open-Meteo Historical Weather API](https://open-meteo.com/en/docs/historical-weather-api) supplies gridded weather estimates. The model supplies the drying results. Both examples start at 25% corn moisture in a 5 cm layer. The dates were selected by weather criteria. Actual harvest events and measured batch outcomes are unknown.

The cache contains each original API payload plus the requested coordinates and date. The refresh script validates both responses before replacing the file. Matching requests use the cache regardless of crop. Other requests use the archive or the [forecast service](https://open-meteo.com/en/docs) for recent and future dates. Each step uses the weather values at one local timestamp, including the preceding interval's radiation and precipitation.

## 1. How humid air limits drying

The modified Chung–Pfost equation estimates equilibrium moisture content (EMC). For temperature T in °C and relative humidity r as a fraction clamped to [0.05, 0.99], use natural logarithms.

```text
db = −ln(−(T + B) × ln(r) / A) / C
EMC_wb (%) = 100 × db / (1 + db)
```

Here db is kg water per kg dry solids. At 28°C and 80% RH, the project corn coefficients give 13.8078% wet basis. At 86% RH the result exceeds 15%. The hourly floor can change before the crop reaches equilibrium.

| Crop | A | B | C | Target % | Start % | Project reference |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Feed corn | 312.30 | 30.205 | 19.85 | 14 | 22–28 | SNI 8926:2020 / Bapanas 457/2026 |
| Paddy | 594.61 | 51.776 | 21.732 | 14 | 20–26 | GKG 14% / Bapanas 14/2025 |
| Coffee parchment | 380 | 35 | 18.5 | 12 | 45–55 | SNI 01-2907-2008 |
| Cocoa beans | 260 | 28 | 22 | 7.5 | 45–55 | SNI 2323:2008 |
| Soybean | 305.327 | 134.136 | 19.20 | 13 | 18–24 | SNI 01-3922-1995 |

**Coefficient provenance.** These values reproduce [the project specification, section 2](../drygate_technical_specification.md). [Table 5.7 in Unit Operations for Biological and Agricultural Engineering](https://pheed.tamu.edu/wp-content/uploads/sites/102/2026/01/Chapter-5-Drying-and-Storage-of-Cereal-Crops.pdf#page=16) adapts ASAE D245.6 and uses a different parameter ordering. Its yellow dent corn row contains 16.958 where this implementation uses 19.85. Its rough rice temperature offset is 35.703 versus 51.776 here. Treat all sixteen parameter sets as project inputs pending validation against crop form, variety and sorption history. The SNI labels alone cannot validate the coefficients.

## 2. From equilibrium to a 72-hour trajectory

A hot oven and an outdoor drying surface differ in air flow, heat input and exposure. Transferring a Page rate fitted at 60°C would import experimental conditions that the weather data cannot establish. Instead each hour moves partway toward that hour's equilibrium.

1. Rain above 0.2 mm adds 0.15 percentage points, capped at two points above the starting value.
2. Otherwise, if EMC is at least the current moisture, hold moisture steady. Count a stall only while the batch exceeds its target.
3. Otherwise use the following bounded step. S denotes radiation in W/m², v wind at 10 m in km/h and d spread depth in cm.

```text
k = min(0.32, 0.10 × clamp(S / 800, 0, 1.2) × min(0.8 + v / 36, 1.4) × 5 / d)
M_next = M + (EMC − M) × (1 − exp(−k))
```

The rate is a screening assumption shared across crops. At reference conditions the model closes about 9.5% of the remaining gap per hour. A zero-radiation hour contributes no drying. Higher rates can change the verdict. The trajectory continues through hour 72, including possible rewetting after reaching target.

**Trap versus stall.** A trap flag requires rain below 0.2 mm and EMC above the crop target. A batch at 25% can still dry toward 17% in such an hour. It only stalls when the floor reaches or exceeds the batch's own moisture. At exactly 0.2 mm the model can count a stall but sets no trap flag. The co-op weather summary reports the largest individual stall count, avoiding duplicate hours summed across farmers.

## 3. Dry matter and price assumptions

Assume only water leaves the batch. Equating dry solids before and after drying gives

```text
dry kg = wet kg × (100 − start %) / (100 − target %)
shrinkage % = 100 × (1 − dry kg / wet kg)
```

A 1,000 kg corn batch at 25% contains 750 kg of solids. At 14% moisture it weighs 872.09 kg, a 12.79% reduction. Prices apply to the appropriate mass before truncation to whole rupiah.

| Editable default (Rp/kg) | Dry | Wet | Dryer fee per incoming kg |
| --- | ---: | ---: | ---: |
| Corn | 6,400 | 4,200 | 350 |
| Paddy | 7,400 | 6,500 | 300 |
| Coffee | 75,000 | 22,000 | 1,500 |
| Cocoa | 65,000 | 18,000 | 1,200 |
| Red chili | 100,000 | 18,000 | 1,500 |
| Soybean | 11,500 | 8,500 | 350 |

[Bapanas Decision 14/2025](https://jdih.badanpangan.go.id/uploads/Legal/Lampiran/67a1c1a18e60d35118ae834a.pdf) includes the Rp 6,500/kg farm-level harvested paddy reference. The team should confirm local offers, applicable grades and effective dates. The corn reference 457/2026 and the full price table have not been independently verified as official procurement rates.

- Wet sale pays incoming mass times the wet offer.
- Immediate drying pays target mass times the dry offer less incoming mass times the fee. Break-even fee per kg equals gross dry proceeds divided by incoming kg minus the wet offer.
- Sun drying pays full projected dry proceeds if the target is reached within 48 hours. Otherwise the scenario deducts 18% for quality or rejection risk. This is a sensitivity assumption, not a measured probability.
- For sun-first finishing, the fee applies to the modeled mass after 24 hours. The savings field compares the recommended net to the sun-only estimate, with a minimum of zero. The recommendation follows triage priorities and can differ from the largest nominal cash figure.

## 4. Decisions and co-op priorities

Start the main run at the midpoint. Reaching target by hour 48 yields SUN_DRY_SAFE. Otherwise, a drop of at least three percentage points by hour 24 qualifies for SUN_FIRST_DRYER_FINISH if finishing matches or beats selling wet. This reserves the second day for finishing in the model. Otherwise choose DRYER_NOW when immediate drying covers the wet offer, or SELL_WET_TODAY.

Repeat the decision for each integer starting moisture from the truncated minimum through the truncated maximum, inclusive. Report the first changed verdict and its starting moisture. A stable result covers only the sampled values.

```text
risk = 2 × hours above target + 3 × (midpoint − target) + 5 × incoming tonnes
```

Sort descending with input order breaking ties. Batches needing a dryer take the next available half-day slot. Both mechanical paths consume one slot. Day 1 reservations use immediate drying at the full incoming fee because the 24-hour sun-first period cannot fit. If that fee makes drying uneconomic, the batch takes the wet offer and releases the slot. Without capacity, batches needing a dryer also fall back to the wet offer. Slots represent priority reservations. A coordinator must check actual readiness and throughput.

## Evidence status

Judges should know which inputs are established and which are project assumptions.

| Item | Status |
| --- | --- |
| Modified Chung–Pfost equation form | Established sorption model (ASAE D245.6 family) |
| Corn and paddy coefficients | Project inputs. They differ from the cited Table 5.7 values; see section 1 |
| Coffee, cocoa and soybean coefficients | Project inputs, not yet traced to a published sorption study |
| Wheat, barley, sorghum, oats, peanut, sunflower, canola, copra, black pepper, clove and red chili coefficients | Project inputs from the team brief (2026-12-13), not yet checked against ASAE D245.6. Several are round numbers; barley's B = 148.36 looks out of line with the other cereals |
| Prices and dryer fees for those eleven crops | Team estimates in Rp/kg, editable on screen; no market source yet |
| Step 2 starting-moisture estimate | Rule of thumb: crop range, +2/+3 points after a 7-day rain total over 25 mm or mean RH over 82%. Not validated against meter readings |
| Dry-matter shrinkage formula | Exact mass balance, assuming only water leaves |
| Weather | Real Open-Meteo archive and forecast data; the demo payloads are cached verbatim |
| Hourly drying rate | Screening assumption shared across crops, not fitted to field data |
| 48-hour rule and 18% penalty | Decision rules for sensitivity, not measured spoilage probabilities |
| Paddy Rp 6,500/kg reference | Bapanas Decision 14/2025, linked in section 3 |
| Corn Bapanas 457/2026 and other prices | Not independently verified; editable on screen |

The next validation step is paired hourly moisture-meter readings from real drying floors, with recorded layer depth. They would let us fit the drying rate per crop and replace the screening constant.

## What this doesn't do

DryGate cannot measure grain moisture, detect mold or toxins, certify a grade, guarantee safe storage, or guarantee a buyer. The 48-hour threshold is a decision rule. Real spoilage depends on time, temperature and moisture, as discussed by [University of Minnesota Extension](https://extension.umn.edu/agriculture/crop-production/corn/natural-air-corn-drying). The model omits local ventilation, turning, shade, dryer throughput, transport and labor. Confirm moisture with a meter and confirm dryer and buyer terms before acting.

## Five judge questions

1. **Why can corn stall without rain?** High relative humidity can raise equilibrium moisture above the target. Rainfall alone misses that constraint.
2. **Is the Tuban result measured?** The archived weather drives an estimate. Validation would require paired hourly moisture readings and recorded layer depth.
3. **Why does a higher dry price sometimes lose?** Shrinkage reduces saleable kilograms and the dryer charges on incoming mass. Compare both proceeds on the same starting batch.
4. **When does measuring first matter most?** A verdict flip inside the plausible range means measurement could change the action. Even a stable verdict still needs a final moisture check.
5. **Is the queue optimal?** It is a transparent priority rule. A throughput schedule would also need dryer capacity, processing time, arrival times and deadlines.
