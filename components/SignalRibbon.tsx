'use client';

import { Advisory } from '@/types/advisory';
import { format } from 'date-fns';

interface SignalRibbonProps {
  advisories: Advisory[];
}

export default function SignalRibbon({ advisories }: SignalRibbonProps) {
  const sortedAdvisories = [...advisories].sort(
    (a, b) => b.confidence - a.confidence
  );

  return (
    <div className="bg-navy/80 backdrop-blur-sm border-b border-neutral/20 p-4">
      <div className="flex items-center gap-2 mb-3">
        <h2 className="text-lg font-semibold">Active Signals</h2>
        <span className="text-sm text-neutral/70">
          {advisories.length} active
        </span>
      </div>
      <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-neutral/30 scrollbar-track-transparent">
        {sortedAdvisories.map((advisory, idx) => (
          <div
            key={`${advisory.ticker}-${idx}`}
            className={`min-w-[280px] p-3 rounded-lg border-2 ${
              advisory.signal === 'BUY'
                ? 'border-bullish bg-bullish/10'
                : advisory.signal === 'SELL'
                ? 'border-bearish bg-bearish/10'
                : 'border-neutral bg-neutral/10'
            }`}
          >
            <div className="flex justify-between items-start mb-2">
              <div>
                <span className="font-mono font-bold text-lg">
                  {advisory.ticker}
                </span>
                <p className="text-xs text-neutral/70">
                  {format(new Date(advisory.timestamp_iso), 'HH:mm:ss')}
                </p>
              </div>
              <span
                className={`px-2 py-1 rounded text-xs font-semibold ${
                  advisory.signal === 'BUY'
                    ? 'bg-bullish text-white'
                    : advisory.signal === 'SELL'
                    ? 'bg-bearish text-white'
                    : 'bg-neutral text-navy'
                }`}
              >
                {advisory.signal}
              </span>
            </div>
            <div className="space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-neutral/70">Price:</span>
                <span className="font-mono">KES {advisory.price.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral/70">Target:</span>
                <span className="font-mono text-bullish">
                  KES {advisory.target_price.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral/70">Stop Loss:</span>
                <span className="font-mono text-bearish">
                  KES {advisory.stop_loss.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral/70">Confidence:</span>
                <span className="font-mono">
                  {(advisory.confidence * 100).toFixed(1)}%
                </span>
              </div>
            </div>
          </div>
        ))}
        {advisories.length === 0 && (
          <div className="text-center text-neutral/50 py-8 w-full">
            No active signals
          </div>
        )}
      </div>
    </div>
  );
}
