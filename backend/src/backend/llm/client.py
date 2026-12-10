"""Unified LLM client with provider switch and deterministic offline fallback."""
import time
from typing import Any, Optional

import httpx

from backend.llm.cache import response_cache
from backend.llm.config import llm_config
from backend.llm.fallback import fallback_llm


class LLMClient:
    """Call Z.ai, Ollama Cloud, or the offline fallback.

    Every call is timed and optionally cached. Cloud calls use OpenAI-compatible
    chat-completions endpoints. Offline mode is default and needs no API key.
    """

    def __init__(self, mode: Optional[str] = None):
        self.mode = (mode or llm_config.mode).lower()
        self.timeout = httpx.Timeout(30.0, connect=5.0)

    def generate(
        self,
        prompt: str,
        schema_hint: Optional[str] = None,
        temperature: float = 0.0,
        max_tokens: int = 1024,
        use_cache: bool = True,
    ) -> dict[str, Any]:
        if use_cache:
            cached = response_cache.get(prompt, self.mode, schema_hint)
            if cached is not None:
                cached["cached"] = True
                return cached

        start = time.perf_counter()
        try:
            if self.mode == "offline":
                result = fallback_llm.generate(prompt, schema_hint)
            elif self.mode == "zai":
                result = self._call_provider(
                    base_url=llm_config.zai_base_url,
                    api_key=llm_config.zai_api_key,
                    prompt=prompt,
                    temperature=temperature,
                    max_tokens=max_tokens,
                )
            elif self.mode == "ollama":
                result = self._call_provider(
                    base_url=llm_config.ollama_cloud_base_url,
                    api_key=llm_config.ollama_cloud_api_key,
                    prompt=prompt,
                    temperature=temperature,
                    max_tokens=max_tokens,
                )
            else:
                result = fallback_llm.generate(prompt, schema_hint)
                result["mode_warning"] = f"Unknown mode '{self.mode}', using offline fallback."
        except Exception as exc:
            result = fallback_llm.generate(prompt, schema_hint)
            result["provider_error"] = str(exc)

        duration_ms = round((time.perf_counter() - start) * 1000, 2)
        result["latency_ms"] = duration_ms
        result["provider"] = self.mode

        if use_cache:
            response_cache.set(prompt, self.mode, schema_hint, result)

        return result

    def _call_provider(
        self,
        base_url: str,
        api_key: str,
        prompt: str,
        temperature: float,
        max_tokens: int,
    ) -> dict[str, Any]:
        if not api_key:
            raise RuntimeError(f"API key missing for provider {self.mode}")

        headers = {
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
        }
        payload = {
            "model": "default",
            "messages": [{"role": "user", "content": prompt}],
            "temperature": temperature,
            "max_tokens": max_tokens,
        }
        with httpx.Client(timeout=self.timeout) as client:
            response = client.post(
                f"{base_url.rstrip('/')}/chat/completions",
                headers=headers,
                json=payload,
            )
            response.raise_for_status()
            data = response.json()

        content = (
            data.get("choices", [{}])[0]
            .get("message", {})
            .get("content", "")
        )
        return {
            "content": content,
            "raw_response": data,
            "provider": self.mode,
        }


# Module-level convenience instance
llm_client = LLMClient()
