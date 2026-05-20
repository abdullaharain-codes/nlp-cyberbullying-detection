"""
CyberGuard AI — Analysis Routes
Place at: backend/app/api/routes/analysis.py

Endpoint:
  POST /analysis/analyze  — run ML inference on submitted text
"""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import get_db, get_current_active_user
from app.models.user import User
from app.models.detection import Detection
from app.schemas.analysis import AnalysisRequest, AnalysisResponse

router = APIRouter()


@router.post(
    "/analyze",
    response_model=AnalysisResponse,
    summary="Analyze text for cyberbullying / hate speech",
)
def analyze(
    req: AnalysisRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    # ── Run ML inference ──────────────────────────────────────────────────────
    try:
        from ml.src.predict import predict
        result_dict = predict(
            text=req.text,
            use_distilbert=(req.model_preference != "ensemble"),
        )
        # Map the predict() output to expected format
        result = {
            "label": result_dict["final_label_name"],
            "confidence": result_dict["final_confidence"],
            "model_used": req.model_preference or "distilbert",
            "token_scores": [
                {"token": tw["token"], "score": tw["weight"]}
                for tw in result_dict.get("token_weights", [])
            ],
            "distilbert_confidence": result_dict["primary"].get("confidence"),
            "ensemble_confidence": result_dict["ensemble"].get("confidence"),
            "language": "en",
        }
    except ImportError:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="ML models not available. Make sure predict.py and ml/models/ are in place.",
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Inference error: {str(e)}",
        )

    # ── Persist to DB ─────────────────────────────────────────────────────────
    preview = req.text[:200].strip()

    detection = Detection(
        user_id=current_user.id,
        text=req.text,
        text_preview=preview,
        label=result.get("label", "Unknown"),
        confidence=result.get("confidence", 0.0),
        model_used=result.get("model_used", req.model_preference or "distilbert"),
        token_scores=result.get("token_scores"),
        distilbert_confidence=result.get("distilbert_confidence"),
        ensemble_confidence=result.get("ensemble_confidence"),
        language=result.get("language", "en"),
    )
    db.add(detection)
    db.commit()
    db.refresh(detection)

    return AnalysisResponse(
        id=detection.id,
        label=detection.label,
        confidence=detection.confidence,
        model_used=detection.model_used,
        text_preview=detection.text_preview,
        token_scores=result.get("token_scores"),
        distilbert_confidence=detection.distilbert_confidence,
        ensemble_confidence=detection.ensemble_confidence,
        language=detection.language,
        created_at=detection.created_at,
    )