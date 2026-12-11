"""Application settings loaded from environment variables."""
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """EduMind AI backend configuration."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    # Database
    database_url: str = "postgresql+psycopg://edumind:edumind@localhost:5432/edumind"

    # Security
    secret_key: str = "change-me-in-production"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 480  # 8 hours per spec

    # AI providers
    llm_mode: str = "offline"  # "local", "zai", "ollama", or "offline"
    zai_api_key: str = ""
    zai_base_url: str = "https://api.z.ai/api/paas/v4"
    zai_model: str = "GLM-5.3"

    # Ollama running on the local machine (native /api/chat, no API key).
    ollama_base_url: str = "http://localhost:11434"
    ollama_model: str = "qwen3.5:4b"
    ollama_timeout_seconds: float = 120.0
    ollama_temperature: float = 0.3
    ollama_context_window: int = 4096

    # Ollama Cloud (hosted, OpenAI-compatible endpoint).
    ollama_cloud_api_key: str = ""
    ollama_cloud_base_url: str = "https://ollama.com/v1"
    # Model identifier verified against GET {OLLAMA_CLOUD_BASE_URL}/models.
    ollama_cloud_model: str = "glm-5.3-flash"

    # Cost ceilings (AC-I4: latency and cost of every model call are measured)
    zai_price_per_mtok_usd: float = 0.50
    ollama_price_per_mtok_usd: float = 0.0
    llm_max_latency_ms: int = 15000
    llm_max_tokens: int = 4096

    # Demo / debug
    environment: str = "development"


settings = Settings()
