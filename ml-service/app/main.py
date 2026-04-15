from datetime import datetime, timezone
from fastapi import FastAPI, HTTPException, Query
from app.config import settings
from app.schemas import FeedbackEvent, HealthResponse, RecommendationResponse
from app.services.recommender import HybridRecommender

app = FastAPI(title="Ecommerce Recommendation ML Service", version="1.0.0")
recommender = HybridRecommender(data_dir=settings.data_dir, retrain_threshold=settings.retrain_threshold)


@app.on_event("startup")
def startup_event() -> None:
    recommender.load()


@app.get("/health", response_model=HealthResponse)
def health() -> dict:
    return recommender.model_stats()


@app.get("/recommendations/{user_id}", response_model=RecommendationResponse)
def recommendations(user_id: str, limit: int = Query(default=settings.default_top_k, ge=1, le=50)) -> dict:
    payload = recommender.recommend(user_id=user_id, limit=limit)
    return payload


@app.get("/similar/{product_id}", response_model=RecommendationResponse)
def similar(
    product_id: str,
    user_id: str | None = Query(default=None),
    limit: int = Query(default=8, ge=1, le=30),
) -> dict:
    payload = recommender.similar(product_id=product_id, user_id=user_id, limit=limit)
    return payload


@app.get("/trending")
def trending(limit: int = Query(default=10, ge=1, le=50)) -> dict:
    return {
        "generated_at": datetime.now(timezone.utc),
        "products": recommender.get_trending(limit=limit),
    }


@app.post("/feedback")
def feedback(event: FeedbackEvent) -> dict:
    recommender.feedback(event.model_dump())
    return {"status": "accepted", "retrain_pending_events": recommender.pending_events}


@app.post("/train")
def train() -> dict:
    try:
        recommender.retrain()
        return {"status": "ok", "message": "Model retrained"}
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc
