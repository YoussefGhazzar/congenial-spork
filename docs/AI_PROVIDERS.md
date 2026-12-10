# AI_PROVIDERS.md

## Providers

EduMind AI uses two separate, configurable AI providers:

1. **Z.ai** — primary coding agent provider.
2. **Ollama Cloud** — additional model provider via OpenAI-compatible endpoint.

Both are configured in `C:\Users\adamh\.zcode\v2\config.json` under the `provider` key. The project itself reads provider settings from environment variables / `.env`.

## Z.ai

### Configuration

- **Provider ID in ZCode**: `edumind-zai`
- **Kind**: `openai-compatible`
- **Endpoints**:
  - General API: `https://api.z.ai/api/paas/v4`
  - Coding Plan: `https://api.z.ai/api/coding/paas/v4`
- **Configured endpoint** (General API default): `https://api.z.ai/api/paas/v4`
- **API key location**: `backend/.env` as `ZAI_API_KEY`

### How to set the correct endpoint

1. Open `C:\Users\adamh\.zcode\v2\config.json`.
2. Find the `edumind-zai` provider entry.
3. Set `options.baseURL` to the endpoint matching your subscription.
4. Paste your API key into `options.apiKey` (not committed).
5. Optionally set `defaultProvider` to `edumind-zai` in the same file.

### Models

The provider is pre-populated with:

- `GLM-5.3`
- `GLM-5.3-Flash`

If your subscription lists different model IDs, update the `models` map accordingly.

## Ollama Cloud

### Configuration

- **Provider ID in ZCode**: `edumind-ollama-cloud`
- **Kind**: `openai-compatible`
- **Endpoint**: `https://ollama.com/v1`
- **API key location**: `backend/.env` as `OLLAMA_CLOUD_API_KEY`

### Model ID

You must replace the placeholder `ollama-model-placeholder` in `edumind-ollama-cloud.models` with the exact model ID from your Ollama Cloud account (for example, `llama3.2`, `qwen2.5`, etc.).

## Backend `.env` template

```dotenv
ZAI_API_KEY=your-zai-key-here
ZAI_BASE_URL=https://api.z.ai/api/paas/v4

OLLAMA_CLOUD_API_KEY=your-ollama-key-here
OLLAMA_CLOUD_BASE_URL=https://ollama.com/v1
```

## Security rules

- Never commit API keys to Git.
- Never print keys in logs, screenshots, or shared configuration.
- Keep keys in `.env` only.
- Use the `security-secrets` Skill before every commit.

## Testing the providers

After entering keys:

1. Restart ZCode so provider changes are loaded.
2. Run a simple chat request in the ZCode client.
3. Verify the backend can call both providers with `uv run pytest` after implementing the `LLMClient` adapter.
