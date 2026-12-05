"""FastAPI application: wiring, privacy middleware, startup seeding and background jobs."""

import logging
import os
import threading
import time
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse

from . import __version__, db
from .config import settings
from .core import run_scheduled_jobs, seed_institutions
from .routers import admin, directory, evidence, insights, navigator, provider, safety, survivor, ussd

logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s: %(message)s")
log = logging.getLogger("mela")
DEMO = os.environ.get("MELA_DEMO", "true").lower() == "true"


def _scheduler(stop: threading.Event) -> None:
    while not stop.wait(settings.scheduler_interval_seconds):
        try:
            stats = run_scheduled_jobs()
            if any(stats.values()):
                log.info("scheduled jobs: %s", stats)
        except Exception:
            log.exception("scheduler error")


@asynccontextmanager
async def lifespan(app: FastAPI):
    db.init_db()
    seed_institutions()
    admin.seed_admin_and_resources()
    stop = threading.Event()
    threading.Thread(target=_scheduler, args=(stop,), daemon=True).start()
    yield
    stop.set()


app = FastAPI(
    title="Mela API",
    version=__version__,
    description=(
        "Survivor-controlled GBV reporting, referral and support navigation for Ethiopia.\n\n"
        "**Privacy by design**: no accounts, no IP logging, survivor content encrypted with a key only her private "
        "token can derive, consent-scoped referrals sealed to each institution's own key, revocable at any time.\n\n"
        "Private tokens travel in the `X-Mela-Token` header or a POST body, never in URLs."
    ),
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def privacy_headers(request: Request, call_next):
    # Drop the client address so nothing downstream can log or store it.
    request.scope["client"] = ("0.0.0.0", 0)
    started = time.perf_counter()
    response = await call_next(request)
    response.headers["Cache-Control"] = "no-store"
    response.headers["Referrer-Policy"] = "no-referrer"
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Permissions-Policy"] = "geolocation=(), camera=(), microphone=()"
    response.headers["X-Response-Time-ms"] = f"{(time.perf_counter() - started) * 1000:.0f}"
    return response


API = "/api/v1"
for r in (directory.router, survivor.router, safety.router, evidence.router, navigator.router,
          provider.router, provider.sms_router, ussd.router, insights.router, admin.router):
    app.include_router(r, prefix=API)


@app.get("/", include_in_schema=False)
def root():
    return RedirectResponse("/docs")


@app.get("/health", tags=["Platform"])
def health():
    return {"status": "ok", "version": __version__, "demo_mode": DEMO}


if DEMO:
    from .routers import demo

    app.include_router(demo.router, prefix=API)
