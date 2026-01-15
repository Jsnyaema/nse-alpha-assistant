export type Signal = 'BUY' | 'SELL' | 'HOLD' | 'WATCH';

export interface ModelSummary {
  model_type: string;
  expected_return_pct: number;
  std_dev_pct: number;
}

export interface Advisory {
  timestamp_iso: string;
  ticker: string;
  price: number;
  signal: Signal;
  confidence: number;
  target_price: number;
  stop_loss: number;
  time_horizon_days: number;
  rationale: string[];
  model_summary: ModelSummary;
  recommended_size_pct_of_portfolio: number;
  alerts: string[];
  explainability: string[];
  risk_score: number;
}

export interface Quote {
  ticker: string;
  price: number;
  change: number;
  changePercent: number;
  volume: number;
  lastUpdate: string;
  signal?: Signal;
  confidence?: number;
  risk_score?: number;
}
