import json
import os
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler

import requests
import yfinance as yf


def _get_env(name: str) -> str:
    value = os.environ.get(name)
    return value.strip() if value else ""


def _json_response(handler: BaseHTTPRequestHandler, status: int, payload: dict) -> None:
    body = json.dumps(payload).encode("utf-8")
    handler.send_response(status)
    handler.send_header("Content-Type", "application/json")
    handler.send_header("Content-Length", str(len(body)))
    handler.end_headers()
    handler.wfile.write(body)


def _fetch_quotes(yahoo_symbols: list[str]) -> list[dict]:
    rows: list[dict] = []
    now_iso = datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")

    for yahoo_symbol in yahoo_symbols:
        t = yf.Ticker(yahoo_symbol)
        info = {}
        try:
            info = t.info or {}
        except Exception:
            info = {}

        name = info.get("shortName") or info.get("longName") or yahoo_symbol

        try:
            hist = t.history(period="2d", interval="1d")
            if hist is None or len(hist) == 0:
                continue

            last_close = float(hist["Close"].iloc[-1])
            prev_close = float(hist["Close"].iloc[-2]) if len(hist) > 1 else last_close
            change_pct = ((last_close - prev_close) / prev_close * 100.0) if prev_close else 0.0
        except Exception:
            continue

        symbol = yahoo_symbol
        if symbol.endswith(".NR"):
            symbol = symbol[: -len(".NR")]

        rows.append(
            {
                "symbol": symbol,
                "name": name,
                "last_price": last_close,
                "change_pct": round(change_pct, 4),
                "last_updated": now_iso,
            }
        )

    return rows


def _supabase_upsert(supabase_url: str, supabase_key: str, rows: list[dict]) -> tuple[bool, str]:
    if not rows:
        return True, "no_rows"

    endpoint = supabase_url.rstrip("/") + "/rest/v1/stocks?on_conflict=symbol"
    headers = {
        "apikey": supabase_key,
        "Authorization": f"Bearer {supabase_key}",
        "Content-Type": "application/json",
        "Prefer": "resolution=merge-duplicates,return=representation",
    }

    try:
        resp = requests.post(endpoint, headers=headers, data=json.dumps(rows), timeout=30)
        if 200 <= resp.status_code < 300:
            return True, "ok"
        return False, f"supabase_http_{resp.status_code}:{resp.text[:500]}"
    except Exception as e:
        return False, f"supabase_error:{str(e)}"


def _supabase_fetch_symbols(supabase_url: str, supabase_key: str) -> list[str]:
    endpoint = supabase_url.rstrip("/") + "/rest/v1/stocks?select=symbol&limit=200"
    headers = {
        "apikey": supabase_key,
        "Authorization": f"Bearer {supabase_key}",
    }

    try:
        resp = requests.get(endpoint, headers=headers, timeout=20)
        if not (200 <= resp.status_code < 300):
            return []

        payload = resp.json()
        if not isinstance(payload, list):
            return []

        out: list[str] = []
        for row in payload:
            if not isinstance(row, dict):
                continue
            sym = row.get("symbol")
            if isinstance(sym, str) and sym.strip():
                out.append(sym.strip())
        return out
    except Exception:
        return []


class handler(BaseHTTPRequestHandler):
    def do_GET(self):
        cron_secret = _get_env("CRON_SECRET")
        if cron_secret:
            auth = self.headers.get("authorization") or self.headers.get("Authorization") or ""
            if auth != f"Bearer {cron_secret}":
                _json_response(self, 401, {"ok": False, "error": "unauthorized"})
                return

        supabase_url = _get_env("SUPABASE_URL") or _get_env("NEXT_PUBLIC_SUPABASE_URL")
        supabase_key = (
            _get_env("SUPABASE_SERVICE_ROLE_KEY")
            or _get_env("SUPABASE_ANON_KEY")
            or _get_env("NEXT_PUBLIC_SUPABASE_ANON_KEY")
        )

        if not supabase_url:
            _json_response(self, 500, {"ok": False, "error": "missing_supabase_url"})
            return

        if not supabase_key:
            _json_response(self, 500, {"ok": False, "error": "missing_supabase_key"})
            return

        raw_symbols = _get_env("NSE_NR_SYMBOLS")
        if raw_symbols:
            yahoo_symbols = [s.strip() for s in raw_symbols.split(",") if s.strip()]
        else:
            base_symbols = _supabase_fetch_symbols(supabase_url, supabase_key)
            if base_symbols:
                yahoo_symbols = [
                    s if "." in s else f"{s}.NR" for s in base_symbols
                ]
            else:
                yahoo_symbols = [
                    "SCOM.NR",
                    "EQTY.NR",
                    "KCB.NR",
                    "COOP.NR",
                    "ABSA.NR",
                    "NCBA.NR",
                ]

        try:
            rows = _fetch_quotes(yahoo_symbols)
        except Exception as e:
            _json_response(self, 500, {"ok": False, "error": f"fetch_failed:{str(e)}"})
            return

        ok, msg = _supabase_upsert(supabase_url, supabase_key, rows)
        if not ok:
            _json_response(self, 500, {"ok": False, "error": msg, "rows": len(rows)})
            return

        _json_response(
            self,
            200,
            {
                "ok": True,
                "rows": len(rows),
                "symbols": [r["symbol"] for r in rows],
                "last_updated": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
            },
        )
