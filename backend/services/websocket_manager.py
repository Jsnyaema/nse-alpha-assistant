"""
WebSocket Manager - Manages WebSocket connections for real-time data
"""

from fastapi import WebSocket
from typing import Dict, Set, List
import json
import asyncio
try:
    from backend.services.market_data import MarketDataService
except ImportError:
    from services.market_data import MarketDataService


class WebSocketManager:
    """Manages WebSocket connections and subscriptions"""

    def __init__(self):
        self.active_connections: List[WebSocket] = []
        self.subscriptions: Dict[str, Set[WebSocket]] = {}  # ticker -> set of websockets
        self.market_data_service = MarketDataService()
        self.broadcast_task = None

    async def connect(self, websocket: WebSocket):
        """Accept new WebSocket connection"""
        await websocket.accept()
        self.active_connections.append(websocket)

        # Start broadcast task if not running
        if self.broadcast_task is None:
            self.broadcast_task = asyncio.create_task(self._broadcast_loop())

    def disconnect(self, websocket: WebSocket):
        """Remove WebSocket connection"""
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)

        # Remove from all subscriptions
        for ticker, subscribers in self.subscriptions.items():
            subscribers.discard(websocket)

    async def subscribe(self, websocket: WebSocket, ticker: str):
        """Subscribe websocket to ticker updates"""
        if ticker not in self.subscriptions:
            self.subscriptions[ticker] = set()
        self.subscriptions[ticker].add(websocket)

    async def unsubscribe(self, websocket: WebSocket, ticker: str):
        """Unsubscribe websocket from ticker updates"""
        if ticker in self.subscriptions:
            self.subscriptions[ticker].discard(websocket)

    async def _broadcast_loop(self):
        """Continuously broadcast market data updates"""
        while True:
            try:
                await asyncio.sleep(1)  # Update every second

                # Get quotes for all subscribed tickers
                for ticker, subscribers in list(self.subscriptions.items()):
                    if not subscribers:
                        continue

                    quote = await self.market_data_service.get_quote(ticker)
                    if quote:
                        message = json.dumps(quote)

                        # Send to all subscribers
                        disconnected = []
                        for ws in subscribers:
                            try:
                                await ws.send_text(message)
                            except Exception:
                                disconnected.append(ws)

                        # Remove disconnected websockets
                        for ws in disconnected:
                            self.disconnect(ws)

            except Exception as e:
                print(f"Broadcast error: {e}")
                await asyncio.sleep(5)
