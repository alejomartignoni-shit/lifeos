import os
from pathlib import Path
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

from backend.database import init_db
from backend.routers.checkin import router as checkin_router
from backend.routers.levels import router as levels_router
from backend.routers.streak import router as streak_router
from backend.routers.scores import router as scores_router
from backend.routers.finance import router as finance_router
from backend.routers.push import router as push_router
from backend.routers.tasks import router as tasks_router
from backend.routers.demo import router as demo_router

# Load .env
try:
    from dotenv import load_dotenv
    load_dotenv(Path(__file__).parent / ".env")
except ImportError:
    pass


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    # Start scheduler in background
    try:
        from backend.scheduler import start_scheduler
        start_scheduler()
    except Exception:
        pass
    yield


app = FastAPI(title="LifeOS API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(checkin_router)
app.include_router(levels_router)
app.include_router(streak_router)
app.include_router(scores_router)
app.include_router(finance_router)
app.include_router(push_router)
app.include_router(tasks_router)
app.include_router(demo_router)


@app.get("/api/health")
def health():
    return {"status": "ok", "version": "1.0.0"}


# Serve React frontend (must be last — static assets + SPA catch-all)
FRONTEND_DIST = Path(__file__).parent.parent / "frontend" / "dist"
if FRONTEND_DIST.exists():
    app.mount("/assets", StaticFiles(directory=str(FRONTEND_DIST / "assets")), name="assets")

    @app.get("/sw.js")
    def sw():
        return FileResponse(str(FRONTEND_DIST / "sw.js"), media_type="application/javascript")

    @app.get("/manifest.json")
    def manifest():
        return FileResponse(str(FRONTEND_DIST / "manifest.json"), media_type="application/json")

    @app.get("/icon-192.png")
    def icon192():
        return FileResponse(str(FRONTEND_DIST / "icon-192.png"), media_type="image/png")

    @app.get("/icon-512.png")
    def icon512():
        return FileResponse(str(FRONTEND_DIST / "icon-512.png"), media_type="image/png")

    @app.get("/{full_path:path}")
    def spa_fallback(full_path: str):
        return FileResponse(str(FRONTEND_DIST / "index.html"), media_type="text/html")


if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("PORT", 3002))
    uvicorn.run("backend.main:app", host="0.0.0.0", port=port, reload=False)
