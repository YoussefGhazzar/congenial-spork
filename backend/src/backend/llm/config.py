"""LLM configuration loaded from the central Settings object."""
from backend.config import settings


class LLMConfig:
    """Resolved LLM configuration."""

    def __init__(self):
        self.mode = settings.llm_mode.lower()
        self.zai_api_key = settings.zai_api_key
        self.zai_base_url = settings.zai_base_url
        self.ollama_api_key = settings.ollama_cloud_api_key
        self.ollama_base_url = settings.ollama_cloud_base_url

    def is_offline(self) -> bool:
        return self.mode == "offline"

    def is_zai(self) -> bool:
        return self.mode == "zai"

    def is_ollama(self) -> bool:
        return self.mode == "ollama"

    @property
    def provider_name(self) -> str:
        return self.mode


llm_config = LLMConfig()
