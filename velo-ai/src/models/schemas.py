from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime


class PredictionRequest(BaseModel):
    """Request model for stock prediction"""
    ticker: str = Field(..., min_length=1, max_length=10, description="Stock ticker symbol (e.g., AAPL)")
    days: int = Field(default=30, ge=1, le=90, description="Number of days to predict")
    model_type: Optional[str] = Field(default="lstm", description="Model type: lstm, gru, or ensemble")


class PredictionResponse(BaseModel):
    """Response model for stock prediction"""
    ticker: str
    predictions: List[float]
    dates: List[str]
    confidence: float = Field(..., ge=0, le=1)
    model_type: str
    current_price: float
    technical_indicators: Optional[dict] = None
    timestamp: str


class ModelInfo(BaseModel):
    """Model information"""
    name: str
    version: str
    accuracy: float
    last_trained: str
    indicators_used: List[str]
