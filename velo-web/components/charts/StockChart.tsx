'use client';

import { useState, useEffect, useCallback } from 'react';
import CandlestickChart, { CandlestickChartData, PredictionPoint } from './CandlestickChart';
import { useTheme } from 'next-themes';

interface StockChartProps {
  ticker?: string;
  showPrediction?: boolean;
  showFundamentals?: boolean;
  ohlcData?: CandlestickChartData[];
  predictions?: PredictionPoint[];
}

// Generate mock candlestick data for demo
const generateCandlestickData = (): CandlestickChartData[] => {
  const data: CandlestickChartData[] = [];
  let price = 420;
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - 120);

  for (let i = 0; i < 120; i++) {
    const date = new Date(startDate);
    date.setDate(date.getDate() + i);
    
    // Skip weekends
    if (date.getDay() === 0 || date.getDay() === 6) continue;

    const volatility = 0.02 + Math.random() * 0.03;
    const change = (Math.random() - 0.48) * volatility;
    
    const open = price;
    const close = price * (1 + change);
    const high = Math.max(open, close) * (1 + Math.random() * 0.01);
    const low = Math.min(open, close) * (1 - Math.random() * 0.01);
    const volume = Math.floor(Math.random() * 20000000) + 5000000;

    data.push({
      time: date.toISOString().split('T')[0],
      open: parseFloat(open.toFixed(2)),
      high: parseFloat(high.toFixed(2)),
      low: parseFloat(low.toFixed(2)),
      close: parseFloat(close.toFixed(2)),
      volume,
    });

    price = close;
  }

  return data;
};

// Generate mock predictions
const generatePredictions = (lastDate: string): PredictionPoint[] => {
  const predictions: PredictionPoint[] = [];
  let price = 420 + Math.random() * 30;
  const startDate = new Date(lastDate);

  for (let i = 1; i <= 30; i++) {
    const date = new Date(startDate);
    date.setDate(date.getDate() + i);
    
    if (date.getDay() === 0 || date.getDay() === 6) continue;
    
    price += (Math.random() - 0.45) * 5;
    price = Math.max(380, Math.min(560, price));

    predictions.push({
      time: date.toISOString().split('T')[0],
      value: parseFloat(price.toFixed(2)),
    });
  }

  return predictions;
};

const fundamentals = [
  { label: "Market Capitalization", value: "3.62T USD" },
  { label: "Dividend Yield (Indicated)", value: "0.74%" },
  { label: "Price/Earnings (TTM)", value: "35.00" },
  { label: "Net Income (FY)", value: "101.83B USD" },
  { label: "Revenue (FY)", value: "281.72B USD" },
  { label: "Shares Outstanding", value: "7.32B" },
  { label: "Beta (1Y)", value: "0.97" },
];

const StockChart = ({ 
  ticker = "MSFT", 
  showPrediction = true, 
  showFundamentals = true,
  ohlcData,
  predictions: propPredictions 
}: StockChartProps) => {
  const [selectedTimeframe, setSelectedTimeframe] = useState("1M");
  const [chartData, setChartData] = useState<CandlestickChartData[]>([]);
  const [predictions, setPredictions] = useState<PredictionPoint[]>([]);
  const [currentPrice, setCurrentPrice] = useState<number>(0);
  const [priceChange, setPriceChange] = useState<number>(0);
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const timeframes = ["4H", "1D", "7D", "1M", "1Y", "All"];

  // Load data
  useEffect(() => {
    if (ohlcData && ohlcData.length > 0) {
      setChartData(ohlcData);
      const last = ohlcData[ohlcData.length - 1];
      const prev = ohlcData[ohlcData.length - 2];
      setCurrentPrice(last.close);
      setPriceChange(((last.close - prev.close) / prev.close) * 100);
    } else {
      // Generate mock data
      const data = generateCandlestickData();
      setChartData(data);
      if (data.length > 1) {
        const last = data[data.length - 1];
        const prev = data[data.length - 2];
        setCurrentPrice(last.close);
        setPriceChange(((last.close - prev.close) / prev.close) * 100);
      }
    }
  }, [ticker, ohlcData]);

  // Load predictions
  useEffect(() => {
    if (propPredictions && propPredictions.length > 0) {
      setPredictions(propPredictions);
    } else if (showPrediction && chartData.length > 0) {
      const lastDate = chartData[chartData.length - 1].time;
      setPredictions(generatePredictions(lastDate));
    }
  }, [chartData, showPrediction, propPredictions]);

  const handleTimeframeChange = useCallback((tf: string) => {
    setSelectedTimeframe(tf);
    // In real app, this would fetch data for the selected timeframe
    const data = generateCandlestickData();
    setChartData(data);
  }, []);

  return (
    <div className="relative w-full" style={{ height: "55vh" }}>
      {/* Stock selector pill */}
      <div className="absolute top-4 left-4 z-10 flex items-center gap-3">
        <button className="text-muted-foreground hover:text-foreground">
          <svg width="20" height="14" viewBox="0 0 20 14" fill="currentColor">
            <rect y="0" width="20" height="2" rx="1"/>
            <rect y="6" width="20" height="2" rx="1"/>
            <rect y="12" width="20" height="2" rx="1"/>
          </svg>
        </button>
        <div className="flex items-center gap-2 bg-muted/60 backdrop-blur rounded-lg px-4 py-2">
          <div className="w-5 h-5 bg-gradient-to-br from-blue-500 to-green-500 rounded" />
          <span className="text-foreground text-sm font-medium">
            {ticker === "MSFT" ? "Microsoft Corporation" : ticker} ({ticker})
          </span>
          <span className="text-muted-foreground">·</span>
          <span className="text-secondary text-xs font-medium bg-secondary/20 px-2 py-0.5 rounded">NASDAQ</span>
          <span className="text-muted-foreground ml-2">${currentPrice.toFixed(2)}</span>
          <span className={`text-xs font-medium ${priceChange >= 0 ? 'text-green-500' : 'text-red-500'}`}>
            {priceChange >= 0 ? '+' : ''}{priceChange.toFixed(2)}%
          </span>
        </div>
      </div>

      {/* Timeframe buttons */}
      <div className="absolute top-4 right-4 z-10 flex items-center gap-1 bg-muted/60 backdrop-blur rounded-lg p-1">
        {timeframes.map((tf) => (
          <button
            key={tf}
            onClick={() => handleTimeframeChange(tf)}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
              selectedTimeframe === tf 
                ? "bg-foreground text-background" 
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {tf}
          </button>
        ))}
      </div>

      {/* Fundamentals overlay */}
      {showFundamentals && (
        <div className="absolute top-16 left-4 z-10 space-y-1">
          {fundamentals.map((f) => (
            <div key={f.label} className="text-xs">
              <span className="text-muted-foreground">{f.label}</span>{" "}
              <span className="text-foreground font-semibold">{f.value}</span>
            </div>
          ))}
        </div>
      )}

      {/* Legend */}
      <div className="absolute top-16 right-4 z-10 flex items-center gap-4 text-xs">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-green-500 rounded-sm" />
          <span className="text-muted-foreground">Bullish</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-red-500 rounded-sm" />
          <span className="text-muted-foreground">Bearish</span>
        </div>
        {showPrediction && predictions.length > 0 && (
          <div className="flex items-center gap-2">
            <div className="w-6 h-0.5 bg-purple-500 border-dashed border-t-2 border-purple-500" />
            <span className="text-muted-foreground">Prediction</span>
          </div>
        )}
      </div>

      {/* Candlestick Chart */}
      <CandlestickChart
        data={chartData}
        predictions={showPrediction ? predictions : undefined}
        height="100%"
        darkMode={isDark}
        showVolume={true}
      />
    </div>
  );
};

export default StockChart;
