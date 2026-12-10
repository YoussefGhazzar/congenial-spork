# OPEN_SOURCE_ATTRIBUTIONS.md

EduMind AI integrates code and behavioural patterns from the following approved
open-source projects. Full provenance (clone commits, file paths, adaptations)
is recorded in `docs/SOURCE_REUSE_MAP.md`.

## Direct code extraction (permissive licenses)

### RAGFlow — Apache License 2.0
- Source: github.com/infiniflow/ragflow @ a319f41ec0d3927278466111e7844fac78810f6f
- Extracted: `internal/ingestion/component/chunker/general.go` —
  `mergeGeneralUnitsWithSources` / `mergeGeneralChunk` (Go) →
  `backend/src/backend/knowledge/rag_chunker.py` (Python port).
- Modifications: Pydantic-style dataclass, page-provenance tracking added,
  tokenizeStr approximated by a regex token counter. Algorithm semantics
  (threshold = target·(100−overlap)/100, oversized pass-through, join+count
  merge) preserved.
- License: © InfiniFlow Authors. Apache-2.0. Full text: apache.org/licenses/LICENSE-2.0

### kotaemon — Apache License 2.0
- Source: github.com/Cinnamon/kotaemon @ 9ad3e4e49aa35b8acddd235918a5d9753c1cfdf9
- Extracted: `libs/kotaemon/kotaemon/indices/vectorindex.py` —
  `VectorRetrieval.run("hybrid")` (parallel vector+text channels, merged
  result) → `backend/src/backend/knowledge/retrieval.py`.
- Modifications: vector store replaced by PG15 `DOUBLE PRECISION[]` columns
  with Python cosine similarity; doc-store full-text replaced by BM25 over the
  same candidates; RRF fusion added for stable hybrid ordering; both channels
  are course-scoped for access control.
- License: © Cinnamon. Apache-2.0.

### OpenTutor — MIT License
- Source: github.com/zijinz456/OpenTutor @ 27ddd7de89595fee0cc4a242dac2a1ae4f3fd94f
- Extracted 1: `apps/api/services/agent/socratic_engine.py` →
  `backend/src/backend/tutoring/socratic_engine.py`. FSM states, transition
  table, directives, scaffold escape hatch and initial-state heuristics kept
  (directives translated to French); persistence moved from agent_kv to the
  `tutor_conversations.socratic_state` column; quality classifier replaced by
  a deterministic keyword scorer (offline-first).
- Extracted 2: `apps/api/services/spaced_repetition/fsrs.py` (FSRS-5/6) →
  `backend/src/backend/tutoring/fsrs.py`. Formulas, parameters, card lifecycle,
  forgetting cost and session urgency kept; `libs.datetime_utils` replaced by a
  local helper.
- License: © 2026 Zijin Zhang. MIT.
  FSRS itself derives from open-spaced-repetition (FSRS-4.5/5/6).

### DeepTutor — Apache License 2.0
- Source: github.com/HKUDS/DeepTutor @ 9fb92e0e84b9c5bebf684438964a3750c2a4ec5d
- Extracted: `deeptutor/learning/mastery.py` →
  `backend/src/backend/tutoring/mastery.py`. Recency weights, confidence cap
  and `compute_mastery` semantics preserved verbatim.
- License: © DeepTutor Authors (HKUDS). Apache-2.0.

## Behavioural re-implementation (no source lines copied)

### AI-Proctor — no license declared
- Source: github.com/Nirant07/AI-Proctor @ e4520bc1353976a71f54758d3b635c2ec4cc7428
- Its README states the repository does not declare a project-level open-source
  license. Therefore **no source code was copied**. The published behaviour of
  `CameraMovementDetector.update` (optical-flow global shift) and
  `EventTracker.start` (timestamped evidence snapshot) was re-implemented with
  original code in `backend/src/backend/video/detectors.py`, and adapted to
  recorded files (never live streams). The project is credited here for the
  behavioural reference.

### LAMB — GPL-3.0
- Source: github.com/Lamb-Project/lamb @ 84abe48a0e0032a7bbe8547c9a712a5b1eb078e1
- Studied: `backend/lamb/aac/learning_scenarios.py` (ScenarioStore: owner-scoped
  scenarios with validation, revision, default, archived flag). To keep EduMind
  free of GPL obligations **no GPL code was copied**; the assistant-management
  semantics (teacher-owned configuration, field validation, active/archived,
  course-scoped uniqueness) were re-implemented against PostgreSQL in
  `backend/src/backend/tutoring/assistants.py`.

### Moodle local_learning_analytics — GPL-3.0+
- Source: github.com/rwthanalytics/moodle-local_learning_analytics @
  82b7d4489e1c56ab81b7ee140229936f4ee061c2
- Studied: `reports/quiz_assign/classes/query_helper.php` (average/first-try
  grade aggregation), privacy-threshold pattern, participation semantics.
  Re-implemented in SQLAlchemy in `backend/src/backend/analytics/service.py`
  (no PHP copied), keeping EduMind GPL-free.

## New runtime dependencies added
- `numpy` (vector math), `pypdf` (PDF extraction), `reportlab` (test PDF
  fixtures), `opencv-python-headless` (recorded-video analysis),
  `python-multipart` (file uploads). All permissively licensed
  (BSD/MIT/Apache).
