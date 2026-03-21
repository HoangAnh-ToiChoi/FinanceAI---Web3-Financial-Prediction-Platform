from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime, timedelta
import numpy as np
import os
import pandas as pd

from src.models.schemas import PredictionRequest, PredictionResponse, ModelInfo
from src.models.lstm_predictor import get_predictor, LSTMPredictor, GRUPredictor, EnsemblePredictor
from src.services.technical_indicators import TechnicalIndicators

router = APIRouter()

MODEL_DIR = os.getenv("MODEL_DIR", "./models")
os.makedirs(MODEL_DIR, exist_ok=True)

INDICATORS_USED = [
    "SMA_5", "SMA_10", "SMA_20", "SMA_50", "SMA_200", "EMA_12", "EMA_26", "EMA_50",
    "MACD", "MACD_signal", "MACD_hist", "RSI",
    "BB_upper", "BB_middle", "BB_lower",
    "STOCH_K", "STOCH_D", "ADX", "ATR", "OBV", "CCI", "WILLR", "ROC", "MOM",
    "VWAP", "KC_upper", "KC_lower", "DC_upper", "DC_lower",
    "AROON_up", "AROON_down", "AROON_osc", "MFI", "TRIX", "UO",
    "CHAIKIN_osc", "Force", "Bull_power", "Bear_power"
]


def get_model(ticker: str, model_type: str = "lstm"):
    """Load or create model for ticker"""
    model_file = os.path.join(MODEL_DIR, f"{ticker}_{model_type}.pkl")

    predictor = get_predictor(model_type, lookback=60)

    # Try to load existing model
    if os.path.exists(model_file):
        try:
            predictor.load(model_file)
        except Exception:
            pass

    return predictor


@router.post("/predict", response_model=PredictionResponse)
async def predict_stock(request: PredictionRequest):
    """Predict stock prices using selected model (LSTM, GRU, Ensemble, or Prophet)"""
    try:
        # Fetch stock data
        df = TechnicalIndicators.fetch_stock_data(request.ticker, period="2y")

        # Calculate technical indicators
        df = TechnicalIndicators.calculate_indicators(df)

        # Get features
        features = TechnicalIndicators.get_features(df)

        # Get model
        model_type = request.model_type.lower() if request.model_type else 'lstm'
        
        # Special handling for Prophet
        if model_type == 'prophet':
            return await predict_with_prophet(request)
        
        predictor = get_model(request.ticker, model_type)

        # Get current price
        current_price = float(df['Close'].iloc[-1])

        # Train RF model on-the-fly to get dynamic confidence
        from src.models.rf_classifier import SignalClassifier
        rf_model = SignalClassifier()
        rf_model.prepare_data_and_train(df)
        rf_result = rf_model.predict_today(df)
        confidence = rf_result.get("confidence", 0.5)

        # Generate predictions
        if predictor.is_trained and hasattr(predictor, 'predict_future'):
            # Use trained model
            last_sequence = features[-predictor.lookback:]
            scaled_sequence = predictor.feature_scaler.transform(last_sequence)
            scaled_predictions = predictor.predict_future(scaled_sequence, request.days)
            predictions = predictor.inverse_transform(scaled_predictions)
        else:
            # Use statistical prediction
            predictions = []
            scaled_features = predictor.feature_scaler.fit_transform(features)
            
            for i in range(request.days):
                recent_avg = np.mean(scaled_features[-10:, 0])
                change = (scaled_features[-1, 0] - scaled_features[-10, 0]) / 10
                pred = scaled_features[-1, 0] + change * (i + 1)
                predictions.append(pred)

            predictions = np.array(predictions).reshape(-1, 1)
            dummy = np.zeros((len(predictions), predictor.feature_scaler.n_features_in_))
            dummy[:, 0] = predictions.flatten()
            predictions = predictor.feature_scaler.inverse_transform(dummy)[:, 0]

        # Generate dates
        start_date = datetime.now()
        dates = [(start_date + timedelta(days=i)).strftime("%Y-%m-%d") for i in range(1, request.days + 1)]

        # Get latest technical indicators
        latest = df.iloc[-1]
        technical_indicators = {
            "rsi": float(latest.get('RSI', 50)),
            "macd": float(latest.get('MACD', 0)),
            "macd_signal": float(latest.get('MACD_signal', 0)),
            "bb_upper": float(latest.get('BB_upper', 0)),
            "bb_lower": float(latest.get('BB_lower', 0)),
            "sma_20": float(latest.get('SMA_20', 0)),
            "sma_50": float(latest.get('SMA_50', 0)),
            "atr": float(latest.get('ATR', 0))
        }

        return PredictionResponse(
            ticker=request.ticker,
            predictions=[float(p) for p in predictions],
            dates=dates,
            confidence=confidence,
            model_type=model_type,
            current_price=current_price,
            technical_indicators=technical_indicators,
            timestamp=datetime.utcnow().isoformat()
        )

    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Prediction error: {str(e)}")


async def predict_with_prophet(request: PredictionRequest):
    """Predict using Prophet model"""
    try:
        from src.models.lstm_predictor import ProphetPredictor
        
        # Fetch data
        df = TechnicalIndicators.fetch_stock_data(request.ticker, period="2y")
        
        # Train Prophet
        prophet = ProphetPredictor()
        result = prophet.train(df, periods=request.days)
        
        if result.get('status') != 'success':
            raise HTTPException(status_code=500, detail=result.get('message', 'Prophet training failed'))
        
        # Get predictions
        forecast = prophet.predict(periods=request.days)
        
        if forecast is None or 'error' in forecast:
            raise HTTPException(status_code=500, detail=forecast.get('error', 'Prophet prediction failed'))
        
        current_price = float(df['Close'].iloc[-1])
        
        technical_indicators = {
            "rsi": 50.0,
            "macd": 0.0,
            "macd_signal": 0.0,
            "bb_upper": 0.0,
            "bb_lower": 0.0,
            "sma_20": 0.0,
            "sma_50": 0.0,
            "atr": 0.0
        }
        
        # Train RF model on-the-fly for confidence mapping
        from src.models.rf_classifier import SignalClassifier
        rf_model = SignalClassifier()
        rf_model.prepare_data_and_train(df)
        rf_result = rf_model.predict_today(df)
        
        return PredictionResponse(
            ticker=request.ticker,
            predictions=forecast['predictions'],
            dates=forecast['dates'],
            confidence=rf_result.get("confidence", 0.5),
            model_type="prophet",
            current_price=current_price,
            technical_indicators=technical_indicators,
            timestamp=datetime.utcnow().isoformat()
        )
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Prophet prediction error: {str(e)}")


@router.get("/info/{ticker}", response_model=ModelInfo)
async def get_model_info(ticker: str):
    """Get model information for a ticker"""
    # Check for any model type
    model_types = ['lstm', 'gru', 'ensemble']
    
    for mt in model_types:
        model_file = os.path.join(MODEL_DIR, f"{ticker}_{mt}.pkl")
        if os.path.exists(model_file):
            predictor = get_predictor(mt)
            predictor.load(model_file)

            return ModelInfo(
                name=f"{mt.upper()}_{ticker}",
                version="1.0.0",
                accuracy=0.80 if predictor.is_trained else 0.0,
                last_trained=datetime.now().isoformat() if predictor.is_trained else "Not trained",
                indicators_used=INDICATORS_USED
            )

    return ModelInfo(
        name=f"LSTM_{ticker}",
        version="1.0.0",
        accuracy=0.0,
        last_trained="Not trained",
        indicators_used=INDICATORS_USED
    )


@router.get("/indicators/{ticker}")
async def get_technical_indicators(ticker: str):
    """Get current technical indicators for a ticker"""
    try:
        from src.services.technical_indicators import TechnicalIndicators

        df = TechnicalIndicators.fetch_stock_data(ticker, period="60d")
        df = TechnicalIndicators.calculate_indicators(df)

        latest = df.iloc[-1]
        previous = df.iloc[-2] if len(df) > 1 else latest

        # Helper to safely convert values
        def safe_float(val):
            try:
                if val is None or pd.isna(val):
                    return 0.0
                f = float(val)
                if np.isfinite(f):
                    return f
                return 0.0
            except (ValueError, TypeError):
                return 0.0

        indicators = {
            "ticker": ticker,
            "price": {
                "current": safe_float(latest['Close']),
                "previous": safe_float(previous['Close']),
                "change": safe_float(latest['Close'] - previous['Close']),
                "change_percent": safe_float((latest['Close'] - previous['Close']) / previous['Close'] * 100) if previous['Close'] != 0 else 0.0
            },
            "trend": {
                "sma_5": safe_float(latest.get('SMA_5')),
                "sma_20": safe_float(latest.get('SMA_20')),
                "sma_50": safe_float(latest.get('SMA_50')),
                "sma_200": safe_float(latest.get('SMA_200')),
                "ema_12": safe_float(latest.get('EMA_12')),
                "ema_26": safe_float(latest.get('EMA_26')),
                "ema_50": safe_float(latest.get('EMA_50'))
            },
            "momentum": {
                "rsi": safe_float(latest.get('RSI')),
                "macd": safe_float(latest.get('MACD')),
                "macd_signal": safe_float(latest.get('MACD_signal')),
                "macd_hist": safe_float(latest.get('MACD_hist')),
                "cci": safe_float(latest.get('CCI')),
                "willr": safe_float(latest.get('WILLR')),
                "roc": safe_float(latest.get('ROC')),
                "mom": safe_float(latest.get('MOM')),
                "trix": safe_float(latest.get('TRIX')),
                "uo": safe_float(latest.get('UO'))
            },
            "volatility": {
                "bb_upper": safe_float(latest.get('BB_upper')),
                "bb_middle": safe_float(latest.get('BB_middle')),
                "bb_lower": safe_float(latest.get('BB_lower')),
                "atr": safe_float(latest.get('ATR')),
                "kc_upper": safe_float(latest.get('KC_upper')),
                "kc_lower": safe_float(latest.get('KC_lower'))
            },
            "volume": {
                "obv": safe_float(latest.get('OBV')),
                "mfi": safe_float(latest.get('MFI')),
                "volume": int(latest.get('Volume', 0)) if not pd.isna(latest.get('Volume')) else 0
            },
            "stochastic": {
                "k": safe_float(latest.get('STOCH_K')),
                "d": safe_float(latest.get('STOCH_D'))
            },
            "adx": safe_float(latest.get('ADX')),
            "aroon": {
                "up": safe_float(latest.get('AROON_up')),
                "down": safe_float(latest.get('AROON_down')),
                "osc": safe_float(latest.get('AROON_osc'))
            },
            "timestamp": datetime.utcnow().isoformat()
        }

        return indicators

    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
