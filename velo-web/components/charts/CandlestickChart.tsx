'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { createChart, ColorType, IChartApi, ISeriesApi, CandlestickData, LineData, Time, CandlestickSeries, HistogramSeries, LineSeries } from 'lightweight-charts';

export interface CandlestickChartData {
  time: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
}

export interface PredictionPoint {
  time: string;
  value: number;
}

interface CandlestickChartProps {
  data: CandlestickChartData[];
  predictions?: PredictionPoint[];
  width?: number | string;
  height?: number | string;
  darkMode?: boolean;
  showVolume?: boolean;
  onCrosshairMove?: (data: CandlestickChartData | null) => void;
}

const defaultDarkColors = {
  background: '#0a0a0b',
  textColor: '#9ca3af',
  gridLines: '#1f2937',
  upColor: '#22c55e',
  downColor: '#ef4444',
  wickUpColor: '#22c55e',
  wickDownColor: '#ef4444',
  volumeUpColor: 'rgba(34, 197, 94, 0.3)',
  volumeDownColor: 'rgba(239, 68, 68, 0.3)',
  predictionLine: '#a78bfa',
};

const defaultLightColors = {
  background: '#ffffff',
  textColor: '#374151',
  gridLines: '#e5e7eb',
  upColor: '#16a34a',
  downColor: '#dc2626',
  wickUpColor: '#16a34a',
  wickDownColor: '#dc2626',
  volumeUpColor: 'rgba(22, 163, 74, 0.3)',
  volumeDownColor: 'rgba(220, 38, 38, 0.3)',
  predictionLine: '#7c3aed',
};

const CandlestickChart: React.FC<CandlestickChartProps> = ({
  data,
  predictions,
  width = '100%',
  height = 400,
  darkMode = true,
  showVolume = true,
  onCrosshairMove,
}) => {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candlestickSeriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const volumeSeriesRef = useRef<ISeriesApi<'Histogram'> | null>(null);
  const predictionSeriesRef = useRef<ISeriesApi<'Line'> | null>(null);
  const [hoveredData, setHoveredData] = useState<CandlestickChartData | null>(null);

  const colors = darkMode ? defaultDarkColors : defaultLightColors;

  // Initialize chart
  useEffect(() => {
    if (!chartContainerRef.current) return;

    const chart = createChart(chartContainerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: colors.background },
        textColor: colors.textColor,
      },
      grid: {
        vertLines: { color: colors.gridLines },
        horzLines: { color: colors.gridLines },
      },
      width: typeof width === 'number' ? width : chartContainerRef.current.clientWidth,
      height: typeof height === 'number' ? height : 400,
      timeScale: {
        borderColor: colors.gridLines,
        timeVisible: true,
        secondsVisible: false,
      },
      rightPriceScale: {
        borderColor: colors.gridLines,
      },
      crosshair: {
        mode: 1,
        vertLine: {
          color: darkMode ? '#6366f1' : '#4f46e5',
          labelBackgroundColor: darkMode ? '#4f46e5' : '#6366f1',
        },
        horzLine: {
          color: darkMode ? '#6366f1' : '#4f46e5',
          labelBackgroundColor: darkMode ? '#4f46e5' : '#6366f1',
        },
      },
    });

    // Add candlestick series
    const candlestickSeries = chart.addSeries(CandlestickSeries, {
      upColor: colors.upColor,
      downColor: colors.downColor,
      wickUpColor: colors.wickUpColor,
      wickDownColor: colors.wickDownColor,
      borderVisible: false,
    });

    // Add volume series
    const volumeSeries = chart.addSeries(HistogramSeries, {
      color: colors.upColor,
      priceFormat: {
        type: 'volume',
      },
      priceScaleId: '',
    });

    volumeSeries.priceScale().applyOptions({
      scaleMargins: {
        top: 0.8,
        bottom: 0,
      },
    });

    chartRef.current = chart;
    candlestickSeriesRef.current = candlestickSeries;
    volumeSeriesRef.current = volumeSeries;

    // Handle crosshair move
    if (onCrosshairMove) {
      chart.subscribeCrosshairMove((param) => {
        if (param.time && param.seriesData.get(candlestickSeries)) {
          const data = param.seriesData.get(candlestickSeries) as CandlestickData;
          setHoveredData({
            time: data.time as string,
            open: data.open,
            high: data.high,
            low: data.low,
            close: data.close,
          });
          onCrosshairMove({
            time: data.time as string,
            open: data.open,
            high: data.high,
            low: data.low,
            close: data.close,
          });
        } else {
          setHoveredData(null);
          onCrosshairMove(null);
        }
      });
    }

    // Handle resize
    const handleResize = () => {
      if (chartContainerRef.current && chartRef.current) {
        chartRef.current.applyOptions({
          width: chartContainerRef.current.clientWidth,
        });
      }
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      chart.remove();
      chartRef.current = null;
    };
  }, []);

  // Update data when it changes
  useEffect(() => {
    if (!candlestickSeriesRef.current || !volumeSeriesRef.current || !data.length) return;

    // Format candlestick data
    const candleData: CandlestickData<Time>[] = data.map((d) => ({
      time: d.time as unknown as Time,
      open: d.open,
      high: d.high,
      low: d.low,
      close: d.close,
    }));

    // Format volume data with colors
    const volumeData = data.map((d) => ({
      time: d.time as unknown as Time,
      value: d.volume || 0,
      color: d.close >= d.open ? colors.volumeUpColor : colors.volumeDownColor,
    }));

    candlestickSeriesRef.current.setData(candleData);
    volumeSeriesRef.current.setData(volumeData);

    // Fit content
    chartRef.current?.timeScale().fitContent();
  }, [data, colors]);

  // Add prediction line
  useEffect(() => {
    if (!chartRef.current || !predictionSeriesRef.current) {
      if (chartRef.current && predictions && predictions.length > 0) {
        const predictionSeries = chartRef.current.addSeries(LineSeries, {
          color: colors.predictionLine,
          lineWidth: 2,
          lineStyle: 2, // Dashed
          crosshairMarkerVisible: false,
          lastValueVisible: false,
          priceLineVisible: false,
        });
        predictionSeriesRef.current = predictionSeries as ISeriesApi<'Line'>;
      }
    }

    if (predictionSeriesRef.current && predictions && predictions.length > 0) {
      const predictionData: LineData<Time>[] = predictions.map((p) => ({
        time: p.time as unknown as Time,
        value: p.value,
      }));

      predictionSeriesRef.current.setData(predictionData);
    }
  }, [predictions, colors]);

  // Update colors when darkMode changes
  useEffect(() => {
    if (!candlestickSeriesRef.current || !volumeSeriesRef.current || !chartRef.current) return;

    candlestickSeriesRef.current.applyOptions({
      upColor: colors.upColor,
      downColor: colors.downColor,
      wickUpColor: colors.wickUpColor,
      wickDownColor: colors.wickDownColor,
    });

    chartRef.current.applyOptions({
      layout: {
        background: { type: ColorType.Solid, color: colors.background },
        textColor: colors.textColor,
      },
      grid: {
        vertLines: { color: colors.gridLines },
        horzLines: { color: colors.gridLines },
      },
    });
  }, [darkMode, colors]);

  return (
    <div className="relative w-full">
      {/* Chart container */}
      <div
        ref={chartContainerRef}
        className="w-full"
        style={{ height: typeof height === 'number' ? height : height }}
      />

      {/* Hovered data tooltip */}
      {hoveredData && (
        <div className="absolute top-2 left-2 z-10 bg-card/90 backdrop-blur-sm border border-border rounded-lg px-3 py-2 text-xs">
          <div className="grid grid-cols-2 gap-x-4 gap-y-1">
            <span className="text-muted-foreground">O:</span>
            <span className="font-mono">{hoveredData.open.toFixed(2)}</span>
            <span className="text-muted-foreground">H:</span>
            <span className="font-mono">{hoveredData.high.toFixed(2)}</span>
            <span className="text-muted-foreground">L:</span>
            <span className="font-mono">{hoveredData.low.toFixed(2)}</span>
            <span className="text-muted-foreground">C:</span>
            <span className={`font-mono ${hoveredData.close >= hoveredData.open ? 'text-green-500' : 'text-red-500'}`}>
              {hoveredData.close.toFixed(2)}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export default CandlestickChart;
