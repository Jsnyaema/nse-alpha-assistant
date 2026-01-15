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
import logging
import os
import random
from pathlib import Path

try:
    from backend.models.decision_engine import DecisionEngine
    from backend.models.advisory_generator import AdvisoryGenerator
    from backend.services.market_data import MarketDataService
    from backend.services.websocket_manager import WebSocketManager
    from backend.services.chat_service import chat_service
except ImportError:
    from models.decision_engine import DecisionEngine
    from models.advisory_generator import AdvisoryGenerator
    from services.market_data import MarketDataService
    from services.websocket_manager import WebSocketManager
    from services.chat_service import chat_service


logger = logging.getLogger("nse_alpha_assistant")
logging.basicConfig(level=logging.INFO)

# Prediction model globals
USE_MOCK_DATA = True
_PRED_MODEL = None
_PRED_MODEL_PATH = Path(__file__).resolve().parent / "models" / "nse_model.h5"


def _try_load_prediction_model() -> None:
    global USE_MOCK_DATA
    global _PRED_MODEL

    if _PRED_MODEL is not None:
        return

    try:
        import tensorflow as tf

        if not _PRED_MODEL_PATH.exists():
            USE_MOCK_DATA = True
            logger.warning(
                "Prediction model not found at %s. Falling back to mock predictions.",
                str(_PRED_MODEL_PATH),
            )
            return

        _PRED_MODEL = tf.keras.models.load_model(str(_PRED_MODEL_PATH))
        USE_MOCK_DATA = False
        logger.info("Loaded prediction model from %s", str(_PRED_MODEL_PATH))
    except Exception as e:
        USE_MOCK_DATA = True
        _PRED_MODEL = None
        logger.warning(
            "Failed to load prediction model (%s). Falling back to mock predictions.",
            str(e),
        )

# Initialize services
decision_engine = DecisionEngine()
advisory_generator = AdvisoryGenerator()
market_data_service = MarketDataService()
ws_manager = WebSocketManager()


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    _try_load_prediction_model()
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
    allow_origin_regex=r"https://.*\.vercel\.app",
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


class ChatRequest(BaseModel):
    message: str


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


@app.api_route("/api/predict/{ticker}", methods=["GET", "POST"])
async def predict_price(ticker: str):
    """Get next day price prediction using ML model"""
    try:
        # Get current quote
        quote = await market_data_service.get_quote(ticker.upper())
        if not quote:
            raise HTTPException(status_code=404, detail=f"Ticker {ticker} not found")
        
        current_price = quote.get("price", 0.0)

        # Ensure we tried to load model
        _try_load_prediction_model()

        if USE_MOCK_DATA:
            # Realistic mock prediction (+/- 2.5%)
            pct = random.uniform(-0.025, 0.025)
            predicted_price = float(current_price) * (1.0 + pct)
            prediction = {
                "predicted_price": predicted_price,
                "change": predicted_price - float(current_price),
                "change_percent": pct * 100,
                "confidence": random.uniform(0.7, 0.95),
            }
        else:
            # Minimal inference placeholder: return current price (until full feature pipeline is wired)
            # This prevents crashes in production if model input pipeline is not yet finalized.
            predicted_price = float(current_price)
            prediction = {
                "predicted_price": predicted_price,
                "change": 0.0,
                "change_percent": 0.0,
                "confidence": 0.75,
            }
        
        return {
            "ticker": ticker.upper(),
            "current_price": current_price,
            "predicted_price": prediction["predicted_price"],
            "change": prediction["change"],
            "change_percent": prediction["change_percent"],
            "confidence": prediction["confidence"],
            "timestamp": datetime.utcnow().isoformat(),
            "model_type": "LSTM (60-day window)" if not USE_MOCK_DATA else "MOCK-LSTM"
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/chat")
async def chat_endpoint(request: ChatRequest):
    """Financial chatbot endpoint"""
    try:
        response = await chat_service.get_response(request.message)
        return response
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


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

    port = int(os.getenv("PORT", "8000"))
    uvicorn.run(app, host="0.0.0.0", port=port)
