// Mirror of drygate_technical_specification.md §2 and the GET /api/crops shape.
// Used until the engine serves /api/crops; the engine's list wins once it exists.
export type CropId = string
export interface Crop {
  crop_id: CropId
  label: string
  target_moisture_pct: number
  default_moisture_min: number
  default_moisture_max: number
  default_dry_price_per_kg: number
  default_wet_price_per_kg: number
  default_dryer_fee_per_kg: number
  standard_ref: string
  category?: string
  /** True when the engine is reachable but does not serve this crop yet. */
  pending?: boolean
}

/** The 36-crop list, 9 per category, mirroring engine/crops.py. The engine's own entries win where it serves them. */
export const CROPS: Crop[] = [
  { crop_id: 'corn', label: 'Corn / Maize (Jagung)', category: 'grain', target_moisture_pct: 14, default_moisture_min: 22, default_moisture_max: 28, default_dry_price_per_kg: 6400, default_wet_price_per_kg: 4200, default_dryer_fee_per_kg: 350, standard_ref: 'SNI 8926:2020 / Bapanas 457/2026' },
  { crop_id: 'rice', label: 'Paddy / Rough Rice (Gabah)', category: 'grain', target_moisture_pct: 14, default_moisture_min: 20, default_moisture_max: 26, default_dry_price_per_kg: 7400, default_wet_price_per_kg: 6500, default_dryer_fee_per_kg: 300, standard_ref: 'GKG 14% / Bapanas 14/2025' },
  { crop_id: 'wheat', label: 'Wheat', category: 'grain', target_moisture_pct: 13.5, default_moisture_min: 18, default_moisture_max: 24, default_dry_price_per_kg: 6000, default_wet_price_per_kg: 4500, default_dryer_fee_per_kg: 300, standard_ref: 'ISO 7970 / ASABE D245.6' },
  { crop_id: 'barley', label: 'Barley', category: 'grain', target_moisture_pct: 13.5, default_moisture_min: 18, default_moisture_max: 24, default_dry_price_per_kg: 5200, default_wet_price_per_kg: 3900, default_dryer_fee_per_kg: 300, standard_ref: 'ASABE D245.6' },
  { crop_id: 'sorghum', label: 'Sorghum', category: 'grain', target_moisture_pct: 13.5, default_moisture_min: 19, default_moisture_max: 25, default_dry_price_per_kg: 5500, default_wet_price_per_kg: 4000, default_dryer_fee_per_kg: 320, standard_ref: 'ASABE D245.6' },
  { crop_id: 'oats', label: 'Oats', category: 'grain', target_moisture_pct: 13, default_moisture_min: 17, default_moisture_max: 22, default_dry_price_per_kg: 5400, default_wet_price_per_kg: 4100, default_dryer_fee_per_kg: 300, standard_ref: 'ASABE D245.6' },
  { crop_id: 'soybean', label: 'Soybean (Kedelai)', category: 'oilseed', target_moisture_pct: 13, default_moisture_min: 18, default_moisture_max: 24, default_dry_price_per_kg: 11500, default_wet_price_per_kg: 8500, default_dryer_fee_per_kg: 350, standard_ref: 'SNI 01-3922-1995' },
  { crop_id: 'peanut', label: 'Peanut / Groundnut (Kacang Tanah)', category: 'oilseed', target_moisture_pct: 9, default_moisture_min: 20, default_moisture_max: 30, default_dry_price_per_kg: 18000, default_wet_price_per_kg: 11000, default_dryer_fee_per_kg: 500, standard_ref: 'Codex Aflatoxin Standard' },
  { crop_id: 'sunflower', label: 'Sunflower Seed', category: 'oilseed', target_moisture_pct: 9, default_moisture_min: 16, default_moisture_max: 22, default_dry_price_per_kg: 12000, default_wet_price_per_kg: 8500, default_dryer_fee_per_kg: 400, standard_ref: 'ASABE D245.6' },
  { crop_id: 'canola', label: 'Canola / Rapeseed', category: 'oilseed', target_moisture_pct: 9, default_moisture_min: 15, default_moisture_max: 20, default_dry_price_per_kg: 11000, default_wet_price_per_kg: 7800, default_dryer_fee_per_kg: 400, standard_ref: 'ASABE D245.6' },
  { crop_id: 'coffee', label: 'Coffee Parchment (Kopi)', category: 'cash', target_moisture_pct: 12, default_moisture_min: 45, default_moisture_max: 55, default_dry_price_per_kg: 75000, default_wet_price_per_kg: 22000, default_dryer_fee_per_kg: 1500, standard_ref: 'SNI 01-2907-2008' },
  { crop_id: 'cocoa', label: 'Cocoa Beans (Kakao)', category: 'cash', target_moisture_pct: 7.5, default_moisture_min: 45, default_moisture_max: 55, default_dry_price_per_kg: 65000, default_wet_price_per_kg: 18000, default_dryer_fee_per_kg: 1200, standard_ref: 'SNI 2323:2008' },
  { crop_id: 'copra', label: 'Copra (Kopra)', category: 'cash', target_moisture_pct: 6, default_moisture_min: 45, default_moisture_max: 55, default_dry_price_per_kg: 14000, default_wet_price_per_kg: 5500, default_dryer_fee_per_kg: 600, standard_ref: 'SNI 3946:2008' },
  { crop_id: 'black_pepper', label: 'Black Pepper (Lada)', category: 'spice', target_moisture_pct: 12, default_moisture_min: 60, default_moisture_max: 70, default_dry_price_per_kg: 95000, default_wet_price_per_kg: 28000, default_dryer_fee_per_kg: 1800, standard_ref: 'SNI 01-0005 / IPC' },
  { crop_id: 'clove', label: 'Clove (Cengkeh)', category: 'spice', target_moisture_pct: 12, default_moisture_min: 60, default_moisture_max: 70, default_dry_price_per_kg: 110000, default_wet_price_per_kg: 32000, default_dryer_fee_per_kg: 2000, standard_ref: 'SNI 01-3392' },
  { crop_id: 'chili', label: 'Red Chili, Dried (Cabai)', category: 'spice', target_moisture_pct: 10, default_moisture_min: 70, default_moisture_max: 80, default_dry_price_per_kg: 100000, default_wet_price_per_kg: 18000, default_dryer_fee_per_kg: 1500, standard_ref: 'FAO Post-Harvest Guide' },
  { crop_id: 'millet', label: 'Pearl Millet', category: 'grain', target_moisture_pct: 12.5, default_moisture_min: 18, default_moisture_max: 24, default_dry_price_per_kg: 9000, default_wet_price_per_kg: 6800, default_dryer_fee_per_kg: 320, standard_ref: 'FAO post-harvest guidance' },
  { crop_id: 'rye', label: 'Rye', category: 'grain', target_moisture_pct: 13.5, default_moisture_min: 18, default_moisture_max: 24, default_dry_price_per_kg: 4800, default_wet_price_per_kg: 3600, default_dryer_fee_per_kg: 300, standard_ref: 'FAO post-harvest guidance' },
  { crop_id: 'quinoa', label: 'Quinoa', category: 'grain', target_moisture_pct: 12, default_moisture_min: 16, default_moisture_max: 22, default_dry_price_per_kg: 40000, default_wet_price_per_kg: 30000, default_dryer_fee_per_kg: 350, standard_ref: 'FAO post-harvest guidance' },
  { crop_id: 'sesame', label: 'Sesame Seed (Wijen)', category: 'oilseed', target_moisture_pct: 7, default_moisture_min: 14, default_moisture_max: 20, default_dry_price_per_kg: 32000, default_wet_price_per_kg: 24000, default_dryer_fee_per_kg: 400, standard_ref: 'FAO post-harvest guidance' },
  { crop_id: 'mung_bean', label: 'Mung Bean (Kacang Hijau)', category: 'oilseed', target_moisture_pct: 12, default_moisture_min: 18, default_moisture_max: 24, default_dry_price_per_kg: 18000, default_wet_price_per_kg: 13500, default_dryer_fee_per_kg: 350, standard_ref: 'FAO post-harvest guidance' },
  { crop_id: 'chickpea', label: 'Chickpea', category: 'oilseed', target_moisture_pct: 12, default_moisture_min: 16, default_moisture_max: 22, default_dry_price_per_kg: 15000, default_wet_price_per_kg: 11500, default_dryer_fee_per_kg: 350, standard_ref: 'FAO post-harvest guidance' },
  { crop_id: 'lentil', label: 'Lentil', category: 'oilseed', target_moisture_pct: 12, default_moisture_min: 16, default_moisture_max: 22, default_dry_price_per_kg: 14000, default_wet_price_per_kg: 10800, default_dryer_fee_per_kg: 350, standard_ref: 'FAO post-harvest guidance' },
  { crop_id: 'flaxseed', label: 'Flaxseed / Linseed', category: 'oilseed', target_moisture_pct: 9, default_moisture_min: 12, default_moisture_max: 18, default_dry_price_per_kg: 11000, default_wet_price_per_kg: 8500, default_dryer_fee_per_kg: 400, standard_ref: 'FAO post-harvest guidance' },
  { crop_id: 'cashew', label: 'Raw Cashew Nut (Mete)', category: 'cash', target_moisture_pct: 9, default_moisture_min: 20, default_moisture_max: 26, default_dry_price_per_kg: 22000, default_wet_price_per_kg: 15000, default_dryer_fee_per_kg: 600, standard_ref: 'FAO post-harvest guidance' },
  { crop_id: 'tea', label: 'Tea Leaf to Made Tea (Teh)', category: 'cash', target_moisture_pct: 5, default_moisture_min: 74, default_moisture_max: 80, default_dry_price_per_kg: 30000, default_wet_price_per_kg: 3500, default_dryer_fee_per_kg: 1500, standard_ref: 'FAO post-harvest guidance' },
  { crop_id: 'tobacco', label: 'Tobacco Leaf (Tembakau)', category: 'cash', target_moisture_pct: 14, default_moisture_min: 80, default_moisture_max: 86, default_dry_price_per_kg: 45000, default_wet_price_per_kg: 5000, default_dryer_fee_per_kg: 1500, standard_ref: 'FAO post-harvest guidance' },
  { crop_id: 'cassava', label: 'Cassava Chips (Gaplek)', category: 'cash', target_moisture_pct: 13, default_moisture_min: 60, default_moisture_max: 66, default_dry_price_per_kg: 4500, default_wet_price_per_kg: 1400, default_dryer_fee_per_kg: 250, standard_ref: 'FAO post-harvest guidance' },
  { crop_id: 'palm_kernel', label: 'Palm Kernel (Inti Sawit)', category: 'cash', target_moisture_pct: 7, default_moisture_min: 18, default_moisture_max: 24, default_dry_price_per_kg: 8000, default_wet_price_per_kg: 5500, default_dryer_fee_per_kg: 350, standard_ref: 'FAO post-harvest guidance' },
  { crop_id: 'vanilla', label: 'Vanilla Beans (Vanili)', category: 'cash', target_moisture_pct: 25, default_moisture_min: 78, default_moisture_max: 84, default_dry_price_per_kg: 1200000, default_wet_price_per_kg: 220000, default_dryer_fee_per_kg: 3000, standard_ref: 'FAO post-harvest guidance' },
  { crop_id: 'nutmeg', label: 'Nutmeg (Pala)', category: 'spice', target_moisture_pct: 10, default_moisture_min: 40, default_moisture_max: 46, default_dry_price_per_kg: 110000, default_wet_price_per_kg: 50000, default_dryer_fee_per_kg: 1500, standard_ref: 'FAO post-harvest guidance' },
  { crop_id: 'cardamom', label: 'Cardamom (Kapulaga)', category: 'spice', target_moisture_pct: 10, default_moisture_min: 72, default_moisture_max: 78, default_dry_price_per_kg: 120000, default_wet_price_per_kg: 22000, default_dryer_fee_per_kg: 1500, standard_ref: 'FAO post-harvest guidance' },
  { crop_id: 'turmeric', label: 'Turmeric (Kunyit)', category: 'spice', target_moisture_pct: 10, default_moisture_min: 76, default_moisture_max: 82, default_dry_price_per_kg: 30000, default_wet_price_per_kg: 5000, default_dryer_fee_per_kg: 1200, standard_ref: 'FAO post-harvest guidance' },
  { crop_id: 'ginger', label: 'Ginger (Jahe)', category: 'spice', target_moisture_pct: 10, default_moisture_min: 80, default_moisture_max: 86, default_dry_price_per_kg: 60000, default_wet_price_per_kg: 8500, default_dryer_fee_per_kg: 1500, standard_ref: 'FAO post-harvest guidance' },
  { crop_id: 'coriander', label: 'Coriander Seed (Ketumbar)', category: 'spice', target_moisture_pct: 10, default_moisture_min: 16, default_moisture_max: 22, default_dry_price_per_kg: 28000, default_wet_price_per_kg: 20000, default_dryer_fee_per_kg: 400, standard_ref: 'FAO post-harvest guidance' },
  { crop_id: 'cinnamon', label: 'Cinnamon Bark (Kayu Manis)', category: 'spice', target_moisture_pct: 12, default_moisture_min: 50, default_moisture_max: 56, default_dry_price_per_kg: 45000, default_wet_price_per_kg: 18000, default_dryer_fee_per_kg: 1200, standard_ref: 'FAO post-harvest guidance' },
]
/** Crops whose default prices come from Indonesian references. Every other crop's price is a global benchmark converted to Rp. */
export const ID_PRICED = new Set(['corn', 'rice', 'soybean', 'coffee', 'cocoa', 'copra', 'black_pepper', 'clove', 'chili', 'nutmeg', 'vanilla', 'candlenut', 'cassava', 'palm_kernel'])
/** Modified Chung-Pfost constants (A, B, C) as given in the brief, shown in Methodology. The engine keeps its own copy. */
export const COEF: Record<string, [number, number, number]> = {
  corn: [312.3, 30.205, 19.85],
  rice: [594.61, 51.776, 21.732],
  wheat: [529.43, 50.998, 17.609],
  barley: [475.12, 148.36, 19.889],
  sorghum: [797.33, 52.238, 24.98],
  oats: [440.0, 45.0, 19.5],
  soybean: [305.327, 134.136, 19.2],
  peanut: [315.0, 32.0, 26.5],
  sunflower: [340.0, 41.0, 27.0],
  canola: [268.1, 43.5, 28.5],
  coffee: [380.0, 35.0, 18.5],
  cocoa: [260.0, 28.0, 22.0],
  copra: [290.0, 30.0, 24.0],
  black_pepper: [310.0, 32.0, 21.0],
  clove: [295.0, 30.0, 20.5],
  chili: [350.0, 34.0, 19.0],
  millet: [453.0, 35, 21],
  rye: [490.5, 45, 19],
  quinoa: [370.9, 35, 22],
  sesame: [175.4, 35, 30],
  mung_bean: [462.8, 40, 20],
  chickpea: [406.7, 40, 20],
  lentil: [490.7, 40, 21],
  flaxseed: [253.8, 35, 27],
  cashew: [228.2, 32, 24],
  tea: [156.8, 30, 18],
  tobacco: [371.2, 30, 15],
  cassava: [390.1, 35, 19],
  palm_kernel: [182.7, 30, 28],
  vanilla: [411.1, 30, 13],
  nutmeg: [247.2, 32, 22],
  cardamom: [288.5, 32, 21],
  turmeric: [290.9, 32, 20],
  ginger: [263.0, 32, 20],
  coriander: [297.9, 35, 22],
  cinnamon: [321.9, 32, 20],
}
/** Engine list first, then the brief's crops it lacks, marked pending. Offline: the local list alone. */
export function mergeCrops(engine: Crop[] | null): Crop[] {
  if (!engine) return CROPS
  const have = new Set(engine.map((c) => c.crop_id))
  const local = new Map(CROPS.map((c) => [c.crop_id, c]))
  return [...engine.map((c) => ({ ...local.get(c.crop_id), ...c, category: c.category ?? local.get(c.crop_id)?.category })), ...CROPS.filter((c) => !have.has(c.crop_id)).map((c) => ({ ...c, pending: true }))]
}
if (import.meta.env.DEV) {
  const m = mergeCrops([{ ...CROPS[0], category: undefined }])
  console.assert(m.length === CROPS.length && !m[0].pending && m[0].category === 'grain' && m[1].pending, 'mergeCrops keeps every crop and flags missing ones')
}
export const SHORT: Record<string, string> = {'corn': 'Corn', 'rice': 'Paddy', 'wheat': 'Wheat', 'barley': 'Barley', 'sorghum': 'Sorghum', 'oats': 'Oats', 'soybean': 'Soybean', 'peanut': 'Peanut', 'sunflower': 'Sunflower', 'canola': 'Canola', 'coffee': 'Coffee', 'cocoa': 'Cocoa', 'copra': 'Copra', 'black_pepper': 'Black Pepper', 'clove': 'Clove', 'chili': 'Red Chili'}
export type Category = 'grain' | 'oilseed' | 'cash' | 'spice'
export const CATEGORIES: [Category, string][] = [['grain', 'Grains'], ['oilseed', 'Oilseeds'], ['cash', 'Cash Crops'], ['spice', 'Spices']]
export const short = (c: { crop_id: string; label: string }) => SHORT[c.crop_id] ?? c.label.split(' (')[0]
export const categoryOf = (c: { crop_id: string; category?: string }) =>
  (c.category as Category) ?? (CROPS.find((x) => x.crop_id === c.crop_id)?.category as Category) ?? 'grain'
