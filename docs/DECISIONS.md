# DECISIONS.md

## Recorded technical decisions

### 1. Baseline repository initialization
- **Decision**: Initialize a minimal baseline repository in the workspace because no existing project code was found.
- **Reason**: The mission requires a working environment and shared baseline. Without code, environment validation (build, run, test) could not be performed.
- **Scope**: Skeleton only; no feature implementation beyond welcome and health endpoints.

### 2. PostgreSQL via Docker
- **Decision**: Run PostgreSQL 15 in a Docker container rather than installing a system service.
- **Reason**: Keeps the development environment isolated and reproducible across the three team machines without changing system configuration.
- **Trade-off**: Requires Docker Desktop to be running.

### 3. Tailwind CSS for styling
- **Decision**: Use Tailwind CSS as the single styling approach in Angular.
- **Reason**: Rapid, consistent UI composition without writing custom CSS; aligns with the hackathon plan.
- **Consequence**: Team must avoid custom CSS except in `styles.scss`.

### 4. Skills as workspace-scoped custom instructions
- **Decision**: Create all eight required Skills as custom `SKILL.md` files under `.zcode/skills/` instead of searching for external packages.
- **Reason**: None of the exact skill names existed in trusted sources, and the project needs precise, domain-specific instructions.

### 5. MCP servers as workspace-scoped stdio servers
- **Decision**: Configure all five MCP servers in `.zcode/config.json` using `cmd /c npx -y ...` for npm-based packages and `uvx` for the Git server.
- **Reason**: Windows requires `cmd /c` wrapper to resolve `npx`; workspace scope keeps the configuration versioned with the project.

### 6. AI providers kept separately configurable
- **Decision**: Add distinct `edumind-zai` and `edumind-ollama-cloud` OpenAI-compatible providers with empty API keys.
- **Reason**: The user must supply real keys and model IDs; the setup must not silently substitute one provider for the other.

### 7. No facial/biometric proctoring
- **Decision**: Proctoring will use only non-biometric indicators and require human review.
- **Reason**: Ethical guardrails required by the project brief and hackathon evaluation criteria.

## How to add a decision

When a new technical choice is made, append an entry with:

- Decision
- Reason
- Scope / consequence
- Date and author (optional)
