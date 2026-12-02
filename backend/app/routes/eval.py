"""Eval routes — trigger RAGAS evaluation and retrieve results."""

import logging
from pathlib import Path

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.models.db import get_db
from app.auth import current_user

router = APIRouter(prefix="/eval", tags=["evaluation"])
logger = logging.getLogger(__name__)

class EvalStatus(BaseModel):
    status: str            # idle | running | complete | error
    message: str
    results: dict | None = None


class EvalTriggerResponse(BaseModel):
    message: str
    status: str


# In-memory state (simple for free-tier single instance)
_eval_states: dict[str, dict] = {}


def _run_eval_background(db_url: str, user: str):
    """Background task: run full RAGAS eval pipeline."""
    _eval_states[user] = {"status": "running", "message": "Evaluation in progress...", "results": None}

    try:
        import sys
        sys.path.insert(0, str(Path(__file__).parent.parent.parent.parent))

        from tests.eval.ragas_pipeline import run_full_eval
        results = run_full_eval(db_url, user)

        _eval_states[user] = {
            "status": "complete",
            "message": f"Evaluation complete — {results.get('questions_evaluated', 0)} questions evaluated",
            "results": results,
        }
        logger.info("RAGAS eval completed successfully")

    except Exception as e:
        logger.error(f"RAGAS eval failed: {e}")
        _eval_states[user] = {
            "status": "error",
            "message": f"Evaluation failed: {str(e)}",
            "results": None,
        }


@router.post("/run", response_model=EvalTriggerResponse)
def trigger_eval(background_tasks: BackgroundTasks, db: Session = Depends(get_db), user: str = Depends(current_user)):
    """Trigger a RAGAS evaluation run in the background."""
    if _eval_states.get(user, {}).get("status") == "running":
        raise HTTPException(status_code=409, detail="Evaluation already running")

    from app.config import get_settings
    settings = get_settings()

    _eval_states[user] = {"status": "running", "message": "Evaluation in progress...", "results": None}
    background_tasks.add_task(_run_eval_background, settings.database_url, user)

    return EvalTriggerResponse(
        message="Evaluation started in background. Poll /api/eval/status for results.",
        status="running",
    )


@router.get("/status", response_model=EvalStatus)
def get_eval_status(user: str = Depends(current_user)):
    """Get current evaluation status and results."""
    return EvalStatus(**_eval_states.get(user, {"status": "idle", "message": "No evaluation run yet", "results": None}))


@router.delete("/results")
def clear_results(user: str = Depends(current_user)):
    """Clear evaluation results."""
    if _eval_states.get(user, {}).get("status") == "running":
        raise HTTPException(status_code=409, detail="Cannot clear a running evaluation")
    _eval_states[user] = {"status": "idle", "message": "Results cleared", "results": None}
    return {"message": "Results cleared"}
