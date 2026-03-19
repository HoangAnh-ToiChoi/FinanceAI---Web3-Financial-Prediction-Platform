from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional
import os

router = APIRouter()

MODEL_DIR = os.getenv("MODEL_DIR", "./models")


class TrainRequest(BaseModel):
    ticker: str
    epochs: Optional[int] = 50
    batch_size: Optional[int] = 32
    model_type: Optional[str] = "lstm"


class TrainResponse(BaseModel):
    status: str
    message: str
    model_path: Optional[str] = None
    metrics: Optional[dict] = None


@router.post("/train", response_model=TrainResponse)
async def train_model(request: TrainRequest):
    """Train LSTM model for a stock ticker"""
    try:
        # Import required modules
        import numpy as np
        import pandas as pd
        from datetime import datetime

        from src.services.technical_indicators import TechnicalIndicators
        from src.models.lstm_predictor import LSTMPredictor

        # Fetch and prepare data
        df = TechnicalIndicators.fetch_stock_data(request.ticker, period="5y")
        df = TechnicalIndicators.calculate_indicators(df)
        features = TechnicalIndicators.get_features(df)

        # Prepare model
        predictor = LSTMPredictor(lookback=60)
        X, y = predictor.prepare_data(features)

        # Split data
        train_size = int(len(X) * 0.8)
        X_train, X_test = X[:train_size], X[train_size:]
        y_train, y_test = y[:train_size], y[train_size:]

        # Build model
        predictor.build_model((X_train.shape[1], X_train.shape[2]))

        if predictor.model is None:
            # Return mock response if TensorFlow not available
            return TrainResponse(
                status="skipped",
                message="TensorFlow not available. Model training skipped.",
                model_path=None,
                metrics={"note": "Install tensorflow to enable model training"}
            )

        # Train
        predictor.model.fit(
            X_train, y_train,
            epochs=request.epochs,
            batch_size=request.batch_size,
            validation_split=0.1,
            verbose=1
        )

        # Evaluate
        loss, mae = predictor.model.evaluate(X_test, y_test, verbose=0)

        # Save model
        predictor.is_trained = True
        model_path = os.path.join(MODEL_DIR, f"{request.ticker}_{request.model_type}.pkl")
        predictor.save(model_path)

        return TrainResponse(
            status="success",
            message=f"Model trained successfully for {request.ticker}",
            model_path=model_path,
            metrics={
                "loss": float(loss),
                "mae": float(mae),
                "train_samples": len(X_train),
                "test_samples": len(X_test)
            }
        )

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/{ticker}")
async def delete_model(ticker: str):
    """Delete trained model for a ticker"""
    model_file = os.path.join(MODEL_DIR, f"{ticker}_lstm.pkl")

    if os.path.exists(model_file):
        os.remove(model_file)
        return {"status": "success", "message": f"Model deleted for {ticker}"}

    raise HTTPException(status_code=404, detail=f"No model found for {ticker}")


@router.get("/list")
async def list_models():
    """List all trained models"""
    if not os.path.exists(MODEL_DIR):
        return {"models": []}

    models = []
    for f in os.listdir(MODEL_DIR):
        if f.endswith('.pkl'):
            models.append({
                "filename": f,
                "ticker": f.split('_')[0],
                "type": f.split('_')[1].replace('.pkl', ''),
                "path": os.path.join(MODEL_DIR, f)
            })

    return {"models": models, "count": len(models)}
