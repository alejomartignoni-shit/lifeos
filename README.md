# LifeOS — Life Metrics Tracker

PWA móvil-first gamificada tipo Duolingo para tracking de hábitos, tareas y finanzas.

## Stack
- **Backend**: FastAPI + SQLite, puerto 3002
- **Frontend**: React + Vite (PWA)
- **Gamificación**: Streak diario + niveles por dominio + score compuesto

## Setup inicial

```bash
# 1. Instalar dependencias Python
cd C:\Users\Alejo\lifeos
pip install -r requirements.txt

# 2. Generar VAPID keys (push notifications)
python backend/generate_vapid.py

# 3. Build del frontend
cd frontend
npm install
npm run build
cd ..

# 4. Iniciar con PM2
pm2 start ecosystem.config.js
pm2 save
```

## Acceso mobile via ngrok

El backend corre en puerto **3002**. Para acceder desde el celular:

```bash
# Opción 1: Cambiar ngrok existente (PM2 id=7) al puerto 3002
pm2 stop ngrok
ngrok http 3002

# Opción 2: Agregar nuevo proceso ngrok en PM2
pm2 start "ngrok http 3002" --name "lifeos-ngrok"
pm2 save
```

El dashboard de trading sigue en puerto 3000 con el ngrok original.

## Endpoints principales

| Endpoint | Método | Descripción |
|---------|--------|-------------|
| `/api/health` | GET | Health check |
| `/api/checkin` | POST | Enviar check-in diario |
| `/api/checkin/today` | GET | Check-in de hoy |
| `/api/streak` | GET | Racha actual |
| `/api/levels` | GET | Niveles por dominio |
| `/api/scores/weekly` | GET | Score semanal |
| `/api/scores/annual?year=2026` | GET | Heatmap anual |
| `/api/finance/summary?month=2026-06` | GET | Resumen financiero |
| `/api/push/subscribe` | POST | Suscribir push notifications |

## Estructura

```
lifeos/
├── backend/
│   ├── main.py          # FastAPI app entry point
│   ├── database.py      # SQLite schema + init
│   ├── models.py        # Pydantic models
│   ├── scoring.py       # Score calculation engine
│   ├── scheduler.py     # APScheduler push diaria
│   ├── generate_vapid.py # Genera VAPID keys
│   ├── routers/
│   │   ├── checkin.py
│   │   ├── levels.py
│   │   ├── streak.py
│   │   ├── scores.py
│   │   ├── finance.py
│   │   ├── push.py
│   │   └── tasks.py
│   ├── .env             # VAPID keys (no commitear)
│   └── lifeos.db        # SQLite database
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── api.js
│   │   ├── theme.js
│   │   ├── pages/
│   │   │   ├── Home.jsx
│   │   │   ├── CheckIn.jsx
│   │   │   ├── Finance.jsx
│   │   │   └── Annual.jsx
│   │   └── components/
│   │       ├── DomainRadar.jsx
│   │       ├── TrendLine.jsx
│   │       ├── HeatmapYear.jsx
│   │       ├── StreakBadge.jsx
│   │       └── DomainCard.jsx
│   ├── public/
│   │   ├── manifest.json
│   │   ├── sw.js
│   │   ├── icon-192.png
│   │   └── icon-512.png
│   └── dist/            # Built frontend (servido por FastAPI)
├── ecosystem.config.js  # PM2 config
├── requirements.txt
└── prd.json
```
