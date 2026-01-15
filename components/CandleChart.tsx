'use client';

import { useEffect, useRef } from 'react';
import { createChart, IChartApi, ISeriesApi, ColorType } from 'lightweight-charts';
import { calculateSMA } from '@/lib/indicators';

interface CandleData {
  time: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

interface CandleChartProps {
  data: CandleData[];
  ticker: string;
}

export default function CandleChart({ data, ticker }: CandleChartProps) {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);

  useEffect(() => {
    if (!chartContainerRef.current) return;

    const chart = createChart(chartContainerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: '#0f172a' },
        textColor: '#ffffff',
      },
      grid: {
        vertLines: { color: '#1e293b' },
        horzLines: { color: '#1e293b' },
      },
      width: chartContainerRef.current.clientWidth,
      height: 500,
    });

    const candlestickSeries = chart.addCandlestickSeries({
      upColor: '#10b981',
      downColor: '#f43f5e',
      borderVisible: false,
      wickUpColor: '#10b981',
      wickDownColor: '#f43f5e',
    });

    const sma20 = chart.addLineSeries({
      color: '#10b981',
      lineWidth: 2,
    });

    const sma50 = chart.addLineSeries({
      color: '#94a3b8',
      lineWidth: 2,
    });

    const formattedData = data.map((d) => ({
      time: d.time as any,
      open: d.open,
      high: d.high,
      low: d.low,
      close: d.close,
    }));

    candlestickSeries.setData(formattedData);

    const sma20Data = calculateSMA(
      data.map((d) => ({ time: d.time, close: d.close })),
      20
    ).map((p) => ({ time: p.time as any, value: p.value }));
    const sma50Data = calculateSMA(
      data.map((d) => ({ time: d.time, close: d.close })),
      50
    ).map((p) => ({ time: p.time as any, value: p.value }));

    sma20.setData(sma20Data);
    sma50.setData(sma50Data);

    chart.timeScale().fitContent();

    chartRef.current = chart;
    seriesRef.current = candlestickSeries;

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
    };
  }, [data, ticker]);

  return (
    <div className="w-full">
      <div className="mb-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-xl font-semibold font-mono">{ticker}</h3>
          <div className="flex items-center gap-3 text-xs text-neutral/70">
            <span className="flex items-center gap-2">
              <span className="h-0.5 w-6 bg-bullish" /> SMA 20
            </span>
            <span className="flex items-center gap-2">
              <span className="h-0.5 w-6 bg-neutral" /> SMA 50
            </span>
          </div>
        </div>
      </div>
      <div ref={chartContainerRef} className="w-full" />
    </div>
  );
}
