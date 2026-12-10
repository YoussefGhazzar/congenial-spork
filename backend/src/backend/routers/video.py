"""Video Intelligence API (M4): upload, jobs, evidence timeline, promotion.

Access: teacher/admin only. Every detection is an indicator for human
review — no automatic verdict, no identity, no biometrics.
"""
import uuid
from typing import Optional

from fastapi import APIRouter, Depends, File, HTTPException, Query, Request, UploadFile, status
from sqlalchemy.orm import Session

from backend.auth import require_teacher
from backend.db import get_db
from backend.models import User
from backend.video import video_service

router = APIRouter(prefix="/proctoring/video", tags=["Video Intelligence"])


def _video_error(exc) -> HTTPException:
    code = exc.code
    if isinstance(exc.details, dict) and exc.details.get("code"):
        nested = exc.details.get("code")
        if nested not in (None,):
            code = nested
    return HTTPException(
        status_code=exc.status_code,
        detail={"code": code, "message": exc.message, "details": exc.details},
    )


@router.post("/sessions/{session_id}/videos", status_code=status.HTTP_201_CREATED)
async def upload_video(
    session_id: uuid.UUID,
    request: Request,
    file: UploadFile = File(...),
    current_user: User = Depends(require_teacher),
    db: Session = Depends(get_db),
):
    """Upload a recorded exam video for an existing proctoring session."""
    content = await file.read()
    try:
        asset = video_service.create_video_asset(
            db, current_user, session_id, file.filename or "video.mp4", content
        )
    except video_service.VideoError as exc:
        raise _video_error(exc) from exc

    # inline analysis for small files keeps the demo self-contained; the
    # queued-job path exists for long videos (worker below).
    video_service.process_pending_videos(db, limit=1)
    db.refresh(asset)
    return {
        "id": str(asset.id),
        "session_id": str(asset.session_id),
        "status": asset.status,
        "duration_seconds": asset.duration_seconds,
        "file_size_bytes": asset.file_size_bytes,
        "evidence": video_service.list_video_evidence(db, asset.id),
    }


@router.get("/videos")
async def list_videos(
    session_id: Optional[uuid.UUID] = Query(None),
    current_user: User = Depends(require_teacher),
    db: Session = Depends(get_db),
):
    """List uploaded video assets with their processing status."""
    return {
        "assets": video_service.list_assets(db, session_id),
    }


@router.get("/videos/{video_id}/evidence")
async def video_evidence(
    video_id: uuid.UUID,
    current_user: User = Depends(require_teacher),
    db: Session = Depends(get_db),
):
    """Timeline of detected indicators for one video (with snapshots)."""
    try:
        return {"evidence": video_service.list_video_evidence(db, video_id)}
    except video_service.VideoError as exc:
        raise _video_error(exc) from exc


@router.post("/evidence/{evidence_id}/promote")
async def promote_evidence(
    request: Request,
    evidence_id: uuid.UUID,
    current_user: User = Depends(require_teacher),
    db: Session = Depends(get_db),
):
    """Promote a detection into a pending incident for human review."""
    try:
        evidence = video_service.promote_evidence_to_incident(
            db, current_user, evidence_id
        )
    except video_service.VideoError as exc:
        raise _video_error(exc) from exc
    return {
        "evidence_id": str(evidence.id),
        "incident_id": str(evidence.incident_id),
        "status": "pending",
        "note": (
            "Indicateur créé en attente de décision humaine — jamais de verdict automatique."
        ),
    }


@router.post("/worker/run")
async def run_video_worker(
    request: Request,
    limit: int = Query(5, ge=1, le=20),
    current_user: User = Depends(require_teacher),
    db: Session = Depends(get_db),
):
    """Run queued video analysis jobs (async processing entry point)."""
    processed = video_service.process_pending_videos(db, limit=limit)
    return {"processed": processed}
