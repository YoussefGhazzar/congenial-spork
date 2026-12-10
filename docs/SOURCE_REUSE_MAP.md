# SOURCE_REUSE_MAP.md — M0 acquisition record

Acquired 2026-12-10 (shallow clones, `--depth 50`), research directory outside the production app.

| # | Project | Repository | Cloned commit | License | Role in EduMind |
|---|---------|-----------|---------------|---------|------------------|
| A | RAGFlow | github.com/infiniflow/ragflow | `a319f41ec0d3927278466111e7844fac78810f6f` | Apache-2.0 | Academic Knowledge Engine: chunking algorithm (`internal/ingestion/component/chunker/general.go` `mergeGeneralUnits*`), hybrid retrieval patterns |
| B | kotaemon | github.com/Cinnamon/kotaemon | `9ad3e4e49aa35b8acddd235918a5d9753c1cfdf9` | Apache-2.0 | Retrieval: `VectorRetrieval.run` hybrid vector+text merge (`libs/kotaemon/kotaemon/indices/vectorindex.py`), reranking interfaces (`libs/kotaemon/kotaemon/rerankings/base.py`) |
| C | OpenTutor | github.com/zijinz456/OpenTutor | `27ddd7de89595fee0cc4a242dac2a1ae4f3fd94f` | MIT | Personal Tutor: Socratic FSM (`apps/api/services/agent/socratic_engine.py`), FSRS spaced repetition (`apps/api/services/spaced_repetition/fsrs.py`, `forgetting_forecast.py`) |
| D | DeepTutor | github.com/HKUDS/DeepTutor | `9fb92e0e84b9c5bebf684438964a3750c2a4ec5d` | Apache-2.0 | Agentic tutoring: mastery scoring (`deeptutor/learning/mastery.py`), question pipeline patterns |
| E | LAMB | github.com/Lamb-Project/lamb | `84abe48a0e0032a7bbe8547c9a712a5b1eb078e1` | GPL-3.0 (LGPL-style patterns referenced) | Teacher-managed assistants: scenario-store pattern (`backend/lamb/aac/learning_scenarios.py`) — pattern + validation logic reused, rewritten against PostgreSQL (GPL avoids direct code copying; see DECISIONS) |
| F | AI-Proctor | github.com/Nirant07/AI-Proctor | `e4520bc1353976a71f54758d3b635c2ec4cc7428` | **No license declared** (README states so) | Video Intelligence: EventTracker evidence/timestamp logic, CameraMovementDetector optical-flow detector, `detect_external_objects` person/second-presence detection adapted to recorded files |
| G | Moodle local_learning_analytics | github.com/rwthanalytics/moodle-local_learning_analytics | `82b7d4489e1c56ab81b7ee140229936f4ee061c2` | GPL-3.0+ | Supervisor Analytics: quiz grade-trend aggregation semantics (`reports/quiz_assign/classes/query_helper.php`), privacy-threshold pattern — semantics reimplemented in SQLAlchemy (GPL: no direct copying) |

## License-handling decisions (see docs/DECISIONS.md for full text)

- Apache-2.0 (RAGFlow, kotaemon, DeepTutor) and MIT (OpenTutor): direct code extraction is permitted with attribution and license-notice preservation — done for the chunker, hybrid-retrieval logic, Socratic FSM, FSRS, mastery scoring.
- GPL-3.0 (LAMB, Moodle LA): only behavioral patterns, data structures and algorithmic semantics were studied and **re-implemented**; no GPL source lines are copied into EduMind, keeping the platform non-GPL-contaminated.
- AI-Proctor: no license declared — treated as "all rights reserved" by default; the small reused units (EventTracker concept, optical-flow camera-shift detection) were **re-implemented from the published behaviour** with own code, and the project is credited in the attribution file. No verbatim copying of its source into EduMind.

## Environment verification (M0)

- Baseline before integration: backend 113 passed / 4 skipped; frontend build OK; 25/25 unit; 11/11 Playwright (after documented DB reset).
- Integration branch `feat/reuse-integration` created; rollback tag `rollback-pre-integration` (commit `0eb88b9`).
- Local capabilities: OpenCV (headless) 4.13, NumPy, Pillow, pypdf available for ingestion + video analysis.
