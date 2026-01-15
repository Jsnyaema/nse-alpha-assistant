'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import CandleChart from '@/components/CandleChart';
import OrderSimulator from '@/components/OrderSimulator';
import { Advisory } from '@/types/advisory';
import { useRouter } from 'next/navigation';
import { API_BASE_URL } from '@/lib/config';
import Skeleton from '@/components/Skeleton';

export default function TickerPage() {
  const params = useParams();
  const router = useRouter();
  const symbol = params.symbol as string;
  const [advisory, setAdvisory] = useState<Advisory | null>(null);
  const [candleData, setCandleData] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadTickerData = async () => {
      try {
        // Fetch advisory from API
        const response = await fetch(`${API_BASE_URL}/api/advisory/${symbol}`);
        if (response.ok) {
          const data = await response.json();
          setAdvisory(data);
        }

        // Generate mock candle data
        const mockCandles = [];
        const basePrice = 75;
        for (let i = 30; i >= 0; i--) {
          const date = new Date();
          date.setDate(date.getDate() - i);
          const open = basePrice + (Math.random() - 0.5) * 5;
          const close = open + (Math.random() - 0.5) * 3;
          const high = Math.max(open, close) + Math.random() * 2;
          const low = Math.min(open, close) - Math.random() * 2;

          mockCandles.push({
            time: date.toISOString().split('T')[0],
            open,
            high,
            low,
            close,
            volume: Math.floor(Math.random() * 1000000),
          });
        }
        setCandleData(mockCandles);
        setIsLoading(false);
      } catch (error) {
        console.error('Error loading ticker data:', error);
        setIsLoading(false);
      }
    };

    if (symbol) {
      loadTickerData();
    }
  }, [symbol]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-navy">
        <header className="bg-navy/80 backdrop-blur-sm border-b border-slate-800/60 p-6">
          <div className="max-w-7xl mx-auto flex items-center gap-4">
            <div className="h-10 w-24 rounded bg-slate-900/50 border border-slate-800/60" />
            <div className="h-9 w-40 rounded bg-slate-900/50 border border-slate-800/60" />
          </div>
        </header>

        <main className="max-w-7xl mx-auto p-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
            <div className="lg:col-span-2 bg-slate-900/50 backdrop-blur-sm border border-slate-800/60 rounded-2xl p-6">
              <Skeleton className="h-6 w-32 mb-4" />
              <Skeleton className="h-[500px] w-full" />
            </div>

            <div className="bg-slate-900/50 backdrop-blur-sm border border-slate-800/60 rounded-2xl p-6">
              <Skeleton className="h-6 w-40 mb-4" />
              <Skeleton className="h-10 w-full mb-3" />
              <Skeleton className="h-10 w-full mb-3" />
              <Skeleton className="h-10 w-full" />
            </div>
          </div>

          <div className="bg-slate-900/50 backdrop-blur-sm border border-slate-800/60 rounded-2xl p-6">
            <Skeleton className="h-6 w-44 mb-4" />
            <Skeleton className="h-4 w-full mb-2" />
            <Skeleton className="h-4 w-11/12 mb-2" />
            <Skeleton className="h-4 w-10/12" />
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-navy">
      <header className="bg-navy/80 backdrop-blur-sm border-b border-neutral/20 p-6">
        <div className="max-w-7xl mx-auto flex items-center gap-4">
          <button
            onClick={() => router.back()}
            className="px-4 py-2 bg-neutral/20 rounded hover:bg-neutral/30"
          >
            ← Back
          </button>
          <h1 className="text-3xl font-bold font-mono">{symbol}</h1>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          <div className="lg:col-span-2">
            <div className="bg-navy/50 backdrop-blur-sm border border-neutral/20 rounded-lg p-6">
              <CandleChart data={candleData} ticker={symbol} />
            </div>
          </div>

          <div>
            {advisory ? (
              <OrderSimulator advisory={advisory} />
            ) : (
              <div className="bg-navy/50 backdrop-blur-sm border border-neutral/20 rounded-lg p-6">
                <p className="text-neutral/50">No advisory available</p>
              </div>
            )}
          </div>
        </div>

        {advisory && (
          <div className="bg-navy/50 backdrop-blur-sm border border-neutral/20 rounded-lg p-6">
            <h2 className="text-xl font-semibold mb-4">Advisory Details</h2>
            <div className="space-y-3">
              <div>
                <h3 className="text-sm text-neutral/70 mb-1">Signal</h3>
                <p className="font-mono text-lg">{advisory.signal}</p>
              </div>
              <div>
                <h3 className="text-sm text-neutral/70 mb-1">Confidence</h3>
                <p className="font-mono">
                  {(advisory.confidence * 100).toFixed(1)}%
                </p>
              </div>
              <div>
                <h3 className="text-sm text-neutral/70 mb-1">Rationale</h3>
                <ul className="list-disc list-inside space-y-1">
                  {advisory.rationale.map((r, idx) => (
                    <li key={idx} className="text-sm">
                      {r}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="text-sm text-neutral/70 mb-1">Model Summary</h3>
                <div className="bg-navy rounded p-3 font-mono text-sm">
                  <p>Type: {advisory.model_summary.model_type}</p>
                  <p>
                    Expected Return: {advisory.model_summary.expected_return_pct.toFixed(2)}%
                  </p>
                  <p>
                    Std Dev: {advisory.model_summary.std_dev_pct.toFixed(2)}%
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
