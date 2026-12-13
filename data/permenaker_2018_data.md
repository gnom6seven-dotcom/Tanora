{
  "regulation": "Permenaker No. 5 Tahun 2018 (Lampiran — NAB Iklim Kerja ISBB)",
  "notes": "Thresholds in degrees Celsius (WBGT/ISBB). Null means work allocation is not permitted at any WBGT for that intensity.",
  "bands": [
    {
      "label": "75%–100% Work",
      "max_allowed_work_pct": 100,
      "work_minutes": 60,
      "rest_minutes": 0,
      "max_wbgt_c": {
        "light": 31.0,
        "moderate": 28.0,
        "heavy": null,
        "very_heavy": null
      }
    },
    {
      "label": "50%–75% Work",
      "max_allowed_work_pct": 75,
      "work_minutes": 45,
      "rest_minutes": 15,
      "max_wbgt_c": {
        "light": 31.0,
        "moderate": 29.0,
        "heavy": 27.5,
        "very_heavy": null
      }
    },
    {
      "label": "25%–50% Work",
      "max_allowed_work_pct": 50,
      "work_minutes": 30,
      "rest_minutes": 30,
      "max_wbgt_c": {
        "light": 32.0,
        "moderate": 30.0,
        "heavy": 29.0,
        "very_heavy": 28.0
      }
    },
    {
      "label": "0%–25% Work",
      "max_allowed_work_pct": 25,
      "work_minutes": 15,
      "rest_minutes": 45,
      "max_wbgt_c": {
        "light": 32.5,
        "moderate": 31.5,
        "heavy": 30.5,
        "very_heavy": 30.0
      }
    }
  ],
  "acclimatization_caps_pct": {
    "source": "CDC/NIOSH Acclimatization Guidelines (real task intensity, duration-capped -> shade/rest)",
    "new_hire": { "1": 20, "2": 40, "3": 60, "4": 80, "5": 100 },
    "returning": { "1": 50, "2": 60, "3": 80, "4": 100 }
  }
}