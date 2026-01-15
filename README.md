# NSE Alpha Assistant

Real-time NSE market data, predictive signals, and risk analytics platform.

## ⚠️ Disclaimer

**Not a licensed financial advisor under CMA. This platform is for educational purposes only. Always consult a licensed financial advisor before making investment decisions. Prioritize capital preservation.**

## Features

- **Real-time Market Data**: Live NSE tick data with <5s latency
- **ML-Powered Predictions**: LSTM (short-term), XGBoost (medium-term), FinBERT (sentiment)
- **Advisory Generation**: Strict JSON schema following decision matrix
- **Risk Management**: Kelly Criterion variant, position sizing, stop-loss calculation
- **Portfolio Tracking**: Holdings, P&L, transaction logs
- **Backtest Engine**: Historical strategy testing
- **WebSocket Support**: Real-time data streaming

## Tech Stack

### Frontend
- Next.js 14 (App Router)
- TypeScript
- Tailwind CSS
- Lightweight Charts
- Supabase (Auth & Database)

### Backend
- FastAPI (Python)
- WebSockets
- Celery (Background tasks)
- Redis
- ML Models (LSTM, XGBoost, FinBERT)

## Setup

### Prerequisites
- Node.js 18+
- Python 3.10+
- Redis
- Supabase account

### Frontend Setup

```bash
npm install
npm run dev
```

### Backend Setup

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload
```

### Celery Worker

```bash
celery -A celery_app worker --loglevel=info
```

### Celery Beat (Scheduler)

```bash
celery -A celery_app beat --loglevel=info
```

## Environment Variables

Create `.env.local` for frontend:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_WS_URL=ws://localhost:8001
```

Create `.env` for backend:

```env
REDIS_URL=redis://localhost:6379/0
SUPABASE_URL=your_supabase_url
SUPABASE_KEY=your_supabase_key
```

## Database Schema

Run `supabase/schema.sql` in your Supabase SQL editor to create the required tables.

## API Endpoints

- `GET /api/quote/{ticker}` - Get real-time quote
- `GET /api/advisory/{ticker}` - Generate advisory
- `POST /api/backtest` - Run backtest
- `GET /api/market/indices` - Get NSE indices
- `WS /ws` - WebSocket for real-time data

## Advisory Schema

All advisories follow a strict JSON schema:

```json
{
  "timestamp_iso": "2024-01-01T12:00:00Z",
  "ticker": "SCOM",
  "price": 75.50,
  "signal": "BUY",
  "confidence": 0.85,
  "target_price": 80.00,
  "stop_loss": 72.00,
  "time_horizon_days": 30,
  "rationale": ["Positive expected return", "High confidence"],
  "model_summary": {
    "model_type": "XGBoost",
    "expected_return_pct": 5.5,
    "std_dev_pct": 6.2
  },
  "recommended_size_pct_of_portfolio": 10.0,
  "alerts": ["High confidence signal"],
  "explainability": ["LSTM: RSI 0.3", "Sentiment: 0.65"]
}
```

## Decision Matrix

- **BUY**: Confidence > 0.75 AND Reward/Risk > 2.0
- **SELL**: Confidence > 0.75 (downside) OR Stop-Loss Hit
- **HOLD**: Confidence < 0.60 OR Conflicting signals
- **WATCH**: High confidence but low reward/risk

## Risk Management

- Position sizing: Kelly Criterion variant (RiskScaler = 0.5)
- Stop loss: Price - (2 * ATR_14)
- Max concentration: 15% per ticker

## Market Hours

NSE Trading Hours: 09:30 - 15:00 EAT

## License

MIT
