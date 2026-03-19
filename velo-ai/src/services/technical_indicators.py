import numpy as np
import pandas as pd
import yfinance as yf
from typing import Tuple, Optional, Dict, Any, List
from datetime import datetime, timedelta


class TechnicalIndicators:
    """Calculate technical indicators for stock data with advanced analysis"""

    @staticmethod
    def calculate_sma(data: pd.Series, period: int) -> pd.Series:
        """Simple Moving Average"""
        return data.rolling(window=period).mean()

    @staticmethod
    def calculate_ema(data: pd.Series, period: int) -> pd.Series:
        """Exponential Moving Average"""
        return data.ewm(span=period, adjust=False).mean()

    @staticmethod
    def calculate_rsi(data: pd.Series, period: int = 14) -> pd.Series:
        """Relative Strength Index"""
        delta = data.diff()
        gain = (delta.where(delta > 0, 0)).rolling(window=period).mean()
        loss = (-delta.where(delta < 0, 0)).rolling(window=period).mean()
        rs = gain / loss
        return 100 - (100 / (1 + rs))

    @staticmethod
    def calculate_macd(data: pd.Series, fast: int = 12, slow: int = 26, signal: int = 9):
        """MACD - Moving Average Convergence Divergence"""
        ema_fast = data.ewm(span=fast, adjust=False).mean()
        ema_slow = data.ewm(span=slow, adjust=False).mean()
        macd = ema_fast - ema_slow
        signal_line = macd.ewm(span=signal, adjust=False).mean()
        hist = macd - signal_line
        return macd, signal_line, hist

    @staticmethod
    def calculate_bollinger_bands(data: pd.Series, period: int = 20, std_dev: int = 2):
        """Bollinger Bands"""
        middle = data.rolling(window=period).mean()
        std = data.rolling(window=period).std()
        upper = middle + (std * std_dev)
        lower = middle - (std * std_dev)
        return upper, middle, lower

    @staticmethod
    def calculate_stochastic(high: pd.Series, low: pd.Series, close: pd.Series, period: int = 14):
        """Stochastic Oscillator"""
        lowest_low = low.rolling(window=period).min()
        highest_high = high.rolling(window=period).max()
        k = 100 * ((close - lowest_low) / (highest_high - lowest_low))
        d = k.rolling(window=3).mean()
        return k, d

    @staticmethod
    def calculate_adx(high: pd.Series, low: pd.Series, close: pd.Series, period: int = 14):
        """Average Directional Index"""
        plus_dm = high.diff()
        minus_dm = -low.diff()
        
        plus_dm[plus_dm < 0] = 0
        minus_dm[minus_dm < 0] = 0
        
        tr1 = high - low
        tr2 = abs(high - close.shift(1))
        tr3 = abs(low - close.shift(1))
        tr = pd.concat([tr1, tr2, tr3], axis=1).max(axis=1)
        
        atr = tr.rolling(window=period).mean()
        
        plus_di = 100 * (plus_dm.rolling(window=period).mean() / atr)
        minus_di = 100 * (minus_dm.rolling(window=period).mean() / atr)
        
        dx = 100 * abs(plus_di - minus_di) / (plus_di + minus_di)
        adx = dx.rolling(window=period).mean()
        
        return adx

    @staticmethod
    def calculate_atr(high: pd.Series, low: pd.Series, close: pd.Series, period: int = 14):
        """Average True Range"""
        tr1 = high - low
        tr2 = abs(high - close.shift(1))
        tr3 = abs(low - close.shift(1))
        tr = pd.concat([tr1, tr2, tr3], axis=1).max(axis=1)
        return tr.rolling(window=period).mean()

    @staticmethod
    def calculate_obv(close: pd.Series, volume: pd.Series) -> pd.Series:
        """On Balance Volume"""
        obv = pd.Series(index=close.index, dtype=float)
        obv.iloc[0] = volume.iloc[0]
        
        for i in range(1, len(close)):
            if close.iloc[i] > close.iloc[i-1]:
                obv.iloc[i] = obv.iloc[i-1] + volume.iloc[i]
            elif close.iloc[i] < close.iloc[i-1]:
                obv.iloc[i] = obv.iloc[i-1] - volume.iloc[i]
            else:
                obv.iloc[i] = obv.iloc[i-1]
        
        return obv

    @staticmethod
    def calculate_cci(high: pd.Series, low: pd.Series, close: pd.Series, period: int = 20):
        """Commodity Channel Index"""
        tp = (high + low + close) / 3
        sma_tp = tp.rolling(window=period).mean()
        mad = tp.rolling(window=period).apply(lambda x: np.abs(x - x.mean()).mean())
        cci = (tp - sma_tp) / (0.015 * mad)
        return cci

    @staticmethod
    def calculate_williams_r(high: pd.Series, low: pd.Series, close: pd.Series, period: int = 14):
        """Williams %R"""
        highest_high = high.rolling(window=period).max()
        lowest_low = low.rolling(window=period).min()
        wr = -100 * ((highest_high - close) / (highest_high - lowest_low))
        return wr

    @staticmethod
    def calculate_roc(data: pd.Series, period: int = 10) -> pd.Series:
        """Rate of Change"""
        return ((data - data.shift(period)) / data.shift(period)) * 100

    @staticmethod
    def calculate_momentum(data: pd.Series, period: int = 10) -> pd.Series:
        """Momentum"""
        return data - data.shift(period)

    # ============== ADVANCED INDICATORS ==============

    @staticmethod
    def calculate_ichimoku(high: pd.Series, low: pd.Series, close: pd.Series) -> Dict[str, pd.Series]:
        """Ichimoku Cloud - Complete indicator set"""
        # Tenkan-sen (Conversion Line)
        tenkan_sen = (high.rolling(window=9).max() + low.rolling(window=9).min()) / 2
        
        # Kijun-sen (Base Line)
        kijun_sen = (high.rolling(window=26).max() + low.rolling(window=26).min()) / 2
        
        # Senkou Span A (Leading Span A)
        senkou_span_a = ((tenkan_sen + kijun_sen) / 2).shift(26)
        
        # Senkou Span B (Leading Span B)
        senkou_span_b = ((high.rolling(window=52).max() + low.rolling(window=52).min()) / 2).shift(26)
        
        # Chikou Span (Lagging Span)
        chikou_span = close.shift(-26)
        
        return {
            'tenkan_sen': tenkan_sen,
            'kijun_sen': kijun_sen,
            'senkou_span_a': senkou_span_a,
            'senkou_span_b': senkou_span_b,
            'chikou_span': chikou_span
        }

    @staticmethod
    def calculate_fibonacci_retracement(high: pd.Series, low: pd.Series, close: pd.Series) -> Dict[str, float]:
        """Calculate Fibonacci Retracement levels"""
        max_price = high.max()
        min_price = low.min()
        diff = max_price - min_price
        
        levels = {
            'level_0': max_price,
            'level_236': max_price - (diff * 0.236),
            'level_382': max_price - (diff * 0.382),
            'level_500': max_price - (diff * 0.500),
            'level_618': max_price - (diff * 0.618),
            'level_786': max_price - (diff * 0.786),
            'level_100': min_price
        }
        
        # Current position
        current = close.iloc[-1]
        position = (max_price - current) / diff * 100
        
        return {**levels, 'current_position_pct': position}

    @staticmethod
    def calculate_pivot_points(high: pd.Series, low: pd.Series, close: pd.Series) -> Dict[str, float]:
        """Calculate Pivot Points and Support/Resistance levels"""
        pivot = (high + low + close) / 3
        
        # Classic Pivot
        r1 = 2 * pivot - low
        r2 = pivot + (high - low)
        r3 = high + 2 * (pivot - low)
        
        s1 = 2 * pivot - high
        s2 = pivot - (high - low)
        s3 = low - 2 * (high - pivot)
        
        # Fibonacci Pivot
        fpivot = pivot
        fr1 = pivot + (0.382 * (high - low))
        fr2 = pivot + (0.618 * (high - low))
        fr3 = pivot + (1.0 * (high - low))
        
        fs1 = pivot - (0.382 * (high - low))
        fs2 = pivot - (0.618 * (high - low))
        fs3 = pivot - (1.0 * (high - low))
        
        return {
            'pivot': float(pivot),
            'r1': float(r1), 'r2': float(r2), 'r3': float(r3),
            's1': float(s1), 's2': float(s2), 's3': float(s3),
            'fib_r1': float(fr1), 'fib_r2': float(fr2), 'fib_r3': float(fr3),
            'fib_s1': float(fs1), 'fib_s2': float(fs2), 'fib_s3': float(fs3)
        }

    @staticmethod
    def calculate_vwap(high: pd.Series, low: pd.Series, close: pd.Series, volume: pd.Series) -> pd.Series:
        """Volume Weighted Average Price"""
        typical_price = (high + low + close) / 3
        vwap = (typical_price * volume).cumsum() / volume.cumsum()
        return vwap

    @staticmethod
    def calculate_keltner_channels(high: pd.Series, low: pd.Series, close: pd.Series, period: int = 20):
        """Keltner Channels"""
        middle = close.ewm(span=period).mean()
        atr = TechnicalIndicators.calculate_atr(high, low, close, period)
        upper = middle + 2 * atr
        lower = middle - 2 * atr
        return upper, middle, lower

    @staticmethod
    def calculate_donchian_channels(high: pd.Series, low: pd.Series, period: int = 20):
        """Donchian Channels"""
        upper = high.rolling(window=period).max()
        lower = low.rolling(window=period).min()
        middle = (upper + lower) / 2
        return upper, middle, lower

    @staticmethod
    def calculate_aroon(high: pd.Series, low: pd.Series, period: int = 25):
        """Aroon Indicator"""
        aroon_up = high.rolling(window=period + 1).apply(lambda x: float(np.argmax(x)) / period * 100, raw=True)
        aroon_down = low.rolling(window=period + 1).apply(lambda x: float(np.argmin(x)) / period * 100, raw=True)
        aroon_oscillator = aroon_up - aroon_down
        return aroon_up, aroon_down, aroon_oscillator

    @staticmethod
    def calculate_mfi(high: pd.Series, low: pd.Series, close: pd.Series, volume: pd.Series, period: int = 14):
        """Money Flow Index"""
        typical_price = (high + low + close) / 3
        raw_money_flow = typical_price * volume
        
        positive_flow = pd.Series(0.0, index=close.index)
        negative_flow = pd.Series(0.0, index=close.index)
        
        for i in range(1, len(typical_price)):
            if typical_price.iloc[i] > typical_price.iloc[i-1]:
                positive_flow.iloc[i] = raw_money_flow.iloc[i]
            elif typical_price.iloc[i] < typical_price.iloc[i-1]:
                negative_flow.iloc[i] = raw_money_flow.iloc[i]
        
        positive_mf = positive_flow.rolling(window=period).sum()
        negative_mf = negative_flow.rolling(window=period).sum()
        
        mfi = 100 - (100 / (1 + (positive_mf / negative_mf)))
        return mfi

    @staticmethod
    def calculate_trix(close: pd.Series, period: int = 15):
        """TRIX - Triple Exponential Average"""
        ema1 = close.ewm(span=period, adjust=False).mean()
        ema2 = ema1.ewm(span=period, adjust=False).mean()
        ema3 = ema2.ewm(span=period, adjust=False).mean()
        
        trix = ema3.pct_change() * 100
        return trix

    @staticmethod
    def calculate_ultimate_oscillator(high: pd.Series, low: pd.Series, close: pd.Series) -> pd.Series:
        """Ultimate Oscillator"""
        # Prior close
        prev_close = close.shift(1)
        
        # Buying Pressure
        bp = close - pd.concat([low, prev_close], axis=1).min(axis=1)
        
        # True Range
        tr = pd.concat([high, prev_close], axis=1).max(axis=1) - pd.concat([low, prev_close], axis=1).min(axis=1)
        
        # Average calculations
        avg1 = bp.rolling(window=7).sum() / tr.rolling(window=7).sum()
        avg2 = bp.rolling(window=14).sum() / tr.rolling(window=14).sum()
        avg3 = bp.rolling(window=28).sum() / tr.rolling(window=28).sum()
        
        uo = 100 * ((4 * avg1) + (2 * avg2) + avg3) / (4 + 2 + 1)
        return uo

    @staticmethod
    def calculate_chaikin_oscillator(high: pd.Series, low: pd.Series, close: pd.Series, volume: pd.Series):
        """Chaikin Oscillator"""
        # Accumulation/Distribution Line
        clv = ((close - low) - (high - low)) / (high - low)
        clv = clv.fillna(0)
        ad_line = (clv * volume).cumsum()
        
        # Chaikin Oscillator
        co = ad_line.ewm(span=3, adjust=False).mean() - ad_line.ewm(span=10, adjust=False).mean()
        return ad_line, co

    @staticmethod
    def calculate_force_index(close: pd.Series, volume: pd.Series, period: int = 13):
        """Force Index"""
        force = (close - close.shift(1)) * volume
        force_ema = force.ewm(span=period, adjust=False).mean()
        return force_ema

    @staticmethod
    def calculate_elder_ray(close: pd.Series, high: pd.Series, low: pd.Series, period: int = 13):
        """Elder-Ray Index"""
        ema = close.ewm(span=period, adjust=False).mean()
        bull_power = high - ema
        bear_power = low - ema
        return bull_power, bear_power

    @staticmethod
    def calculate_indicators(df: pd.DataFrame) -> pd.DataFrame:
        """Calculate all technical indicators"""
        if 'Close' not in df.columns:
            raise ValueError("DataFrame must contain 'Close' column")

        close = df['Close']
        high = df['High'] if 'High' in df.columns else close
        low = df['Low'] if 'Low' in df.columns else close
        volume = df['Volume'] if 'Volume' in df.columns else pd.Series(np.ones(len(close)))

        # Trend Indicators - SMA
        df['SMA_5'] = TechnicalIndicators.calculate_sma(close, 5)
        df['SMA_10'] = TechnicalIndicators.calculate_sma(close, 10)
        df['SMA_20'] = TechnicalIndicators.calculate_sma(close, 20)
        df['SMA_50'] = TechnicalIndicators.calculate_sma(close, 50)
        df['SMA_200'] = TechnicalIndicators.calculate_sma(close, 200)

        # Trend Indicators - EMA
        df['EMA_12'] = TechnicalIndicators.calculate_ema(close, 12)
        df['EMA_26'] = TechnicalIndicators.calculate_ema(close, 26)
        df['EMA_50'] = TechnicalIndicators.calculate_ema(close, 50)
        df['EMA_200'] = TechnicalIndicators.calculate_ema(close, 200)

        # MACD
        df['MACD'], df['MACD_signal'], df['MACD_hist'] = TechnicalIndicators.calculate_macd(close)

        # RSI
        df['RSI'] = TechnicalIndicators.calculate_rsi(close)

        # Bollinger Bands
        df['BB_upper'], df['BB_middle'], df['BB_lower'] = TechnicalIndicators.calculate_bollinger_bands(close)

        # Stochastic
        df['STOCH_K'], df['STOCH_D'] = TechnicalIndicators.calculate_stochastic(high, low, close)

        # ADX
        df['ADX'] = TechnicalIndicators.calculate_adx(high, low, close)

        # ATR
        df['ATR'] = TechnicalIndicators.calculate_atr(high, low, close)

        # OBV
        df['OBV'] = TechnicalIndicators.calculate_obv(close, volume)

        # CCI
        df['CCI'] = TechnicalIndicators.calculate_cci(high, low, close)

        # Williams %R
        df['WILLR'] = TechnicalIndicators.calculate_williams_r(high, low, close)

        # ROC
        df['ROC'] = TechnicalIndicators.calculate_roc(close)

        # Momentum
        df['MOM'] = TechnicalIndicators.calculate_momentum(close)

        # VWAP
        df['VWAP'] = TechnicalIndicators.calculate_vwap(high, low, close, volume)

        # Keltner Channels
        df['KC_upper'], df['KC_middle'], df['KC_lower'] = TechnicalIndicators.calculate_keltner_channels(high, low, close)

        # Donchian Channels
        df['DC_upper'], df['DC_middle'], df['DC_lower'] = TechnicalIndicators.calculate_donchian_channels(high, low)

        # Aroon
        df['AROON_up'], df['AROON_down'], df['AROON_osc'] = TechnicalIndicators.calculate_aroon(high, low)

        # MFI
        df['MFI'] = TechnicalIndicators.calculate_mfi(high, low, close, volume)

        # TRIX
        df['TRIX'] = TechnicalIndicators.calculate_trix(close)

        # Ultimate Oscillator
        df['UO'] = TechnicalIndicators.calculate_ultimate_oscillator(high, low, close)

        # Chaikin Oscillator
        df['AD_line'], df['CHAIKIN_osc'] = TechnicalIndicators.calculate_chaikin_oscillator(high, low, close, volume)

        # Force Index
        df['Force'] = TechnicalIndicators.calculate_force_index(close, volume)

        # Elder-Ray
        df['Bull_power'], df['Bear_power'] = TechnicalIndicators.calculate_elder_ray(close, high, low)

        # Fill NaN values
        df = df.fillna(method='bfill').fillna(method='ffill')

        return df

    @staticmethod
    def get_features(df: pd.DataFrame) -> np.ndarray:
        """Extract features for model input"""
        feature_columns = [
            'Close', 'Volume',
            'SMA_5', 'SMA_10', 'SMA_20', 'SMA_50', 'SMA_200',
            'EMA_12', 'EMA_26', 'EMA_50', 'EMA_200',
            'MACD', 'MACD_signal', 'MACD_hist',
            'RSI', 'BB_upper', 'BB_middle', 'BB_lower',
            'STOCH_K', 'STOCH_D', 'ADX', 'ATR', 'OBV', 'CCI', 'WILLR', 'ROC', 'MOM',
            'VWAP', 'KC_upper', 'KC_lower',
            'DC_upper', 'DC_lower',
            'AROON_up', 'AROON_down', 'AROON_osc',
            'MFI', 'TRIX', 'UO',
            'CHAIKIN_osc', 'Force', 'Bull_power', 'Bear_power'
        ]

        available_features = [col for col in feature_columns if col in df.columns]
        return df[available_features].values

    @staticmethod
    def generate_signals(df: pd.DataFrame) -> Dict[str, Any]:
        """Generate buy/sell/hold signals based on multiple indicators"""
        if len(df) < 50:
            return {"error": "Insufficient data for signal generation"}

        latest = df.iloc[-1]
        signals = {
            "overall": "hold",
            "buy_signals": [],
            "sell_signals": [],
            "indicators": {}
        }

        # RSI Signal
        rsi = latest.get('RSI', 50)
        signals["indicators"]["rsi"] = {"value": float(rsi), "signal": "neutral"}
        if rsi < 30:
            signals["buy_signals"].append("RSI oversold (<30)")
            signals["indicators"]["rsi"]["signal"] = "buy"
        elif rsi > 70:
            signals["sell_signals"].append("RSI overbought (>70)")
            signals["indicators"]["rsi"]["signal"] = "sell"

        # MACD Signal
        macd = latest.get('MACD', 0)
        macd_signal = latest.get('MACD_signal', 0)
        signals["indicators"]["macd"] = {"value": float(macd), "signal_line": float(macd_signal), "signal": "neutral"}
        if macd > macd_signal and macd > 0:
            signals["buy_signals"].append("MACD bullish crossover")
            signals["indicators"]["macd"]["signal"] = "buy"
        elif macd < macd_signal and macd < 0:
            signals["sell_signals"].append("MACD bearish crossover")
            signals["indicators"]["macd"]["signal"] = "sell"

        # Bollinger Bands Signal
        price = latest['Close']
        bb_upper = latest.get('BB_upper', price)
        bb_lower = latest.get('BB_lower', price)
        signals["indicators"]["bb"] = {
            "upper": float(bb_upper), "lower": float(bb_lower),
            "position": float((price - bb_lower) / (bb_upper - bb_lower) * 100) if bb_upper != bb_lower else 50,
            "signal": "neutral"
        }
        if price < bb_lower:
            signals["buy_signals"].append("Price below lower Bollinger Band")
            signals["indicators"]["bb"]["signal"] = "buy"
        elif price > bb_upper:
            signals["sell_signals"].append("Price above upper Bollinger Band")
            signals["indicators"]["bb"]["signal"] = "sell"

        # Stochastic Signal
        stoch_k = latest.get('STOCH_K', 50)
        stoch_d = latest.get('STOCH_D', 50)
        signals["indicators"]["stochastic"] = {"k": float(stoch_k), "d": float(stoch_d), "signal": "neutral"}
        if stoch_k < 20 and stoch_d < 20:
            signals["buy_signals"].append("Stochastic oversold")
            signals["indicators"]["stochastic"]["signal"] = "buy"
        elif stoch_k > 80 and stoch_d > 80:
            signals["sell_signals"].append("Stochastic overbought")
            signals["indicators"]["stochastic"]["signal"] = "sell"

        # Moving Average Signal
        sma_20 = latest.get('SMA_20', price)
        sma_50 = latest.get('SMA_50', price)
        sma_200 = latest.get('SMA_200', price)
        signals["indicators"]["ma"] = {
            "sma_20": float(sma_20), "sma_50": float(sma_50), "sma_200": float(sma_200),
            "trend": "bullish" if sma_20 > sma_50 else "bearish",
            "signal": "neutral"
        }
        
        if price > sma_20 > sma_50:
            signals["buy_signals"].append("Price above MA20 > MA50 (Bullish)")
            signals["indicators"]["ma"]["signal"] = "buy"
        elif price < sma_20 < sma_50:
            signals["sell_signals"].append("Price below MA20 < MA50 (Bearish)")
            signals["indicators"]["ma"]["signal"] = "sell"

        # ADX Signal (Trend Strength)
        adx = latest.get('ADX', 0)
        signals["indicators"]["adx"] = {"value": float(adx), "signal": "neutral"}
        if adx > 25:
            signals["indicators"]["adx"]["signal"] = "strong_trend"
            if sma_20 > sma_50:
                signals["buy_signals"].append("Strong uptrend (ADX > 25)")
            else:
                signals["sell_signals"].append("Strong downtrend (ADX > 25)")

        # MFI Signal
        mfi = latest.get('MFI', 50)
        signals["indicators"]["mfi"] = {"value": float(mfi), "signal": "neutral"}
        if mfi < 20:
            signals["buy_signals"].append("MFI oversold")
            signals["indicators"]["mfi"]["signal"] = "buy"
        elif mfi > 80:
            signals["sell_signals"].append("MFI overbought")
            signals["indicators"]["mfi"]["signal"] = "sell"

        # Determine overall signal
        buy_count = len(signals["buy_signals"])
        sell_count = len(signals["sell_signals"])
        
        if buy_count > sell_count + 2:
            signals["overall"] = "buy"
        elif sell_count > buy_count + 2:
            signals["overall"] = "sell"
        else:
            signals["overall"] = "hold"

        return signals

    @staticmethod
    def fetch_stock_data(ticker: str, period: str = "2y") -> pd.DataFrame:
        """Fetch stock data from Alpha Vantage with yfinance fallback"""
        try:
            # Try using StockDataProvider (Alpha Vantage primary)
            from src.services.stock_data import get_data_provider
            provider = get_data_provider()
            df = provider.get_stock_data(ticker, period)
            
            if df is not None and not df.empty:
                return df
        except Exception as e:
            print(f"StockDataProvider error: {e}")
        
        # Fallback to yfinance directly
        try:
            import yfinance as yf
            stock = yf.Ticker(ticker)
            df = stock.history(period=period)
            if not df.empty:
                return df
        except Exception:
            pass
        
        # Final fallback: Generate mock data
        print(f"Using mock data for {ticker}")
        
        import random
        days = {"2y": 730, "1y": 365, "6mo": 180, "3mo": 90, "60d": 60, "30d": 30}.get(period, 60)
        
        end_date = pd.Timestamp.now()
        dates = pd.date_range(end=end_date, periods=days, freq='D')
        
        base_price = random.uniform(50, 500)
        
        close_prices = [base_price]
        for i in range(1, days):
            change = random.normalvariate(0, 0.02)
            new_price = close_prices[-1] * (1 + change)
            close_prices.append(max(new_price, 1))
        
        df = pd.DataFrame({
            'Open': [p * random.uniform(0.98, 1.02) for p in close_prices],
            'High': [p * random.uniform(1.00, 1.05) for p in close_prices],
            'Low': [p * random.uniform(0.95, 1.00) for p in close_prices],
            'Close': close_prices,
            'Volume': [int(random.uniform(1e6, 1e8)) for _ in close_prices]
        }, index=dates)
        
        df.index.name = 'Date'
        
        return df
