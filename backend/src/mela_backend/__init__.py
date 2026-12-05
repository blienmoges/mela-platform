"""Mela backend: survivor-controlled GBV reporting, referral and support navigation."""

__version__ = "0.1.0"


def main() -> None:
    import uvicorn

    from .config import settings

    # access_log=False: Mela never writes client IPs or request lines to logs.
    uvicorn.run("mela_backend.main:app", host=settings.host, port=settings.port, access_log=False)
