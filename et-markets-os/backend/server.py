#!/usr/bin/env python3
"""Local ET Markets OS prototype API and static app server."""

from __future__ import annotations

import json
import math
import os
import re
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
FRONTEND = ROOT / "frontend"
STORE = Path(os.environ.get("ET_MARKETS_STATE", ROOT / "backend" / "state.json"))
PORT = int(os.environ.get("PORT", "8001"))
CACHE_TTL = 45
cache = {}
cache_lock = threading.Lock()
store_lock = threading.Lock()

TICKERS = [
    {"symbol": "RELIANCE", "company": "Reliance Industries", "price": 1468.2, "change": 0.84, "pe": 24.1, "roce": 10.8, "debt": 0.42, "promoter": 50.3, "sector": "Energy", "rsi": 54, "return5y": 81, "risk": "Moderate"},
    {"symbol": "TCS", "company": "Tata Consultancy Services", "price": 3241.5, "change": -0.48, "pe": 25.8, "roce": 62.1, "debt": 0.01, "promoter": 71.7, "sector": "IT", "rsi": 47, "return5y": 92, "risk": "Low"},
    {"symbol": "INFY", "company": "Infosys", "price": 1582.4, "change": 1.13, "pe": 23.2, "roce": 38.4, "debt": 0.04, "promoter": 14.7, "sector": "IT", "rsi": 59, "return5y": 102, "risk": "Low"},
    {"symbol": "HDFCBANK", "company": "HDFC Bank", "price": 1742.8, "change": 0.32, "pe": 19.6, "roce": 7.2, "debt": 5.8, "promoter": 0, "sector": "Banking", "rsi": 51, "return5y": 72, "risk": "Moderate"},
    {"symbol": "ITC", "company": "ITC", "price": 418.75, "change": -0.21, "pe": 26.8, "roce": 35.4, "debt": 0.02, "promoter": 0, "sector": "FMCG", "rsi": 43, "return5y": 74, "risk": "Low"},
    {"symbol": "LT", "company": "Larsen & Toubro", "price": 3628.6, "change": 1.72, "pe": 34.2, "roce": 15.6, "debt": 1.12, "promoter": 0, "sector": "Industrials", "rsi": 63, "return5y": 179, "risk": "Moderate"},
    {"symbol": "TATAMOTORS", "company": "Tata Motors", "price": 642.3, "change": -1.08, "pe": 8.7, "roce": 18.2, "debt": 0.91, "promoter": 46.4, "sector": "Auto", "rsi": 39, "return5y": 245, "risk": "High"},
    {"symbol": "SUNPHARMA", "company": "Sun Pharmaceutical", "price": 1711.9, "change": 0.67, "pe": 37.6, "roce": 16.2, "debt": 0.06, "promoter": 54.5, "sector": "Pharma", "rsi": 57, "return5y": 133, "risk": "Moderate"},
]

ASSETS = ["Equities", "F&O", "Mutual Funds", "ETFs", "IPOs", "Bonds/NPS", "Commodities", "Forex", "US Stocks", "Crypto"]
TIERS = ["Explorer", "Beginner", "Amateur", "Intermediate", "Advanced", "Pro", "Expert", "Godmode"]
MODULES = [
    ("Adaptive onboarding and tier switcher", "Configure skill level, investing mode and assets", "Activation and Day-1 retention"),
    ("Personalized multi-asset feed", "Read relevant news and data across ten asset classes", "Daily active use and habit loop"),
    ("AI screener and ETStockIQ panel", "Turn research questions into inspectable filters and a stock story", "Research utility and paid conversion"),
    ("Custom price, screener and news agents", "Return to meaningful market changes with alerts", "Retention and re-engagement"),
    ("Learn-by-doing academy and paper sandbox", "Learn concepts and practice with virtual trades and SIPs", "Beginner trust and paid funnel"),
    ("Portfolio X-Ray and broker sync preview", "Review allocation, performance and sample risk flags", "Switching cost and churn prevention"),
    ("Market intelligence", "Review breadth, flows, sector and macro context", "Intraday engagement"),
    ("Research mode and notification hygiene", "Reduce interruptions and tune alert preferences", "Churn prevention and trust recovery"),
    ("Unified subscription and value recap", "Compare Free and Pro before a contextual trial", "Conversion and ARPU"),
    ("ET platform audit", "Review utility, friction and actionability", "Executive alignment"),
]

def default_state():
    return {
        "profile": {"tier": "Amateur", "mode": "Investor", "assets": ["Equities", "Mutual Funds", "ETFs"], "subscription": "Free", "researchMode": True, "notifications": {"market": True, "watchlist": True, "editorial": False}, "learningProgress": 2, "streak": 3, "onboarded": False},
        "watchlist": ["RELIANCE", "TCS", "HDFCBANK"],
        "alerts": [],
        "trades": [],
        "sips": [],
        "learning": [],
        "value": {"alertsFired": 14, "redFlags": 3, "noiseBlocked": 420},
    }

def load_state():
    with store_lock:
        try:
            data = json.loads(STORE.read_text(encoding="utf-8"))
            base = default_state()
            base.update(data if isinstance(data, dict) else {})
            return base
        except FileNotFoundError:
            return default_state()
        except json.JSONDecodeError as error:
            raise RuntimeError(f"State file {STORE.name} contains invalid JSON.") from error

def save_state(state):
    with store_lock:
        STORE.parent.mkdir(parents=True, exist_ok=True)
        temp = STORE.with_suffix(".tmp")
        temp.write_text(json.dumps(state, indent=2), encoding="utf-8")
        temp.replace(STORE)

def cached_fetch(key, url):
    now = time.time()
    with cache_lock:
        item = cache.get(key)
        if item and now - item["at"] < CACHE_TTL:
            return item["value"], "live-cache"
    req = urllib.request.Request(url, headers={
        "User-Agent": "Mozilla/5.0 (compatible; ETMarketsOS/1.0)",
        "Accept": "application/json,text/plain,*/*",
        "Referer": "https://economictimes.indiatimes.com/markets",
    })
    try:
        with urllib.request.urlopen(req, timeout=5) as response:
            value = json.loads(response.read().decode("utf-8", errors="replace"))
        with cache_lock:
            cache[key] = {"at": now, "value": value}
        return value, "live"
    except (urllib.error.URLError, TimeoutError, ValueError, OSError):
        if item:
            return item["value"], "stale-cache"
        return None, "fallback"

def stock(symbol):
    sym = symbol.upper()
    return next((row.copy() for row in TICKERS if row["symbol"] == sym), None)

def quote(symbol):
    row = stock(symbol)
    if not row:
        return None, "fallback"
    query = urllib.parse.urlencode({"company": row["company"], "symbol": row["symbol"]})
    urls = [
        "https://json.bselivefeeds.indiatimes.com/ET_Community/getCompanyData?" + query,
        "https://etmarketsapis.indiatimes.com/ET_Stats/getCompanyDetails?" + query,
    ]
    for i, url in enumerate(urls):
        data, status = cached_fetch("quote:" + row["symbol"] + f":{i}", url)
        if data:
            row["upstream"] = data
            live_price = find_number(data, {"price", "ltp", "lastprice", "lasttradedprice", "currentprice", "cmp"})
            if live_price and live_price > 0:
                row["price"] = live_price
                live_change = find_number(data, {"changepercent", "percentchange", "change"})
                if live_change is not None:
                    row["change"] = live_change
                row["dataStatus"] = status
                return row, status
            row["dataStatus"] = "live-unparsed-fallback"
            return row, row["dataStatus"]
    row["dataStatus"] = "fallback"
    return row, "fallback"

def find_number(value, keys):
    if isinstance(value, dict):
        for key, item in value.items():
            normalized = re.sub(r"[^a-z]", "", str(key).lower())
            if normalized in keys:
                try:
                    return float(str(item).replace(",", "").replace("%", ""))
                except (TypeError, ValueError):
                    pass
        for item in value.values():
            found = find_number(item, keys)
            if found is not None:
                return found
    elif isinstance(value, list):
        for item in value:
            found = find_number(item, keys)
            if found is not None:
                return found
    return None

def apply_screener(query, tier):
    rows = [row.copy() for row in TICKERS]
    q = query.lower()
    if "bluechip" in q or "safe" in q:
        rows = [r for r in rows if r["risk"] == "Low" and r["return5y"] > 60]
    if "roce" in q and ("high" in q or ">" in q):
        match = re.search(r"roce\s*(?:>|above|over)?\s*(\d+(?:\.\d+)?)", q)
        cutoff = float(match.group(1)) if match else 18
        rows = [r for r in rows if r["roce"] > cutoff]
    if "debt" in q and ("low" in q or "<" in q):
        match = re.search(r"debt(?:/eq)?\s*(?:<|below|under)?\s*(\d+(?:\.\d+)?)", q)
        cutoff = float(match.group(1)) if match else 0.5
        rows = [r for r in rows if r["debt"] < cutoff]
    for field, pattern in (("pe", r"\bpe\s*<\s*(\d+(?:\.\d+)?)"), ("roce", r"\broce\s*>\s*(\d+(?:\.\d+)?)"), ("rsi", r"\brsi\s*<\s*(\d+(?:\.\d+)?)")):
        match = re.search(pattern, q)
        if match:
            value = float(match.group(1))
            rows = [r for r in rows if r[field] < value] if "<" in pattern else [r for r in rows if r[field] > value]
    return rows

def portfolio_summary(state):
    trades = state.get("trades", [])
    positions = {}
    for t in trades:
        sym = t.get("symbol", "").upper()
        if sym not in positions:
            positions[sym] = {"quantity": 0.0, "invested": 0.0}
        qty = float(t.get("quantity", 0))
        price = float(t.get("price", 0))
        if t.get("side") == "sell":
            positions[sym]["quantity"] -= qty
            positions[sym]["invested"] -= qty * price
        else:
            positions[sym]["quantity"] += qty
            positions[sym]["invested"] += qty * price
    holdings = []
    for sym, position in positions.items():
        row = stock(sym)
        if row and position["quantity"] > 0:
            latest, _ = quote(sym)
            if latest:
                row["price"] = latest["price"]
                row["change"] = latest["change"]
            current = position["quantity"] * row["price"]
            holdings.append({**row, **position, "currentValue": current, "pnl": current - position["invested"]})
    invested = sum(max(0, h["invested"]) for h in holdings)
    current = sum(h["currentValue"] for h in holdings)
    flows = []
    for trade in trades:
        try:
            traded_at = datetime.fromisoformat(trade["createdAt"].replace("Z", "+00:00"))
            amount = float(trade["quantity"]) * float(trade["price"])
            flows.append((traded_at, amount if trade.get("side") == "sell" else -amount))
        except (KeyError, TypeError, ValueError):
            continue
    if current and flows:
        flows.append((datetime.now(timezone.utc), current))
        xirr = calculate_xirr(flows)
    else:
        xirr = None
    now = datetime.now(timezone.utc)
    sip_models = []
    for sip in state.get("sips", []):
        try:
            created = datetime.fromisoformat(sip["createdAt"].replace("Z", "+00:00"))
            months = max(1, (now.year - created.year) * 12 + now.month - created.month + 1)
            amount = float(sip["amount"])
            monthly_rate = 0.01
            value = amount * (((1 + monthly_rate) ** months - 1) / monthly_rate) * (1 + monthly_rate)
            sip_models.append({"symbol": sip["symbol"], "amountPerMonth": amount, "months": months, "invested": amount * months, "modeledValue": round(value, 2), "assumedMonthlyReturn": monthly_rate * 100})
        except (KeyError, TypeError, ValueError):
            continue
    return {"holdings": holdings, "invested": invested, "currentValue": current, "pnl": current - invested, "xirr": xirr, "sipModels": sip_models}

def calculate_xirr(flows):
    if not flows:
        return None
    start = min(date for date, _ in flows)
    end = max(date for date, _ in flows)
    if (end - start).total_seconds() < 86_400:
        return None
    def npv(rate):
        return sum(amount / (1 + rate) ** ((date - start).days / 365) for date, amount in flows)
    if abs(npv(0)) < 1e-8:
        return 0
    low, high = -0.999, 10.0
    if npv(low) * npv(high) > 0:
        return None
    for _ in range(100):
        mid = (low + high) / 2
        if npv(low) * npv(mid) <= 0:
            high = mid
        else:
            low = mid
    return ((low + high) / 2) * 100

class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(FRONTEND), **kwargs)

    def log_message(self, fmt, *args):
        print("%s - %s" % (self.address_string(), fmt % args))

    def send_json(self, data, status=200):
        body = json.dumps(data).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS")
        self.end_headers()
        self.wfile.write(body)

    def read_body(self):
        size = min(int(self.headers.get("Content-Length", "0")), 1_000_000)
        body = json.loads(self.rfile.read(size) or b"{}")
        if not isinstance(body, dict):
            raise ValueError("JSON body must be an object.")
        return body

    def do_OPTIONS(self):
        self.send_json({})

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path.rstrip("/")
        params = urllib.parse.parse_qs(parsed.query)
        state = load_state()
        if path == "/api/et/health":
            self.send_json({"status": "ok", "upstream": "Not checked yet; quote requests check on demand", "cache": {"entries": len(cache), "ttlSeconds": CACHE_TTL}, "storage": str(STORE.name)})
        elif path == "/api/et/quote":
            data, status = quote(params.get("symbol", ["RELIANCE"])[0])
            self.send_json({"quote": data, "dataStatus": status} if data else {"error": "Unknown symbol", "dataStatus": status}, 200 if data else 404)
        elif path == "/api/et/screener":
            tier = params.get("tier", ["Amateur"])[0]
            query = params.get("query", [""])[0]
            self.send_json({"rows": apply_screener(query, tier), "tier": tier, "query": query, "dataStatus": "fallback-sample"})
        elif path == "/api/et/market-mood":
            self.send_json({"advances": 1421, "declines": 987, "unchanged": 86, "high52w": 63, "low52w": 21, "indices": [{"name": "NIFTY 50", "value": 25241.8, "change": 0.62}, {"name": "SENSEX", "value": 82756.4, "change": 0.54}, {"name": "BANK NIFTY", "value": 56870.2, "change": 0.31}, {"name": "INDIA VIX", "value": 14.2, "change": -2.8}, {"name": "GOLD", "value": 72840, "change": 0.42}, {"name": "USD/INR", "value": 83.51, "change": 0.06}], "fii": -1820, "dii": 2460, "dataStatus": "fallback-sample"})
        elif path == "/api/et/feed":
            tier = params.get("tier", ["Amateur"])[0]
            mode = params.get("mode", ["Investor"])[0]
            framing = {
                "Explorer": ["Start with the basics", "One idea to take away", "Learn the key term"],
                "Beginner": ["Why this matters to your money", "One idea to take away", "Learn the key term"],
                "Amateur": ["Fundamental context", "Valuation check", "10-second story"],
                "Intermediate": ["Fundamental context", "Valuation check", "What to watch"],
                "Advanced": ["Catalyst and positioning", "Management watch", "Technical levels"],
                "Pro": ["Catalyst and positioning", "Management watch", "Trader levels"],
                "Expert": ["Filing and flow deltas", "Positioning and risk", "Macro correlation"],
                "Godmode": ["Filing and flow deltas", "Market breadth", "Macro correlation"],
            }.get(tier, ["Context", "What changed", "What to watch"])
            stories = [
                {"symbol": "TCS", "title": "IT stocks firm as global technology spending outlook improves", "time": "12 min ago", "impact": "Sector signal", "summary": f"{framing[0]}: TCS is up 0.8% as large-cap IT holds steady. {framing[1]}: watch deal wins and margin commentary.", "asset": "Equities"},
                {"symbol": "HDFCBANK", "title": "Private banks lead early advances; deposit growth in focus", "time": "38 min ago", "impact": "Watchlist", "summary": f"{framing[0]}: HDFC Bank is up 0.3%. {framing[-1]}: quarterly deposit mix and credit growth.", "asset": "Equities"},
                {"symbol": "GOLD", "title": "Gold holds gains as traders weigh rate path and rupee moves", "time": "1 hr ago", "impact": "Macro", "summary": f"Mode: {mode}. Gold is up 0.4%; currency and global yields remain key drivers.", "asset": "Commodities"},
            ]
            self.send_json({"stories": stories, "tier": tier, "mode": mode, "assets": ASSETS, "dataStatus": "curated-prototype"})
        elif path == "/api/et/alerts":
            self.send_json({"alerts": state.get("alerts", [])})
        elif path == "/api/et/watchlist":
            self.send_json({"symbols": state.get("watchlist", [])})
        elif path == "/api/et/sandbox/portfolio":
            self.send_json(portfolio_summary(state) | {"sips": state.get("sips", [])})
        elif path == "/api/et/user/profile":
            self.send_json(state["profile"])
        elif path == "/api/et/architecture":
            self.send_json({"modules": [{"name": name, "purpose": purpose, "kpi": kpi} for name, purpose, kpi in MODULES]})
        elif path.startswith("/api/et/"):
            self.send_json({"error": "Route not found"}, 404)
        else:
            if path in ("", "/et-markets-os"):
                self.path = "/index.html"
            elif path == "/et-markets-os/pitch":
                self.path = "/pitch.html"
            elif path.startswith("/et-markets-os/"):
                self.path = path.removeprefix("/et-markets-os/")
            return super().do_GET()

    def do_POST(self):
        path = urllib.parse.urlparse(self.path).path.rstrip("/")
        try:
            body = self.read_body()
        except (json.JSONDecodeError, ValueError):
            return self.send_json({"error": "Request body must be valid JSON"}, 400)
        state = load_state()
        if path == "/api/et/user/profile":
            profile = state["profile"]
            allowed = {"tier", "mode", "assets", "subscription", "researchMode", "notifications", "learningProgress", "streak", "onboarded"}
            update = {k: v for k, v in body.items() if k in allowed}
            if "tier" in update and update["tier"] not in TIERS:
                return self.send_json({"error": f"Tier must be one of: {', '.join(TIERS)}."}, 400)
            if "mode" in update and update["mode"] not in {"Investor", "Trader", "Both"}:
                return self.send_json({"error": "Mode must be Investor, Trader or Both."}, 400)
            if "subscription" in update and update["subscription"] not in {"Free", "Pro"}:
                return self.send_json({"error": "Subscription must be Free or Pro."}, 400)
            if "assets" in update and (not isinstance(update["assets"], list) or any(asset not in ASSETS for asset in update["assets"])):
                return self.send_json({"error": "Assets must be selected from the supported asset list."}, 400)
            if "researchMode" in update and not isinstance(update["researchMode"], bool):
                return self.send_json({"error": "researchMode must be true or false."}, 400)
            profile.update(update)
            save_state(state)
            return self.send_json(profile)
        if path == "/api/et/alerts":
            alert_type = body.get("type")
            if alert_type == "price":
                try:
                    threshold = float(body.get("threshold"))
                except (TypeError, ValueError):
                    threshold = 0
                if not stock(str(body.get("symbol", ""))) or body.get("condition") not in {"above", "below"} or not math.isfinite(threshold) or threshold <= 0:
                    return self.send_json({"error": "Price alerts need a supported symbol, above/below condition and positive price."}, 400)
                body["threshold"] = threshold
            elif alert_type == "news-agent":
                body["prompt"] = str(body.get("prompt", "")).strip()
                if not body["prompt"] or len(body["prompt"]) > 500:
                    return self.send_json({"error": "News-agent rules must contain 1 to 500 characters."}, 400)
                if body.get("symbol") and not stock(str(body["symbol"])):
                    return self.send_json({"error": "Choose a supported sample symbol for the alert deep link."}, 400)
            elif alert_type == "screener":
                body["query"] = str(body.get("query", "")).strip()
                if not body["query"] or len(body["query"]) > 300:
                    return self.send_json({"error": "Screener alerts need a query between 1 and 300 characters."}, 400)
            else:
                return self.send_json({"error": "Alert type must be price, screener or news-agent."}, 400)
            alert = {**body, "id": str(int(time.time() * 1000)), "createdAt": datetime.now(timezone.utc).isoformat(), "active": True}
            state["alerts"].append(alert)
            save_state(state)
            return self.send_json({"alert": alert}, 201)
        if path == "/api/et/watchlist":
            symbol = str(body.get("symbol", "")).upper()
            if not stock(symbol):
                return self.send_json({"error": "Choose a supported sample symbol."}, 400)
            watchlist = state.setdefault("watchlist", [])
            if symbol not in watchlist:
                watchlist.append(symbol)
            save_state(state)
            return self.send_json({"symbols": watchlist}, 201)
        if path == "/api/et/alerts/evaluate":
            fired = []
            for alert in state.get("alerts", []):
                if not alert.get("active", True):
                    continue
                if alert.get("type") == "news-agent":
                    simulated = body.get("simulatePrompt")
                    if simulated:
                        symbol = str(body.get("symbol") or alert.get("symbol") or "TCS").upper()
                        fired.append({"alert": alert, "symbol": symbol, "push": f"Simulated news agent matched: {simulated}", "whatsapp": f"ET Markets OS simulated alert: {simulated}. Review {symbol}: /et-markets-os?symbol={symbol}"})
                    continue
                if alert.get("type") == "screener":
                    matches = apply_screener(alert.get("query", ""), "Pro")
                    symbols = [row["symbol"] for row in matches]
                    entered = [symbol for symbol in symbols if symbol not in alert.get("matchedSymbols", [])]
                    alert["matchedSymbols"] = symbols
                    if entered:
                        fired.append({"alert": alert, "symbol": entered[0], "matches": entered, "push": f'{len(entered)} companies entered your saved screen.', "whatsapp": f'ET Markets OS: {len(entered)} companies entered your screen. Review {entered[0]}: /et-markets-os?symbol={entered[0]}'})
                    continue
                row = stock(alert.get("symbol", "RELIANCE"))
                if not row:
                    continue
                threshold = float(alert.get("threshold", 0))
                condition = alert.get("condition", "above")
                hit = row["price"] >= threshold if condition == "above" else row["price"] <= threshold
                if not hit:
                    alert["triggered"] = False
                    continue
                if alert.get("triggered"):
                    continue
                if hit:
                    fired.append({"alert": alert, "symbol": row["symbol"], "price": row["price"], "push": f'{row["symbol"]} crossed your {condition} level of ₹{threshold:,.2f}.', "whatsapp": f'ET Markets OS alert: {row["symbol"]} is at ₹{row["price"]:,.2f}. Review your alert context: /et-markets-os?symbol={row["symbol"]}'})
                    alert["triggered"] = True
            simulated = body.get("simulatePrompt")
            if simulated and not any(item.get("alert", {}).get("type") == "news-agent" for item in state.get("alerts", [])):
                symbol = str(body.get("symbol") or "TCS").upper()
                fired.append({"symbol": symbol, "push": f"Simulated news agent matched: {simulated}", "whatsapp": f"ET Markets OS simulated alert: {simulated}. Review {symbol}: /et-markets-os?symbol={symbol}"})
            state["value"]["alertsFired"] += len(fired)
            save_state(state)
            return self.send_json({"fired": fired, "evaluated": len(state.get("alerts", []))})
        if path == "/api/et/sandbox/trade":
            symbol = str(body.get("symbol", "")).upper()
            row = stock(symbol)
            try:
                quantity = float(body.get("quantity", 0))
            except (TypeError, ValueError):
                quantity = 0
            if not row or quantity <= 0 or quantity > 1_000_000:
                return self.send_json({"error": "Choose a listed sample symbol and a quantity above zero."}, 400)
            current_quote, _ = quote(symbol)
            trade = {"id": str(int(time.time() * 1000)), "symbol": symbol, "quantity": quantity, "price": current_quote["price"] if current_quote else row["price"], "side": "buy", "createdAt": datetime.now(timezone.utc).isoformat()}
            state["trades"].append(trade)
            save_state(state)
            return self.send_json({"trade": trade, "portfolio": portfolio_summary(state)}, 201)
        if path == "/api/et/sandbox/sip":
            symbol = str(body.get("symbol", "NIFTYBEES")).upper()
            try:
                amount = float(body.get("amount", 0))
            except (TypeError, ValueError):
                amount = 0
            if symbol not in {"NIFTYBEES", "GOLDBEES"} or not math.isfinite(amount) or amount < 100 or amount > 10_000_000:
                return self.send_json({"error": "Choose a supported virtual fund and an amount from ₹100 to ₹1 crore."}, 400)
            sip = {"id": str(int(time.time() * 1000)), "symbol": symbol, "amount": amount, "frequency": "monthly", "createdAt": datetime.now(timezone.utc).isoformat()}
            state["sips"].append(sip)
            save_state(state)
            return self.send_json({"sip": sip}, 201)
        if path == "/api/et/portfolio/xray":
            holdings = body.get("holdings") or portfolio_summary(state)["holdings"]
            invested = sum(float(h.get("invested", h.get("currentValue", 0))) for h in holdings)
            sectors = {}
            for item in holdings:
                row = stock(item.get("symbol", ""))
                if row:
                    sectors[row["sector"]] = sectors.get(row["sector"], 0) + float(item.get("currentValue", 0))
            top = max(sectors.values(), default=0) / max(1, sum(sectors.values())) * 100
            weighted_pe = sum(stock(h["symbol"])["pe"] * float(h.get("currentValue", 0)) for h in holdings if stock(h.get("symbol", ""))) / max(1, sum(float(h.get("currentValue", 0)) for h in holdings))
            return self.send_json({"holdings": holdings, "invested": invested, "sectorConcentration": round(top, 1), "weightedPE": round(weighted_pe, 1), "redFlags": [{"symbol": h["symbol"], "flag": "Sample diagnostic: validate latest results and filings."} for h in holdings if stock(h["symbol"]) and stock(h["symbol"])["debt"] > 1], "mutualFundOverlap": "Add fund holdings to calculate overlap.", "dataStatus": "sample-diagnostics"})
        return self.send_json({"error": "Route not found"}, 404)

    def do_DELETE(self):
        path = urllib.parse.urlparse(self.path).path.rstrip("/")
        ident = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query).get("id", [""])[0]
        if path != "/api/et/alerts":
            return self.send_json({"error": "Route not found"}, 404)
        state = load_state()
        state["alerts"] = [a for a in state.get("alerts", []) if a.get("id") != ident]
        save_state(state)
        return self.send_json({"alerts": state["alerts"]})

if __name__ == "__main__":
    server = ThreadingHTTPServer(("127.0.0.1", PORT), Handler)
    print(f"ET Markets OS running at http://localhost:{PORT}/et-markets-os")
    server.serve_forever()
