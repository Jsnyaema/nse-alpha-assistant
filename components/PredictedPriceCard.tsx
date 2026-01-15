'use client';

import { useState, useEffect } from 'react';
import { TrendingUp, TrendingDown, Brain, Activity } from 'lucide-react';
import { API_BASE_URL } from '@/lib/config';

interface PredictionData {
  ticker: string;
  current_price: number;
  predicted_price: number;
  change: number;
  change_percent: number;
  confidence: number;
  timestamp: string;
  model_type: string;
}

export default function PredictedPriceCard({ ticker = 'SCOM' }: { ticker?: string }) {
  const [prediction, setPrediction] = useState<PredictionData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchPrediction = async () => {
      try {
        if (!API_BASE_URL) {
          throw new Error('API base URL is not configured');
        }

        const response = await fetch(`${API_BASE_URL}/api/predict/${ticker}`, {
          method: 'POST',
        });
        if (!response.ok) throw new Error('Failed to fetch prediction');
        
        const data = await response.json();
        setPrediction(data);
        setError(null);
      } catch (err) {
        setError('Unable to load prediction');
        console.error('Prediction error:', err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchPrediction();
    
    // Refresh every 30 seconds
    const interval = setInterval(fetchPrediction, 30000);
    return () => clearInterval(interval);
  }, [ticker]);

  if (isLoading) {
    return (
      <div className="bg-navy/50 border border-neutral/20 rounded-lg p-6 backdrop-blur-sm">
        <div className="flex items-center justify-center h-32">
          <div className="flex items-center gap-2 text-neutral/60">
            <Activity className="animate-pulse" size={20} />
            <span>Loading AI prediction...</span>
          </div>
        </div>
      </div>
    );
  }

  if (error || !prediction) {
    return (
      <div className="bg-navy/50 border border-neutral/20 rounded-lg p-6 backdrop-blur-sm">
        <div className="flex items-center gap-2 text-red-400">
          <TrendingDown size={20} />
          <span>{error}</span>
        </div>
      </div>
    );
  }

  const isPositive = prediction.change >= 0;
  const confidenceLevel = prediction.confidence > 0.8 ? 'High' : prediction.confidence > 0.6 ? 'Medium' : 'Low';
  const confidenceColor = prediction.confidence > 0.8 ? 'text-green-400' : prediction.confidence > 0.6 ? 'text-yellow-400' : 'text-red-400';

  return (
    <div className="bg-navy/50 border border-neutral/20 rounded-lg p-6 backdrop-blur-sm">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Brain className="text-blue-400" size={20} />
          <h3 className="text-lg font-semibold text-white">AI Price Prediction</h3>
        </div>
        <div className="text-xs text-neutral/60 bg-neutral/20 px-2 py-1 rounded">
          {prediction.model_type}
        </div>
      </div>

      <div className="space-y-4">
        {/* Current vs Predicted Price */}
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-neutral/60">Current Price</p>
            <p className="text-xl font-mono font-semibold text-white">
              KES {prediction.current_price.toFixed(2)}
            </p>
          </div>
          <div className="text-center">
            <div className={`flex items-center gap-1 ${isPositive ? 'text-green-400' : 'text-red-400'}`}>
              {isPositive ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
              <span className="text-sm font-semibold">
                {isPositive ? '+' : ''}{prediction.change_percent.toFixed(2)}%
              </span>
            </div>
          </div>
          <div className="text-right">
            <p className="text-sm text-neutral/60">Predicted</p>
            <p className="text-xl font-mono font-semibold text-blue-400">
              KES {prediction.predicted_price.toFixed(2)}
            </p>
          </div>
        </div>

        {/* Confidence Level */}
        <div className="border-t border-neutral/20 pt-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-neutral/60">Model Confidence</span>
            <span className={`text-sm font-semibold ${confidenceColor}`}>
              {confidenceLevel} ({(prediction.confidence * 100).toFixed(0)}%)
            </span>
          </div>
          <div className="w-full bg-neutral/20 rounded-full h-2">
            <div
              className={`h-full rounded-full transition-all ${
                prediction.confidence > 0.8 ? 'bg-green-400' : 
                prediction.confidence > 0.6 ? 'bg-yellow-400' : 'bg-red-400'
              }`}
              style={{ width: `${prediction.confidence * 100}%` }}
            />
          </div>
        </div>

        {/* Additional Info */}
        <div className="text-xs text-neutral/50 text-center">
          <p>Next trading day prediction based on 60-day LSTM analysis</p>
          <p className="mt-1">Updated: {new Date(prediction.timestamp).toLocaleTimeString()}</p>
        </div>
      </div>
    </div>
  );
}
