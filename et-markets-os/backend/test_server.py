import json
import tempfile
import threading
import unittest
from datetime import datetime, timedelta, timezone
from http.server import HTTPServer
from pathlib import Path
from urllib.request import Request, urlopen

import server as api
from server import apply_screener, calculate_xirr, find_number


class ScreenerTests(unittest.TestCase):
    def test_combined_pe_and_roce_rules_filter_rows(self):
        rows = apply_screener("PE < 30 and ROCE > 40", "Pro")
        self.assertEqual({row["symbol"] for row in rows}, {"TCS"})

    def test_safe_bluechip_preset_excludes_high_risk_companies(self):
        rows = apply_screener("safe bluechips", "Beginner")
        self.assertTrue(rows)
        self.assertTrue(all(row["risk"] == "Low" for row in rows))
        self.assertTrue(all(row["return5y"] > 60 for row in rows))


class UpstreamParsingTests(unittest.TestCase):
    def test_quote_price_is_found_in_nested_upstream_payload(self):
        response = {"data": [{"company": "Example", "quote": {"lastPrice": "1,234.50"}}]}
        self.assertEqual(find_number(response, {"price", "lastprice"}), 1234.5)

    def test_unrelated_numbers_are_not_mistaken_for_prices(self):
        response = {"status": 200, "metadata": {"count": 4}}
        self.assertIsNone(find_number(response, {"price", "lastprice"}))


class ReturnMathTests(unittest.TestCase):
    def test_xirr_annualizes_cash_flows_over_actual_dates(self):
        start = datetime(2025, 1, 1, tzinfo=timezone.utc)
        finish = start + timedelta(days=365)
        result = calculate_xirr([(start, -100), (finish, 110)])
        self.assertAlmostEqual(result, 10, places=3)

    def test_xirr_is_undefined_for_same_day_positions(self):
        now = datetime.now(timezone.utc)
        self.assertIsNone(calculate_xirr([(now, -100), (now, 100)]))


class AlertEvaluationTests(unittest.TestCase):
    def setUp(self):
        self.temp_dir = tempfile.TemporaryDirectory()
        self.previous_store = api.STORE
        api.STORE = Path(self.temp_dir.name) / "state.json"
        self.httpd = HTTPServer(("127.0.0.1", 0), api.Handler)
        self.thread = threading.Thread(target=self.httpd.serve_forever, daemon=True)
        self.thread.start()
        self.url = f"http://127.0.0.1:{self.httpd.server_port}"

    def tearDown(self):
        self.httpd.shutdown()
        self.httpd.server_close()
        self.thread.join()
        api.STORE = self.previous_store
        self.temp_dir.cleanup()

    def post(self, path, payload):
        request = Request(
            self.url + path,
            data=json.dumps(payload).encode(),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with urlopen(request) as response:
            return json.loads(response.read())

    def test_price_alert_fires_once_until_the_price_recrosses(self):
        self.post("/api/et/alerts", {
            "type": "price", "symbol": "RELIANCE", "condition": "above", "threshold": 1,
        })
        self.assertEqual(len(self.post("/api/et/alerts/evaluate", {})["fired"]), 1)
        self.assertEqual(self.post("/api/et/alerts/evaluate", {})["fired"], [])

        state = api.load_state()
        state["alerts"][0]["threshold"] = 100_000
        api.save_state(state)
        self.assertEqual(self.post("/api/et/alerts/evaluate", {})["fired"], [])

        state = api.load_state()
        state["alerts"][0]["threshold"] = 1
        api.save_state(state)
        self.assertEqual(len(self.post("/api/et/alerts/evaluate", {})["fired"]), 1)

    def test_screener_alert_only_reports_new_matches(self):
        self.post("/api/et/alerts", {"type": "screener", "query": "PE < 30"})
        first = self.post("/api/et/alerts/evaluate", {})["fired"]
        second = self.post("/api/et/alerts/evaluate", {})["fired"]
        self.assertTrue(first)
        self.assertEqual(second, [])


if __name__ == "__main__":
    unittest.main()
