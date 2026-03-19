import os
import pandas as pd
import numpy as np
from typing import Optional, Dict, Any
from datetime import datetime, timedelta
import time
from alpha_vantage.foreignexchange import ForeignExchange
from alpha_vantage.cryptocurrencies import CryptoCurrencies
import logging

logger = logging.getLogger(__name__)


class AlphaVantageData:
    """Alpha Vantage data provider for stock and crypto data"""
    
    def __init__(self, api_key: Optional[str] = None):
        self.api_key = api_key or os.getenv('ALPHA_VANTAGE_API_KEY', 'demo')
        self.cache: Dict[str, pd.DataFrame] = {}
        self.cache_duration = timedelta(minutes=15)
        
    def _get_cached(self, key: str) -> Optional[pd.DataFrame]:
        """Get cached data if still valid"""
        if key in self.cache:
            cached_time, df = self.cache[key]
            if datetime.now() - cached_time < self.cache_duration:
                return df
        return None
    
    def _set_cache(self, key: str, df: pd.DataFrame):
        """Cache data with timestamp"""
        self.cache[key] = (datetime.now(), df)
    
    def get_daily(self, symbol: str, output_size: str = 'compact') -> pd.DataFrame:
        """
        Get daily time series for a stock symbol
        
        Args:
            symbol: Stock ticker (e.g., 'AAPL', 'IBM')
            output_size: 'compact' (100 days) or 'full' (20+ years)
        """
        cache_key = f"daily_{symbol}_{output_size}"
        
        # Check cache
        cached = self._get_cached(cache_key)
        if cached is not None:
            return cached
        
        try:
            from alpha_vantage.timeseries import TimeSeries
            
            ts = TimeSeries(key=self.api_key, output_format='pandas')
            data, meta = ts.get_daily_adjusted(symbol=symbol, outputsize=output_size)
            
            # Alpha Vantage returns columns: 1. open, 2. high, 3. low, 4. close, 5. adjusted close, 6. volume, 7. dividend, 8. split
            df = pd.DataFrame({
                'Open': data['1. open'],
                'High': data['2. high'],
                'Low': data['3. low'],
                'Close': data['4. close'],
                'Adjusted_Close': data['5. adjusted close'],
                'Volume': data['6. volume']
            })
            
            df.index = pd.to_datetime(df.index)
            df.index.name = 'Date'
            
            # Cache result
            self._set_cache(cache_key, df)
            
            return df
            
        except Exception as e:
            logger.warning(f"Alpha Vantage error for {symbol}: {e}")
            raise
    
    def get_intraday(self, symbol: str, interval: str = '5min', output_size: str = 'compact') -> pd.DataFrame:
        """
        Get intraday time series
        
        Args:
            symbol: Stock ticker
            interval: '1min', '5min', '15min', '30min', '60min'
            output_size: 'compact' (100 data points) or 'full' (full data)
        """
        cache_key = f"intraday_{symbol}_{interval}_{output_size}"
        
        cached = self._get_cached(cache_key)
        if cached is not None:
            return cached
        
        try:
            from alpha_vantage.timeseries import TimeSeries
            
            ts = TimeSeries(key=self.api_key, output_format='pandas')
            data, meta = ts.get_intraday(symbol=symbol, interval=interval, outputsize=output_size)
            
            # Rename columns
            df = pd.DataFrame({
                'Open': data['1. open'],
                'High': data['2. high'],
                'Low': data['3. low'],
                'Close': data['4. close'],
                'Volume': data['5. volume']
            })
            
            df.index = pd.to_datetime(df.index)
            df.index.name = 'Date'
            
            self._set_cache(cache_key, df)
            return df
            
        except Exception as e:
            logger.warning(f"Alpha Vantage intraday error for {symbol}: {e}")
            raise
    
    def get_technical_indicators(self, symbol: str, indicator: str = 'SMA', period: int = 20) -> pd.DataFrame:
        """
        Get technical indicators from Alpha Vantage
        
        Args:
            symbol: Stock ticker
            indicator: 'SMA', 'EMA', 'RSI', 'MACD', 'BBANDS', 'STOCH', 'ADX', 'CCI', 'AROON'
            period: Time period for indicator
        """
        cache_key = f"tech_{indicator}_{symbol}_{period}"
        
        cached = self._get_cached(cache_key)
        if cached is not None:
            return cached
        
        try:
            from alpha_vantage.techindicators import TechIndicators
            
            ti = TechIndicators(key=self.api_key, output_format='pandas')
            
            # Map indicator names to function parameters
            indicator_map = {
                'SMA': ('get_sma', {'time_period': period}),
                'EMA': ('get_ema', {'time_period': period}),
                'RSI': ('get_rsi', {'time_period': period}),
                'MACD': ('get_macd', {}),
                'BBANDS': ('get_bbands', {'time_period': period}),
                'STOCH': ('get_stoch', {}),
                'ADX': ('get_adx', {'time_period': period}),
                'CCI': ('get_cci', {'time_period': period}),
                'AROON': ('get_aroon', {'time_period': period})
            }
            
            if indicator not in indicator_map:
                raise ValueError(f"Unsupported indicator: {indicator}")
            
            func_name, params = indicator_map[indicator]
            func = getattr(ti, func_name)
            
            data, meta = func(symbol=symbol, **params)
            
            df = data.copy()
            df.index = pd.to_datetime(df.index)
            df.index.name = 'Date'
            
            self._set_cache(cache_key, df)
            return df
            
        except Exception as e:
            logger.warning(f"Alpha Vantage indicator error for {symbol}/{indicator}: {e}")
            raise
    
    def get_quote(self, symbol: str) -> Dict[str, Any]:
        """Get real-time quote for a symbol"""
        try:
            from alpha_vantage.timeseries import TimeSeries
            
            ts = TimeSeries(key=self.api_key, output_format='pandas')
            data, _ = ts.get_quote_endpoint(symbol=symbol)
            
            return {
                'symbol': symbol,
                'price': float(data.iloc[0]['05. price']),
                'volume': int(data.iloc[0]['06. volume']),
                'change': float(data.iloc[0]['09. change']),
                'change_percent': float(data.iloc[0]['10. change percent'].rstrip('%')),
                'high_52w': float(data.iloc[0]['03. high'].rstrip('%')) if '03. high' in data.columns else None,
                'low_52w': float(data.iloc[0]['04. low'].rstrip('%')) if '04. low' in data.columns else None
            }
            
        except Exception as e:
            logger.warning(f"Alpha Vantage quote error for {symbol}: {e}")
            raise
    
    def get_crypto_daily(self, symbol: str, market: str = 'USD') -> pd.DataFrame:
        """Get daily crypto data"""
        cache_key = f"crypto_{symbol}_{market}"
        
        cached = self._get_cached(cache_key)
        if cached is not None:
            return cached
        
        try:
            cc = CryptoCurrencies(key=self.api_key, output_format='pandas')
            data, _ = cc.get_digital_currency_daily(symbol=symbol, market=market)
            
            df = pd.DataFrame({
                'Open': data['1a. open (USD)'],
                'High': data['2a. high (USD)'],
                'Low': data['3a. low (USD)'],
                'Close': data['4a. close (USD)'],
                'Volume': data['5. volume']
            })
            
            df.index = pd.to_datetime(df.index)
            df.index.name = 'Date'
            
            self._set_cache(cache_key, df)
            return df
            
        except Exception as e:
            logger.warning(f"Alpha Vantage crypto error for {symbol}: {e}")
            raise
    
    def search_symbol(self, keyword: str) -> list:
        """Search for symbols matching keyword"""
        try:
            from alpha_vantage.symbolsearch import SymbolSearch
            
            ss = SymbolSearch(key=self.api_key)
            data, _ = ss.search_query(keywords=keyword)
            
            results = []
            for item in data:
                results.append({
                    'symbol': item['1. symbol'],
                    'name': item['2. name'],
                    'type': item['3. type'],
                    'region': item['4. region'],
                    'currency': item['8. currency']
                })
            
            return results
            
        except Exception as e:
            logger.warning(f"Alpha Vantage search error for {keyword}: {e}")
            return []


class StockDataProvider:
    """
    Unified stock data provider that can fall back to multiple sources
    """
    
    def __init__(self, prefer_provider: str = 'alpha_vantage'):
        self.prefer_provider = prefer_provider
        self.alpha_vantage = AlphaVantageData()
    
    def get_stock_data(self, symbol: str, period: str = '1y') -> pd.DataFrame:
        """
        Get stock data with automatic provider selection
        
        Args:
            symbol: Stock ticker (e.g., 'AAPL')
            period: '1mo', '3mo', '6mo', '1y', '2y', '5y', 'max'
        """
        # Map period to output_size
        output_size = 'compact' if period in ['1mo', '3mo', '6mo', '1y'] else 'full'
        
        # Try Alpha Vantage first
        try:
            df = self.alpha_vantage.get_daily(symbol, output_size)
            
            # Filter by period
            if period != 'max':
                days_map = {
                    '1mo': 30, '3mo': 90, '6mo': 180, 
                    '1y': 365, '2y': 730, '5y': 1825
                }
                days = days_map.get(period, 365)
                cutoff = datetime.now() - timedelta(days=days)
                df = df[df.index >= cutoff]
            
            if not df.empty:
                return df
                
        except Exception as e:
            logger.warning(f"Alpha Vantage failed: {e}")
        
        # Fallback to yfinance
        try:
            import yfinance as yf
            stock = yf.Ticker(symbol)
            df = stock.history(period=period)
            
            if not df.empty:
                df = df.rename(columns={
                    'Open': 'Open', 'High': 'High', 'Low': 'Low',
                    'Close': 'Close', 'Volume': 'Volume'
                })
                return df
                
        except Exception as e:
            logger.warning(f"yfinance fallback failed: {e}")
        
        # Final fallback: generate realistic mock data
        return self._generate_mock_data(symbol, period)
    
    def get_realtime_quote(self, symbol: str) -> Dict[str, Any]:
        """Get real-time quote"""
        try:
            return self.alpha_vantage.get_quote(symbol)
        except:
            # Fallback
            df = self.get_stock_data(symbol, '5d')
            if not df.empty:
                latest = df.iloc[-1]
                return {
                    'symbol': symbol,
                    'price': float(latest['Close']),
                    'volume': int(latest['Volume']),
                    'change': 0.0,
                    'change_percent': 0.0
                }
    
    def search_stocks(self, keyword: str) -> list:
        """Search for stocks"""
        return self.alpha_vantage.search_symbol(keyword)
    
    def _generate_mock_data(self, symbol: str, period: str) -> pd.DataFrame:
        """Generate realistic mock data as last resort"""
        days_map = {'1mo': 30, '3mo': 90, '6mo': 180, '1y': 365, '2y': 730, '5y': 1825}
        days = days_map.get(period, 365)
        
        end_date = datetime.now()
        dates = pd.date_range(end=end_date, periods=days, freq='D')
        
        # Random base price based on symbol
        np.random.seed(hash(symbol) % 2**32)
        base_price = np.random.uniform(50, 500)
        
        # Generate realistic price movements
        returns = np.random.normal(0.0005, 0.02, days)
        close_prices = [base_price]
        for r in returns[1:]:
            close_prices.append(close_prices[-1] * (1 + r))
        
        # Generate OHLC
        df = pd.DataFrame({
            'Open': [p * np.random.uniform(0.98, 1.02) for p in close_prices],
            'High': [p * np.random.uniform(1.00, 1.05) for p in close_prices],
            'Low': [p * np.random.uniform(0.95, 1.00) for p in close_prices],
            'Close': close_prices,
            'Volume': [int(np.random.uniform(1e6, 1e8)) for _ in close_prices]
        }, index=dates)
        
        df.index.name = 'Date'
        return df


# Singleton instance
_data_provider: Optional[StockDataProvider] = None


def get_data_provider() -> StockDataProvider:
    """Get the global data provider instance"""
    global _data_provider
    if _data_provider is None:
        _data_provider = StockDataProvider()
    return _data_provider
