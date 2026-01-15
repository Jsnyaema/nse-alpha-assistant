'use client';

import { Quote, Signal } from '@/types/advisory';
import { format } from 'date-fns';

interface QuoteTileProps {
  quote: Quote;
  onClick?: () => void;
}

export default function QuoteTile({ quote, onClick }: QuoteTileProps) {
  const isPositive = quote.change >= 0;
  const signalColors: Record<Signal, string> = {
    BUY: 'border-bullish bg-bullish/10',
    SELL: 'border-bearish bg-bearish/10',
    HOLD: 'border-neutral bg-neutral/10',
    WATCH: 'border-yellow-500 bg-yellow-500/10',
  };

  return (
    <div
      className={`p-4 rounded-lg border-2 bg-navy/50 backdrop-blur-sm cursor-pointer transition-all hover:scale-105 ${
        quote.signal ? signalColors[quote.signal] : 'border-neutral/30'
      }`}
      onClick={onClick}
    >
      <div className="flex justify-between items-start mb-2">
        <div>
          <h3 className="text-xl font-bold font-mono">{quote.ticker}</h3>
          <p className="text-sm text-neutral/70">
            {format(new Date(quote.lastUpdate), 'HH:mm:ss')}
          </p>
        </div>
        {quote.signal && (
          <span
            className={`px-2 py-1 rounded text-xs font-semibold ${
              quote.signal === 'BUY'
                ? 'bg-bullish text-white'
                : quote.signal === 'SELL'
                ? 'bg-bearish text-white'
                : 'bg-neutral text-navy'
            }`}
          >
            {quote.signal}
          </span>
        )}
      </div>

      <div className="space-y-1">
        <div className="flex justify-between items-center">
          <span className="text-sm text-neutral/70">Price</span>
          <span className="text-lg font-mono font-semibold">
            KES {quote.price.toFixed(2)}
          </span>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-sm text-neutral/70">Change</span>
          <span
            className={`font-mono font-semibold ${
              isPositive ? 'text-bullish' : 'text-bearish'
            }`}
          >
            {isPositive ? '+' : ''}
            {quote.change.toFixed(2)} ({isPositive ? '+' : ''}
            {quote.changePercent.toFixed(2)}%)
          </span>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-sm text-neutral/70">Volume</span>
          <span className="text-sm font-mono">
            {quote.volume.toLocaleString()}
          </span>
        </div>
        {quote.confidence !== undefined && (
          <div className="flex justify-between items-center">
            <span className="text-sm text-neutral/70">Confidence</span>
            <span className="text-sm font-mono">
              {(quote.confidence * 100).toFixed(1)}%
            </span>
          </div>
        )}
        {quote.risk_score !== undefined && (
          <div className="flex justify-between items-center">
            <span className="text-sm text-neutral/70">Risk Score</span>
            <div className="flex items-center gap-2">
              <div className="w-16 h-2 bg-neutral/20 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all ${
                    quote.risk_score < 30
                      ? 'bg-bullish'
                      : quote.risk_score < 70
                      ? 'bg-yellow-500'
                      : 'bg-bearish'
                  }`}
                  style={{ width: `${quote.risk_score}%` }}
                />
              </div>
              <span className="text-sm font-mono">
                {quote.risk_score.toFixed(0)}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
