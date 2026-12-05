"""Runtime settings, read from environment variables (see .env.example)."""

import os
import secrets
from dataclasses import dataclass, field
from functools import cached_property
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parents[2]


def _load_dotenv(path: Path) -> None:
    """Read backend/.env (git-ignored) into the environment. Real environment variables win."""
    if not path.exists():
        return
    for line in path.read_text().splitlines():
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            key, value = line.split("=", 1)
            os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))


_load_dotenv(BASE_DIR / ".env")


def _env(name: str, default: str) -> str:
    return os.environ.get(name, default)


def _load_or_create_pepper(path: Path) -> bytes:
    """Server-side secret mixed into every token hash. Generated once, kept on disk."""
    path.parent.mkdir(parents=True, exist_ok=True)
    if path.exists():
        return bytes.fromhex(path.read_text().strip())
    value = secrets.token_bytes(32)
    path.write_text(value.hex())
    path.chmod(0o600)
    return value


@dataclass
class Settings:
    host: str = _env("MELA_HOST", "0.0.0.0")
    port: int = int(_env("MELA_PORT", "8000"))
    data_dir: Path = Path(_env("MELA_DATA_DIR", str(BASE_DIR / "var")))
    cors_origins: list[str] = field(
        default_factory=lambda: [o.strip() for o in _env("MELA_CORS_ORIGINS", "http://localhost:3000").split(",") if o.strip()]
    )
    # Minutes before an unacknowledged referral is flagged overdue (default 48h).
    referral_sla_minutes: int = int(_env("MELA_REFERRAL_SLA_MINUTES", str(48 * 60)))
    # Days before an untouched case is purged automatically.
    retention_days: int = int(_env("MELA_RETENTION_DAYS", "180"))
    # Smallest group size published in insights; smaller cells are suppressed.
    k_anonymity: int = int(_env("MELA_K_ANONYMITY", "5"))
    scheduler_interval_seconds: int = int(_env("MELA_SCHEDULER_INTERVAL", "30"))
    ai_model: str = _env("MELA_AI_MODEL", "claude-opus-5-5")
    ai_enabled: bool = _env("MELA_AI_ENABLED", "true").lower() == "true"
    # Groq (OpenAI-compatible API): used when no Anthropic key is configured.
    groq_api_key: str = _env("GROQ_API_KEY", "")
    groq_model: str = _env("MELA_GROQ_MODEL", "openai/gpt-oss-120b")
    max_upload_mb: int = int(_env("MELA_MAX_UPLOAD_MB", "25"))
    sms_provider: str = _env("MELA_SMS_PROVIDER", "log")  # "log" or "africastalking"
    at_username: str = _env("AT_USERNAME", "sandbox")
    at_api_key: str = _env("AT_API_KEY", "")

    @property
    def db_path(self) -> Path:
        return self.data_dir / "mela.db"

    @property
    def evidence_dir(self) -> Path:
        return self.data_dir / "evidence"

    @property
    def demo_keys_dir(self) -> Path:
        return self.data_dir / "demo_institution_keys"

    @cached_property
    def pepper(self) -> bytes:
        return _load_or_create_pepper(self.data_dir / "pepper.key")


settings = Settings()
