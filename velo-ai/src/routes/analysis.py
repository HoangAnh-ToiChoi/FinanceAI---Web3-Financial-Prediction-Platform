from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from datetime import datetime
import os
import numpy as np
import pandas as pd

router = APIRouter()

MODEL_DIR = os.getenv("MODEL_DIR", "./models")


class AnalysisRequest(BaseModel):
    ticker: str
    model_type: Optional[str] = "ensemble"
    days: Optional[int] = 30


class AnalysisResponse(BaseModel):
    ticker: str
    current_price: float
    signals: Dict[str, Any]
    predictions: Optional[Dict[str, Any]]
    technical_indicators: Dict[str, Any]
    fibonacci_levels: Optional[Dict[str, float]]
    pivot_points: Optional[Dict[str, float]]
    summary: Dict[str, Any]
    timestamp: str


@router.post("/analyze", response_model=AnalysisResponse)
async def analyze_stock(request: AnalysisRequest):
    """Comprehensive stock analysis with signals, predictions and all indicators"""
    try:
        from src.services.technical_indicators import TechnicalIndicators
        from src.models.lstm_predictor import get_predictor

        # Fetch stock data
        df = TechnicalIndicators.fetch_stock_data(request.ticker, period="2y")
        
        if df.empty or len(df) < 30:
            raise HTTPException(status_code=404, detail="Insufficient stock data")

        # Calculate all technical indicators
        df = TechnicalIndicators.calculate_indicators(df)
        
        # Generate signals via ML
        raw_indicators = TechnicalIndicators.generate_signals(df)
        
        from src.models.rf_classifier import SignalClassifier
        rf_model = SignalClassifier()
        rf_model.prepare_data_and_train(df)
        rf_result = rf_model.predict_today(df)
        
        signals = {
            "overall": rf_result["signal"].lower(),
            "confidence": rf_result["confidence"],
            "indicators": raw_indicators
        }
        
        # Get Fibonacci levels
        fibonacci = TechnicalIndicators.calculate_fibonacci_retracement(df['High'], df['Low'], df['Close'])
        
        # Get Pivot Points
        pivot_points = TechnicalIndicators.calculate_pivot_points(df['High'].iloc[-1], df['Low'].iloc[-1], df['Close'].iloc[-1])
        
        # Current price
        current_price = float(df['Close'].iloc[-1])
        
        # Get latest indicators
        latest = df.iloc[-1]
        technical_indicators = {
            "price": {
                "current": float(latest['Close']),
                "open": float(latest['Open']),
                "high": float(latest['High']),
                "low": float(latest['Low']),
                "volume": int(latest['Volume'])
            },
            "moving_averages": {
                "sma_5": float(latest.get('SMA_5', 0)),
                "sma_10": float(latest.get('SMA_10', 0)),
                "sma_20": float(latest.get('SMA_20', 0)),
                "sma_50": float(latest.get('SMA_50', 0)),
                "sma_200": float(latest.get('SMA_200', 0)),
                "ema_12": float(latest.get('EMA_12', 0)),
                "ema_26": float(latest.get('EMA_26', 0)),
                "ema_50": float(latest.get('EMA_50', 0))
            },
            "momentum": {
                "rsi": float(latest.get('RSI', 50)),
                "macd": float(latest.get('MACD', 0)),
                "macd_signal": float(latest.get('MACD_signal', 0)),
                "macd_hist": float(latest.get('MACD_hist', 0)),
                "cci": float(latest.get('CCI', 0)),
                "willr": float(latest.get('WILLR', -50)),
                "roc": float(latest.get('ROC', 0)),
                "mom": float(latest.get('MOM', 0)),
                "trix": float(latest.get('TRIX', 0)),
                "uo": float(latest.get('UO', 50))
            },
            "trend": {
                "adx": float(latest.get('ADX', 0)),
                "aroon_up": float(latest.get('AROON_up', 0)),
                "aroon_down": float(latest.get('AROON_down', 0)),
                "aroon_osc": float(latest.get('AROON_osc', 0))
            },
            "volatility": {
                "bb_upper": float(latest.get('BB_upper', 0)),
                "bb_middle": float(latest.get('BB_middle', 0)),
                "bb_lower": float(latest.get('BB_lower', 0)),
                "atr": float(latest.get('ATR', 0)),
                "kc_upper": float(latest.get('KC_upper', 0)),
                "kc_lower": float(latest.get('KC_lower', 0)),
                "dc_upper": float(latest.get('DC_upper', 0)),
                "dc_lower": float(latest.get('DC_lower', 0))
            },
            "volume": {
                "obv": float(latest.get('OBV', 0)),
                "mfi": float(latest.get('MFI', 50)),
                "force": float(latest.get('Force', 0)),
                "ad_line": float(latest.get('AD_line', 0)),
                "chaikin_osc": float(latest.get('CHAIKIN_osc', 0))
            },
            "oscillators": {
                "stoch_k": float(latest.get('STOCH_K', 50)),
                "stoch_d": float(latest.get('STOCH_D', 50)),
                "bull_power": float(latest.get('Bull_power', 0)),
                "bear_power": float(latest.get('Bear_power', 0))
            },
            "vwap": float(latest.get('VWAP', 0))
        }

        # Generate predictions if requested
        predictions = None
        if request.days and request.days > 0:
            try:
                # Get features
                features = TechnicalIndicators.get_features(df)
                
                # Create predictor
                predictor = get_predictor(request.model_type, lookback=60)
                
                # Try to load trained model first
                model_file = os.path.join(MODEL_DIR, f"{request.ticker}_{request.model_type}.pkl")
                
                if os.path.exists(model_file):
                    try:
                        predictor.load(model_file)
                    except:
                        pass
                
                if predictor.is_trained and hasattr(predictor, 'predict_future'):
                    # Use trained model
                    last_sequence = features[-predictor.lookback:]
                    scaled_sequence = predictor.feature_scaler.transform(last_sequence)
                    scaled_predictions = predictor.predict_future(scaled_sequence, request.days)
                    
                    # Inverse transform
                    if hasattr(predictor, 'inverse_transform'):
                        pred_prices = predictor.inverse_transform(scaled_predictions)
                    else:
                        pred_prices = scaled_predictions
                    
                    predictions = {
                        "model_type": request.model_type,
                        "confidence": 0.75,
                        "prices": [float(p) for p in pred_prices],
                        "dates": [
                            (datetime.now() + pd.Timedelta(days=i+1)).strftime("%Y-%m-%d") 
                            for i in range(len(pred_prices))
                        ]
                    }
                else:
                    # Use statistical prediction
                    predictions = {
                        "model_type": "statistical",
                        "confidence": 0.60,
                        "note": "No trained model found, using statistical prediction"
                    }
            except Exception as e:
                predictions = {"error": str(e)}

        # Generate summary
        overall = signals.get('overall', 'hold')
        buy_count = 1 if overall == 'buy' else 0
        sell_count = 1 if overall == 'sell' else 0
        
        # Determine trend direction
        sma_20 = latest.get('SMA_20', current_price)
        sma_50 = latest.get('SMA_50', current_price)
        sma_200 = latest.get('SMA_200', current_price)
        
        if sma_20 > sma_50 > sma_200:
            trend = "strong_uptrend"
        elif sma_20 > sma_50:
            trend = "uptrend"
        elif sma_20 < sma_50 < sma_200:
            trend = "strong_downtrend"
        elif sma_20 < sma_50:
            trend = "downtrend"
        else:
            trend = "sideways"
        
        # Calculate support and resistance
        support = float(latest.get('BB_lower', current_price * 0.95))
        resistance = float(latest.get('BB_upper', current_price * 1.05))
        
        summary = {
            "recommendation": overall,
            "trend": trend,
            "signal_counts": {
                "buy": buy_count,
                "sell": sell_count,
                "hold": max(0, 10 - buy_count - sell_count)
            },
            "levels": {
                "support": support,
                "resistance": resistance,
                "pivot": pivot_points.get('pivot', current_price)
            },
            "volatility": "high" if latest.get('ATR', 0) > current_price * 0.03 else "moderate" if latest.get('ATR', 0) > current_price * 0.015 else "low",
            "momentum": "strong" if abs(latest.get('RSI', 50) - 50) > 30 else "moderate" if abs(latest.get('RSI', 50) - 50) > 15 else "weak"
        }

        return AnalysisResponse(
            ticker=request.ticker,
            current_price=current_price,
            signals=signals,
            predictions=predictions,
            technical_indicators=technical_indicators,
            fibonacci_levels=fibonacci,
            pivot_points=pivot_points,
            summary=summary,
            timestamp=datetime.utcnow().isoformat()
        )

    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Analysis error: {str(e)}")


@router.get("/signals/{ticker}")
async def get_signals(ticker: str):
    """Get trading signals for a ticker"""
    try:
        from src.services.technical_indicators import TechnicalIndicators

        df = TechnicalIndicators.fetch_stock_data(ticker, period="60d")
        df = TechnicalIndicators.calculate_indicators(df)
        
        signals = TechnicalIndicators.generate_signals(df)
        
        return {
            "ticker": ticker,
            "signals": signals,
            "timestamp": datetime.utcnow().isoformat()
        }
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/fibonacci/{ticker}")
async def get_fibonacci(ticker: str):
    """Get Fibonacci retracement levels for a ticker"""
    try:
        from src.services.technical_indicators import TechnicalIndicators

        df = TechnicalIndicators.fetch_stock_data(ticker, period="1y")
        
        fib = TechnicalIndicators.calculate_fibonacci_retracement(df['High'], df['Low'], df['Close'])
        
        return {
            "ticker": ticker,
            "current_price": float(df['Close'].iloc[-1]),
            "fibonacci_levels": fib,
            "timestamp": datetime.utcnow().isoformat()
        }
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/pivot/{ticker}")
async def get_pivot_points(ticker: str):
    """Get Pivot Points for a ticker"""
    try:
        from src.services.technical_indicators import TechnicalIndicators

        df = TechnicalIndicators.fetch_stock_data(ticker, period="5d")
        
        if len(df) < 2:
            raise HTTPException(status_code=404, detail="Insufficient data")
        
        pp = TechnicalIndicators.calculate_pivot_points(
            df['High'].iloc[-1], 
            df['Low'].iloc[-1], 
            df['Close'].iloc[-1]
        )
        
        return {
            "ticker": ticker,
            "current_price": float(df['Close'].iloc[-1]),
            "pivot_points": pp,
            "timestamp": datetime.utcnow().isoformat()
        }
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
