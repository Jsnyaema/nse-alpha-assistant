'use client';

import { useEffect, useState } from 'react';
import QuoteTile from '@/components/QuoteTile';
import SignalRibbon from '@/components/SignalRibbon';
import Navigation from '@/components/Navigation';
import ChatWindow from '@/components/ChatWindow';
import PredictedPriceCard from '@/components/PredictedPriceCard';
import { API_BASE_URL } from '@/lib/config';
import { Quote, Advisory } from '@/types/advisory';
import { useRouter } from 'next/navigation';

const SAMPLE_TICKERS = ['SCOM', 'EQTY', 'KCB', 'COOP', 'ABSA', 'NCBA'];

export default function Dashboard() {
  const router = useRouter();
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [advisories, setAdvisories] = useState<Advisory[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Load real data from backend API
    const loadInitialData = async () => {
      try {
        // Fetch quotes for all sample tickers
        const quotePromises = SAMPLE_TICKERS.map(async (ticker) => {
          const response = await fetch(`${API_BASE_URL}/api/quote/${ticker}`);
          if (!response.ok) throw new Error(`Failed to fetch ${ticker}`);
          const quote = await response.json();
          
          // Also get advisory for risk score and signal
          try {
            const advisoryResponse = await fetch(`${API_BASE_URL}/api/advisory/${ticker}`);
            if (advisoryResponse.ok) {
              const advisory = await advisoryResponse.json();
              return {
                ...quote,
                signal: advisory.signal,
                confidence: advisory.confidence,
                risk_score: advisory.risk_score,
              };
            }
          } catch (advisoryError) {
            console.warn(`Failed to fetch advisory for ${ticker}:`, advisoryError);
          }
          
          return quote;
        });

        const quotes = await Promise.all(quotePromises);
        setQuotes(quotes);
        setIsLoading(false);
      } catch (error) {
        console.error('Error loading data:', error);
        // Fallback to mock data if API fails
        const mockQuotes: Quote[] = SAMPLE_TICKERS.map((ticker) => ({
          ticker,
          price: Math.random() * 100 + 50,
          change: (Math.random() - 0.5) * 10,
          changePercent: (Math.random() - 0.5) * 5,
          volume: Math.floor(Math.random() * 1000000),
          lastUpdate: new Date().toISOString(),
        }));
        setQuotes(mockQuotes);
        setIsLoading(false);
      }
    };

    loadInitialData();

    // Set up real-time updates
    const interval = setInterval(() => {
      loadInitialData();
    }, 5000); // Update every 5 seconds

    return () => clearInterval(interval);
  }, []);

  const handleTickerClick = (ticker: string) => {
    router.push(`/ticker/${ticker}`);
  };

  return (
    <div className="min-h-screen bg-navy">
      <header className="bg-navy/80 backdrop-blur-sm border-b border-neutral/20 p-6">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-3xl font-bold mb-2">NSE Alpha Assistant</h1>
          <p className="text-neutral/70">
            Real-time market data, predictive signals, and risk analytics
          </p>
          <div className="mt-4 text-sm text-yellow-500/80">
            ⚠️ Not a licensed financial advisor under CMA. Educational purposes
            only. Prioritize capital preservation.
          </div>
        </div>
      </header>

      <Navigation />

      <SignalRibbon advisories={advisories} />

      <main className="max-w-7xl mx-auto p-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          <div className="lg:col-span-2">
            <h2 className="text-2xl font-semibold mb-4">Market Overview</h2>
            {isLoading ? (
              <div className="text-center py-12 text-neutral/50">
                Loading market data...
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {quotes.map((quote) => (
                  <QuoteTile
                    key={quote.ticker}
                    quote={quote}
                    onClick={() => handleTickerClick(quote.ticker)}
                  />
                ))}
              </div>
            )}
          </div>
          
          <div className="space-y-6">
            <PredictedPriceCard ticker="SCOM" />
          </div>
        </div>
      </main>
      
      <ChatWindow />
    </div>
  );
}
