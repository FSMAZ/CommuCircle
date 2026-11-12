# CommuCircle Maps API

FastAPI service for the Maps Lab (`/maps-lab`).

```bash
cd services/maps-api
python -m venv .venv
# Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Proxied by Next.js at `/maps-api/*` → `http://localhost:8000/*`.
