# Tanora

Run from the repository root in PowerShell on this machine.

```powershell
.\engine\.venv\env\Scripts\uvicorn.exe engine.main:app --reload --port 8000
```

Open [API docs](http://localhost:8000/docs). Use GET /api/crops for the five crop IDs and their editable defaults. GET /api/presets supplies two offline examples. Copy coop_demo_preset into POST /api/triage/coop or try the following in POST /api/triage/batch.

```json
{"crop_id":"corn","lat":-7.03,"lon":110.92,"location_name":"Grobogan","start_date":"2025-06-01","wet_weight_kg":1000}
```

For the Tuban example use -6.90, 112.06 and 2024-09-17 together. Both windows work with every crop. Omitted batch moisture bounds and prices use the selected crop defaults. Keep the farmer-specific moisture bounds in each co-op batch. Use Ctrl+C to stop.

On a new computer with Python 3.12, run these before starting the server.

```powershell
python -m venv engine/.venv/env
.\engine\.venv\env\Scripts\python.exe -m pip install -r engine/requirements.txt
```

Run the offline tests or refresh both windows online.

```powershell
.\engine\.venv\env\Scripts\pytest.exe engine/tests/test_drygate.py -v
.\engine\.venv\env\Scripts\python.exe -m engine.scripts.fetch_cache
```

See the [algorithm appendix](../docs/ALGORITHM_JUSTIFICATION.md) for the pricing assumptions, drying model and limitations.
