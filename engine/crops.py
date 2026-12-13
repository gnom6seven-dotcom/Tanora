"""Parameters transcribed from drygate_technical_specification.md §2.
The standard labels are project references, not coefficient provenance.
Compare ASAE D245.6 adaptation, Unit Operations for Biological and Agricultural
Engineering, ch. 5 table 5.7. Differences are documented in the appendix.
"""
from dataclasses import asdict, dataclass


@dataclass(frozen=True)
class Crop:
    crop_id: str
    label: str
    coefficients: tuple[float, float, float]
    target_moisture_pct: float
    default_moisture_min: float
    default_moisture_max: float
    default_dry_price_per_kg: int
    default_wet_price_per_kg: int
    default_dryer_fee_per_kg: int
    standard_ref: str
    category: str = "grain"  # grain | oilseed | cash | spice, for the crop picker's tabs

    def public(self):
        data = asdict(self)
        del data["coefficients"]
        return data


# The first five are the original spec crops. The other eleven come from the human's 2026-12-13
# brief; their coefficients and prices are project inputs not yet checked against ASABE D245.6
# (see docs/ALGORITHM_JUSTIFICATION.md, Evidence status).
CROPS = {c.crop_id: c for c in (
    Crop("corn", "Corn / Maize (Jagung)", (312.30, 30.205, 19.85), 14., 22., 28.,
         6400, 4200, 350, "SNI 8926:2020 / Bapanas 457/2026", "grain"),
    Crop("rice", "Paddy / Rough Rice (Gabah)", (594.61, 51.776, 21.732), 14., 20., 26.,
         7400, 6500, 300, "GKG 14% / Bapanas 14/2025", "grain"),
    Crop("wheat", "Wheat", (529.43, 50.998, 17.609), 13.5, 18., 24.,
         6000, 4500, 300, "ISO 7970 / ASABE D245.6", "grain"),
    Crop("barley", "Barley", (475.12, 148.36, 19.889), 13.5, 18., 24.,
         5200, 3900, 300, "ASABE D245.6", "grain"),
    Crop("sorghum", "Sorghum", (797.33, 52.238, 24.98), 13.5, 19., 25.,
         5500, 4000, 320, "ASABE D245.6", "grain"),
    Crop("oats", "Oats", (440., 45., 19.5), 13., 17., 22.,
         5400, 4100, 300, "ASABE D245.6", "grain"),
    Crop("soybean", "Soybean (Kedelai)", (305.327, 134.136, 19.20), 13., 18., 24.,
         11500, 8500, 350, "SNI 01-3922-1995", "oilseed"),
    Crop("peanut", "Peanut / Groundnut (Kacang Tanah)", (315., 32., 26.5), 9., 20., 30.,
         18000, 11000, 500, "Codex Aflatoxin Standard", "oilseed"),
    Crop("sunflower", "Sunflower Seed", (340., 41., 27.), 9., 16., 22.,
         12000, 8500, 400, "ASABE D245.6", "oilseed"),
    Crop("canola", "Canola / Rapeseed", (268.1, 43.5, 28.5), 9., 15., 20.,
         11000, 7800, 400, "ASABE D245.6", "oilseed"),
    Crop("coffee", "Coffee Parchment (Kopi)", (380., 35., 18.5), 12., 45., 55.,
         75000, 22000, 1500, "SNI 01-2907-2008", "cash"),
    Crop("cocoa", "Cocoa Beans (Kakao)", (260., 28., 22.), 7.5, 45., 55.,
         65000, 18000, 1200, "SNI 2323:2008", "cash"),
    Crop("copra", "Copra (Kopra)", (290., 30., 24.), 6., 45., 55.,
         14000, 5500, 600, "SNI 3946:2008", "cash"),
    Crop("black_pepper", "Black Pepper (Lada)", (310., 32., 21.), 12., 60., 70.,
         95000, 28000, 1800, "SNI 01-0005 / IPC", "spice"),
    Crop("clove", "Clove (Cengkeh)", (295., 30., 20.5), 12., 60., 70.,
         110000, 32000, 2000, "SNI 01-3392", "spice"),
    Crop("chili", "Red Chili, Dried (Cabai)", (350., 34., 19.), 10., 70., 80.,
         100000, 18000, 1500, "FAO Post-Harvest Guide", "spice"),  # dried red chili ~Rp 95-110k/kg; at 65k drying never beat a wet sale
    # 20 more from the 2026-12-13 36-crop brief. A is solved so EMC at 25 C / 65 % RH matches a typical literature
    # value for the crop (B, C chosen by crop type); prices are rounded market estimates. Project inputs, not ASABE-checked.
    Crop("millet", "Pearl Millet", (453.0, 35., 21.), 12.5, 18., 24.,
         9000, 6800, 320, "FAO post-harvest guidance", "grain"),
    Crop("rye", "Rye", (490.5, 45., 19.), 13.5, 18., 24.,
         4800, 3600, 300, "FAO post-harvest guidance", "grain"),
    Crop("quinoa", "Quinoa", (370.9, 35., 22.), 12., 16., 22.,
         40000, 30000, 350, "FAO post-harvest guidance", "grain"),
    Crop("sesame", "Sesame Seed (Wijen)", (175.4, 35., 30.), 7., 14., 20.,
         32000, 24000, 400, "FAO post-harvest guidance", "oilseed"),
    Crop("mung_bean", "Mung Bean (Kacang Hijau)", (462.8, 40., 20.), 12., 18., 24.,
         18000, 13500, 350, "FAO post-harvest guidance", "oilseed"),
    Crop("chickpea", "Chickpea", (406.7, 40., 20.), 12., 16., 22.,
         15000, 11500, 350, "FAO post-harvest guidance", "oilseed"),
    Crop("lentil", "Lentil", (490.7, 40., 21.), 12., 16., 22.,
         14000, 10800, 350, "FAO post-harvest guidance", "oilseed"),
    Crop("flaxseed", "Flaxseed / Linseed", (253.8, 35., 27.), 9., 12., 18.,
         11000, 8500, 400, "FAO post-harvest guidance", "oilseed"),
    Crop("cashew", "Raw Cashew Nut (Mete)", (228.2, 32., 24.), 9., 20., 26.,
         22000, 15000, 600, "FAO post-harvest guidance", "cash"),
    Crop("tea", "Tea Leaf to Made Tea (Teh)", (156.8, 30., 18.), 5., 74., 80.,
         30000, 3500, 1500, "FAO post-harvest guidance", "cash"),
    Crop("tobacco", "Tobacco Leaf (Tembakau)", (371.2, 30., 15.), 14., 80., 86.,
         45000, 5000, 1500, "FAO post-harvest guidance", "cash"),
    Crop("cassava", "Cassava Chips (Gaplek)", (390.1, 35., 19.), 13., 60., 66.,
         4500, 1400, 250, "FAO post-harvest guidance", "cash"),
    Crop("palm_kernel", "Palm Kernel (Inti Sawit)", (182.7, 30., 28.), 7., 18., 24.,
         8000, 5500, 350, "FAO post-harvest guidance", "cash"),
    Crop("vanilla", "Vanilla Beans (Vanili)", (411.1, 30., 13.), 25., 78., 84.,
         1200000, 220000, 3000, "FAO post-harvest guidance", "cash"),
    Crop("nutmeg", "Nutmeg (Pala)", (247.2, 32., 22.), 10., 40., 46.,
         110000, 50000, 1500, "FAO post-harvest guidance", "spice"),
    Crop("cardamom", "Cardamom (Kapulaga)", (288.5, 32., 21.), 10., 72., 78.,
         120000, 22000, 1500, "FAO post-harvest guidance", "spice"),
    Crop("turmeric", "Turmeric (Kunyit)", (290.9, 32., 20.), 10., 76., 82.,
         30000, 5000, 1200, "FAO post-harvest guidance", "spice"),
    Crop("ginger", "Ginger (Jahe)", (263.0, 32., 20.), 10., 80., 86.,
         60000, 8500, 1500, "FAO post-harvest guidance", "spice"),
    Crop("coriander", "Coriander Seed (Ketumbar)", (297.9, 35., 22.), 10., 16., 22.,
         28000, 20000, 400, "FAO post-harvest guidance", "spice"),
    Crop("cinnamon", "Cinnamon Bark (Kayu Manis)", (321.9, 32., 20.), 12., 50., 56.,
         45000, 18000, 1200, "FAO post-harvest guidance", "spice"),
)}
