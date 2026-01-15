"""
NSE Alpha Assistant - FastAPI Backend
Provides ML inference endpoints, WebSocket server, and advisory generation
"""

from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
from datetime import datetime, timedelta
import json
import asyncio
from contextlib import asynccontextmanager

from models.decision_engine import DecisionEngine
from models.advisory_generator import AdvisoryGenerator
from services.market_data import MarketDataService
from services.websocket_manager import WebSocketManager

# Initialize services
decision_engine = DecisionEngine()
advisory_generator = AdvisoryGenerator()
market_data_service = MarketDataService()
ws_manager = WebSocketManager()


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    await market_data_service.initialize()
    yield
    # Shutdown
    await market_data_service.cleanup()


app = FastAPI(
    title="NSE Alpha Assistant API",
    description="Real-time NSE market data, ML predictions, and advisory generation",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:3001"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Pydantic Models
class AdvisoryRequest(BaseModel):
    ticker: str
    price: Optional[float] = None


class BacktestRequest(BaseModel):
    ticker: str
    start_date: str
    end_date: str
    initial_capital: float


class AdvisoryResponse(BaseModel):
    timestamp_iso: str
    ticker: str
    price: float
    signal: str
    confidence: float
    target_price: float
    stop_loss: float
    time_horizon_days: int
    rationale: List[str]
    model_summary: Dict[str, Any]
    recommended_size_pct_of_portfolio: float
    alerts: List[str]
    explainability: List[str]
    risk_score: float


# API Endpoints
@app.get("/")
async def root():
    return {
        "message": "NSE Alpha Assistant API",
        "version": "1.0.0",
        "status": "operational",
    }


@app.get("/api/health")
async def health_check():
    return {"status": "healthy", "timestamp": datetime.utcnow().isoformat()}


@app.get("/api/quote/{ticker}")
async def get_quote(ticker: str):
    """Get real-time quote for a ticker"""
    quote = await market_data_service.get_quote(ticker.upper())
    if not quote:
        raise HTTPException(status_code=404, detail=f"Ticker {ticker} not found")
    return quote


@app.get("/api/advisory/{ticker}", response_model=AdvisoryResponse)
async def get_advisory(ticker: str):
    """Generate advisory for a ticker"""
    try:
        advisory = await advisory_generator.generate_advisory(ticker.upper())
        return advisory
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/advisory", response_model=AdvisoryResponse)
async def create_advisory(request: AdvisoryRequest):
    """Generate advisory with optional price override"""
    try:
        advisory = await advisory_generator.generate_advisory(
            request.ticker.upper(), price_override=request.price
        )
        return advisory
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/backtest")
async def run_backtest(request: BacktestRequest):
    """Run backtest for a ticker over a date range"""
    try:
        from services.backtest_engine import BacktestEngine

        engine = BacktestEngine()
        result = await engine.run_backtest(
            ticker=request.ticker.upper(),
            start_date=request.start_date,
            end_date=request.end_date,
            initial_capital=request.initial_capital,
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/market/indices")
async def get_indices():
    """Get NSE indices data"""
    indices = await market_data_service.get_indices()
    return indices


@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    """WebSocket endpoint for real-time market data"""
    await ws_manager.connect(websocket)
    try:
        while True:
            data = await websocket.receive_text()
            message = json.loads(data)

            if message.get("action") == "subscribe":
                ticker = message.get("ticker")
                if ticker:
                    await ws_manager.subscribe(websocket, ticker.upper())

            elif message.get("action") == "unsubscribe":
                ticker = message.get("ticker")
                if ticker:
                    await ws_manager.unsubscribe(websocket, ticker.upper())

    except WebSocketDisconnect:
        ws_manager.disconnect(websocket)
    except Exception as e:
        print(f"WebSocket error: {e}")
        ws_manager.disconnect(websocket)


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="0.0.0.0", port=8000)
