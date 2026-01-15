'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Navigation from '@/components/Navigation';
import { API_BASE_URL } from '@/lib/config';
import Skeleton from '@/components/Skeleton';

interface BacktestResult {
  startDate: string;
  endDate: string;
  initialCapital: number;
  finalCapital: number;
  totalReturn: number;
  totalReturnPercent: number;
  sharpeRatio: number;
  maxDrawdown: number;
  winRate: number;
  trades: number;
}

export default function BacktestPage() {
  const router = useRouter();
  const [ticker, setTicker] = useState('SCOM');
  const [startDate, setStartDate] = useState('2023-01-01');
  const [endDate, setEndDate] = useState('2024-01-01');
  const [initialCapital, setInitialCapital] = useState(100000);
  const [isRunning, setIsRunning] = useState(false);
  const [result, setResult] = useState<BacktestResult | null>(null);

  const runBacktest = async () => {
    setIsRunning(true);
    try {
      // Call API endpoint
      const response = await fetch(
        `${API_BASE_URL}/api/backtest`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ticker,
            start_date: startDate,
            end_date: endDate,
            initial_capital: initialCapital,
          }),
        }
      );

      if (response.ok) {
        const data = await response.json();
        const normalized: BacktestResult = {
          startDate: data.startDate ?? data.start_date,
          endDate: data.endDate ?? data.end_date,
          initialCapital: data.initialCapital ?? data.initial_capital,
          finalCapital: data.finalCapital ?? data.final_capital,
          totalReturn: data.totalReturn ?? data.total_return,
          totalReturnPercent: data.totalReturnPercent ?? data.total_return_percent,
          sharpeRatio: data.sharpeRatio ?? data.sharpe_ratio,
          maxDrawdown: data.maxDrawdown ?? data.max_drawdown,
          winRate: data.winRate ?? data.win_rate,
          trades: data.trades,
        };

        setResult(normalized);
      }
    } catch (error) {
      console.error('Error running backtest:', error);
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div className="min-h-screen bg-navy">
      <header className="bg-navy/80 backdrop-blur-sm border-b border-neutral/20 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center gap-4 mb-4">
            <button
              onClick={() => router.push('/')}
              className="px-4 py-2 bg-neutral/20 rounded hover:bg-neutral/30"
            >
              ← Dashboard
            </button>
            <h1 className="text-3xl font-bold">Backtest Engine</h1>
          </div>
        </div>
      </header>

      <Navigation />

      <main className="max-w-7xl mx-auto p-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-navy/50 backdrop-blur-sm border border-neutral/20 rounded-lg p-6">
            <h2 className="text-xl font-semibold mb-4">Parameters</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-neutral/70 mb-2">
                  Ticker
                </label>
                <input
                  type="text"
                  value={ticker}
                  onChange={(e) => setTicker(e.target.value.toUpperCase())}
                  className="w-full px-3 py-2 bg-navy border border-neutral/30 rounded font-mono"
                  placeholder="SCOM"
                />
              </div>
              <div>
                <label className="block text-sm text-neutral/70 mb-2">
                  Start Date
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-3 py-2 bg-navy border border-neutral/30 rounded font-mono"
                />
              </div>
              <div>
                <label className="block text-sm text-neutral/70 mb-2">
                  End Date
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-3 py-2 bg-navy border border-neutral/30 rounded font-mono"
                />
              </div>
              <div>
                <label className="block text-sm text-neutral/70 mb-2">
                  Initial Capital (KES)
                </label>
                <input
                  type="number"
                  value={initialCapital}
                  onChange={(e) =>
                    setInitialCapital(parseFloat(e.target.value))
                  }
                  className="w-full px-3 py-2 bg-navy border border-neutral/30 rounded font-mono"
                  min="1000"
                />
              </div>
              <button
                onClick={runBacktest}
                disabled={isRunning}
                className="w-full px-4 py-3 bg-bullish text-white rounded font-semibold hover:bg-bullish/80 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isRunning ? 'Running Backtest...' : 'Run Backtest'}
              </button>
            </div>
          </div>

          <div className="bg-navy/50 backdrop-blur-sm border border-neutral/20 rounded-lg p-6">
            <h2 className="text-xl font-semibold mb-4">Results</h2>
            {result ? (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-neutral/70 mb-1">
                      Initial Capital
                    </p>
                    <p className="font-mono text-lg">
                      KES {result.initialCapital.toLocaleString()}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-neutral/70 mb-1">Final Capital</p>
                    <p className="font-mono text-lg">
                      KES {result.finalCapital.toLocaleString()}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-neutral/70 mb-1">Total Return</p>
                    <p
                      className={`font-mono text-lg ${
                        result.totalReturn >= 0 ? 'text-bullish' : 'text-bearish'
                      }`}
                    >
                      {result.totalReturn >= 0 ? '+' : ''}
                      {result.totalReturn.toLocaleString()}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-neutral/70 mb-1">Return %</p>
                    <p
                      className={`font-mono text-lg ${
                        result.totalReturnPercent >= 0
                          ? 'text-bullish'
                          : 'text-bearish'
                      }`}
                    >
                      {result.totalReturnPercent >= 0 ? '+' : ''}
                      {result.totalReturnPercent.toFixed(2)}%
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-neutral/70 mb-1">Sharpe Ratio</p>
                    <p className="font-mono text-lg">
                      {result.sharpeRatio.toFixed(2)}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-neutral/70 mb-1">
                      Max Drawdown
                    </p>
                    <p className="font-mono text-lg text-bearish">
                      {result.maxDrawdown.toFixed(2)}%
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-neutral/70 mb-1">Win Rate</p>
                    <p className="font-mono text-lg">
                      {(result.winRate * 100).toFixed(1)}%
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-neutral/70 mb-1">Total Trades</p>
                    <p className="font-mono text-lg">{result.trades}</p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-12 text-neutral/50">
                {isRunning ? (
                  <div className="max-w-md mx-auto space-y-3">
                    <Skeleton className="h-6 w-40 mx-auto" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-11/12 mx-auto" />
                    <Skeleton className="h-4 w-10/12 mx-auto" />
                  </div>
                ) : (
                  'Configure parameters and run backtest to see results'
                )}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
