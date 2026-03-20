'use client';

import React, { useState, useEffect } from 'react';
import { TrendingUp, TrendingDown, Minus, Brain, Zap, Shield, AlertTriangle } from 'lucide-react';

export type SignalType = 'buy' | 'sell' | 'hold';
export type RiskLevel = 'low' | 'medium' | 'high';

interface AISignalData {
  signal: SignalType;
  confidence: number;
  riskLevel: RiskLevel;
  indicators: {
    rsi: number;
    macd: string;
    trend: string;
  };
  modelType: string;
  lastUpdated: string;
}

interface AISignalCardProps {
  ticker: string;
  data?: AISignalData;
  onAddToPortfolio?: () => void;
  onAddToWatchlist?: () => void;
  className?: string;
}

interface StockPredictionResponse {
  ticker: string;
  predictions: number[];
  dates: string[];
  confidence: number;
  modelType: string;
  currentPrice: number;
  technicalIndicators?: {
    rsi?: number;
    macd?: number;
    macdSignal?: number;
    bbUpper?: number;
    bbLower?: number;
    sma20?: number;
    sma50?: number;
    atr?: number;
  };
  timestamp: string;
  direction?: string;
  predictedPrice?: number;
}

const signalConfig = {
  buy: {
    label: 'MUA',
    color: 'bg-green-500',
    textColor: 'text-green-500',
    borderColor: 'border-green-500/30',
    bgColor: 'bg-green-500/10',
    icon: TrendingUp,
    description: 'Tín hiệu mua - Giá có xu hướng tăng',
  },
  sell: {
    label: 'BÁN',
    color: 'bg-red-500',
    textColor: 'text-red-500',
    borderColor: 'border-red-500/30',
    bgColor: 'bg-red-500/10',
    icon: TrendingDown,
    description: 'Tín hiệu bán - Giá có xu hướng giảm',
  },
  hold: {
    label: 'GIỮ',
    color: 'bg-yellow-500',
    textColor: 'text-yellow-500',
    borderColor: 'border-yellow-500/30',
    bgColor: 'bg-yellow-500/10',
    icon: Minus,
    description: 'Tín hiệu trung lập - Chờ đợi',
  },
};

const riskConfig = {
  low: {
    label: 'Rủi ro thấp',
    color: 'bg-green-500/20 text-green-500',
    icon: Shield,
  },
  medium: {
    label: 'Rủi ro trung bình',
    color: 'bg-yellow-500/20 text-yellow-500',
    icon: AlertTriangle,
  },
  high: {
    label: 'Rủi ro cao',
    color: 'bg-red-500/20 text-red-500',
    icon: AlertTriangle,
  },
};

function createNeutralSignalData(): AISignalData {
  return {
    signal: 'hold',
    confidence: 0,
    riskLevel: 'high',
    indicators: {
      rsi: 50,
      macd: 'neutral',
      trend: 'sideways',
    },
    modelType: 'Neutral fallback',
    lastUpdated: new Date().toISOString(),
  };
}

function mapPredictionToSignalData(result: StockPredictionResponse): AISignalData {
  const currentPrice = Number(result.currentPrice ?? 0);
  const predictedPrice = Number(
    result.predictedPrice ?? result.predictions?.[result.predictions.length - 1] ?? currentPrice,
  );
  const normalizedConfidence = Math.max(0, Math.min(100, Math.round((result.confidence ?? 0) * 100)));
  const technicalIndicators = result.technicalIndicators ?? {};

  let signal: SignalType = 'hold';
  const rawDirection = (result.direction ?? '').toLowerCase();
  if (rawDirection === 'up') {
    signal = 'buy';
  } else if (rawDirection === 'down') {
    signal = 'sell';
  } else if (predictedPrice > currentPrice) {
    signal = 'buy';
  } else if (predictedPrice < currentPrice) {
    signal = 'sell';
  }

  const riskLevel: RiskLevel =
    normalizedConfidence >= 75 ? 'low' : normalizedConfidence >= 60 ? 'medium' : 'high';
  const macd = Number(technicalIndicators.macd ?? 0);
  const macdSignal = Number(technicalIndicators.macdSignal ?? 0);
  const macdState = macd > macdSignal ? 'buy' : macd < macdSignal ? 'sell' : 'neutral';
  const trend = signal === 'buy' ? 'uptrend' : signal === 'sell' ? 'downtrend' : 'sideways';

  return {
    signal,
    confidence: normalizedConfidence,
    riskLevel,
    indicators: {
      rsi: Number(technicalIndicators.rsi ?? 50),
      macd: macdState,
      trend,
    },
    modelType: result.modelType || 'C# AI Service',
    lastUpdated: result.timestamp || new Date().toISOString(),
  };
}

const AISignalCard: React.FC<AISignalCardProps> = ({
  ticker,
  data,
  onAddToPortfolio,
  onAddToWatchlist,
  className = '',
}) => {
  const [mounted, setMounted] = useState(false);
  const [loading, setLoading] = useState(!data);
  const [signalData, setSignalData] = useState<AISignalData>(data || createNeutralSignalData());

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (data) {
      setSignalData(data);
      setLoading(false);
      return;
    }

    const fetchSignal = async () => {
      setLoading(true);
      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL;
        if (!apiUrl) {
          throw new Error('NEXT_PUBLIC_API_URL is not configured.');
        }

        const response = await fetch(
          `${apiUrl}/api/v1/stocks/${encodeURIComponent(ticker.toUpperCase())}/prediction`,
          {
            cache: 'no-store',
          },
        );

        if (!response.ok) {
          throw new Error(`Prediction request failed with status ${response.status}`);
        }

        const result = (await response.json()) as StockPredictionResponse;
        console.log('[AISignal] C# prediction response', result);
        setSignalData(mapPredictionToSignalData(result));
      } catch (error) {
        console.error('Failed to fetch AI signal from C# endpoint:', error);
        setSignalData(createNeutralSignalData());
      } finally {
        setLoading(false);
      }
    };

    void fetchSignal();
  }, [ticker, data]);

  const config = signalConfig[signalData.signal];
  const riskInfo = riskConfig[signalData.riskLevel];
  const SignalIcon = config.icon;
  const RiskIcon = riskInfo.icon;

  const confidenceColor = 
    signalData.confidence >= 75 ? 'bg-green-500' :
    signalData.confidence >= 60 ? 'bg-yellow-500' : 'bg-red-500';
  const lastUpdatedLabel =
    mounted && !Number.isNaN(new Date(signalData.lastUpdated).getTime())
      ? new Date(signalData.lastUpdated).toLocaleTimeString('vi-VN')
      : '--:--:--';

  return (
    <div className={`bg-card rounded-xl p-6 card-shadow border ${config.borderColor} ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          {/* AI Icon */}
          <div className={`w-12 h-12 rounded-xl ${config.bgColor} flex items-center justify-center`}>
            <Brain className={`w-6 h-6 ${config.textColor}`} />
          </div>
          <div>
            <h3 className="font-prompt font-semibold text-card-foreground flex items-center gap-2">
              AI Signal
              <Zap className={`w-4 h-4 ${config.textColor}`} />
            </h3>
            <p className="text-xs text-card-foreground/50">
              Model: {signalData.modelType} • {ticker}
            </p>
          </div>
        </div>

        {/* Signal Badge */}
        <div className={`flex items-center gap-2 ${config.bgColor} px-4 py-2 rounded-full`}>
          <SignalIcon className={`w-5 h-5 ${config.textColor}`} />
          <span className={`font-prompt font-bold text-lg ${config.textColor}`}>
            {config.label}
          </span>
        </div>
      </div>

      {/* Signal Description */}
      <p className={`text-sm ${config.textColor} mb-6`}>
        {config.description}
      </p>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {/* Confidence */}
        <div className="bg-muted/50 rounded-lg p-3">
          <p className="text-xs text-card-foreground/50 mb-1">Độ tin cậy</p>
          <div className="flex items-center gap-2">
            <span className="text-lg font-bold text-card-foreground">
              {signalData.confidence}%
            </span>
          </div>
          <div className="w-full h-1.5 bg-muted rounded-full mt-2 overflow-hidden">
            <div 
              className={`h-full ${confidenceColor} transition-all duration-500`}
              style={{ width: `${signalData.confidence}%` }}
            />
          </div>
        </div>

        {/* RSI */}
        <div className="bg-muted/50 rounded-lg p-3">
          <p className="text-xs text-card-foreground/50 mb-1">RSI (14)</p>
          <span className={`text-lg font-bold ${
            signalData.indicators.rsi < 30 ? 'text-green-500' :
            signalData.indicators.rsi > 70 ? 'text-red-500' : 'text-card-foreground'
          }`}>
            {signalData.indicators.rsi.toFixed(1)}
          </span>
          <p className="text-xs text-card-foreground/50 mt-1">
            {signalData.indicators.rsi < 30 ? 'Oversold' :
             signalData.indicators.rsi > 70 ? 'Overbought' : 'Neutral'}
          </p>
        </div>

        {/* MACD */}
        <div className="bg-muted/50 rounded-lg p-3">
          <p className="text-xs text-card-foreground/50 mb-1">MACD</p>
          <span className={`text-lg font-bold ${
            signalData.indicators.macd === 'buy' ? 'text-green-500' :
            signalData.indicators.macd === 'sell' ? 'text-red-500' : 'text-yellow-500'
          }`}>
            {signalData.indicators.macd === 'buy' ? 'Tăng' :
             signalData.indicators.macd === 'sell' ? 'Giảm' : 'Trung'}
          </span>
          <p className="text-xs text-card-foreground/50 mt-1">Signal Line</p>
        </div>

        {/* Trend */}
        <div className="bg-muted/50 rounded-lg p-3">
          <p className="text-xs text-card-foreground/50 mb-1">Xu hướng</p>
          <span className="text-lg font-bold text-card-foreground capitalize">
            {signalData.indicators.trend === 'uptrend' || signalData.indicators.trend === 'strong_uptrend' ? 'Tăng' :
             signalData.indicators.trend === 'downtrend' || signalData.indicators.trend === 'strong_downtrend' ? 'Giảm' : 'Sideways'}
          </span>
          <p className="text-xs text-card-foreground/50 mt-1">
            {signalData.indicators.trend}
          </p>
        </div>
      </div>

      {/* Risk Level */}
      <div className={`flex items-center justify-between p-4 rounded-lg ${riskInfo.color}`}>
        <div className="flex items-center gap-2">
          <RiskIcon className="w-5 h-5" />
          <span className="font-medium">{riskInfo.label}</span>
        </div>
        <span className="text-xs opacity-70">
          Cập nhật: {lastUpdatedLabel}
        </span>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center gap-3 mt-6">
        <button
          onClick={onAddToPortfolio}
          className="flex-1 bg-primary text-primary-foreground px-4 py-2.5 rounded-lg text-sm font-medium hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
        >
          <TrendingUp className="w-4 h-4" />
          Thêm vào Portfolio
        </button>
        <button
          onClick={onAddToWatchlist}
          className="flex-1 border border-border text-card-foreground px-4 py-2.5 rounded-lg text-sm font-medium hover:bg-muted transition-colors flex items-center justify-center gap-2"
        >
          <PlusIcon className="w-4 h-4" />
          Thêm vào Watchlist
        </button>
      </div>

      {/* Loading State */}
      {loading && (
        <div className="absolute inset-0 bg-card/80 backdrop-blur-sm rounded-xl flex items-center justify-center">
          <div className="flex flex-col items-center gap-2">
            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            <span className="text-sm text-card-foreground/70">Đang phân tích...</span>
          </div>
        </div>
      )}
    </div>
  );
};

// Plus icon component
const PlusIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
  </svg>
);

export default AISignalCard;


