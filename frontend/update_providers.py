"""Add EduMind AI custom providers to ZCode config without exposing secrets."""
import json
from pathlib import Path

CONFIG_PATH = Path("C:/Users/adamh/.zcode/v2/config.json")


def make_openai_provider(name, base_url):
    return {
        "name": name,
        "kind": "openai-compatible",
        "options": {
            "apiKey": "",
            "baseURL": base_url,
            "apiKeyRequired": True,
        },
        "source": "custom",
        "models": {},
    }


def main():
    config = json.loads(CONFIG_PATH.read_text(encoding="utf-8"))
    providers = config.setdefault("provider", {})

    # EduMind Z.ai provider (General API endpoint by default).
    providers["edumind-zai"] = make_openai_provider(
        "EduMind - Z.ai General API",
        "https://api.z.ai/api/paas/v4",
    )
    providers["edumind-zai"]["models"] = {
        "GLM-5.3": {
            "limit": {"context": 1000000, "output": 128000},
            "modalities": {"input": ["text"], "output": ["text"]},
        },
        "GLM-5.3-Flash": {
            "limit": {"context": 1000000, "output": 128000},
            "modalities": {"input": ["text"], "output": ["text"]},
        },
    }

    # EduMind Ollama Cloud provider.
    providers["edumind-ollama-cloud"] = make_openai_provider(
        "EduMind - Ollama Cloud",
        "https://ollama.com/v1",
    )
    providers["edumind-ollama-cloud"]["models"] = {
        "ollama-model-placeholder": {
            "limit": {"context": 128000, "output": 16000},
            "modalities": {"input": ["text"], "output": ["text"]},
        }
    }

    CONFIG_PATH.write_text(json.dumps(config, indent=2, ensure_ascii=False), encoding="utf-8")
    print("Added edumind-zai and edumind-ollama-cloud providers with empty API keys.")


if __name__ == "__main__":
    main()
