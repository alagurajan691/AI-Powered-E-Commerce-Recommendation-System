from datetime import datetime
from pydantic import BaseModel, Field


class FeedbackEvent(BaseModel):
    user_id: str
    product_id: str
    action_type: str = Field(pattern="^(view|click|add_to_cart|purchase)$")
    timestamp: datetime | None = None
    product: dict | None = None


class RecommendationItem(BaseModel):
    product_id: str
    score: float
    source: str
    reason: str


class RecommendationResponse(BaseModel):
    strategy: str
    generated_at: datetime
    recommendations: list[RecommendationItem]


class HealthResponse(BaseModel):
    status: str
    strategy: str
    users: int
    products: int
    interactions: int
