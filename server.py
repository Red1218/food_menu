"""Spice Garden food ordering website.

Run:   python server.py         then open http://localhost:8000
SQL:   python -m sqlite3 restaurant.db   (in this folder, while or after the server runs)
"""
import json
import os
import re
import sqlite3
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

HERE = os.path.dirname(os.path.abspath(__file__))
DB = os.path.join(HERE, "restaurant.db")
PORT = 8000
PAYMENT_METHODS = {"UPI": "PAID", "Card": "PAID", "Cash": "PENDING"}


def connect():
    con = sqlite3.connect(DB)
    con.row_factory = sqlite3.Row
    return con


def init_db():
    if os.path.exists(DB):
        return
    with connect() as con, open(os.path.join(HERE, "schema.sql"), encoding="utf-8") as f:
        con.executescript(f.read())
    print("Created restaurant.db from schema.sql")


def place_order(data):
    """Validate the order and save it. Returns (order_id, total). Raises ValueError on bad input."""
    name = str(data.get("name", "")).strip()
    phone = str(data.get("phone", "")).strip()
    address = str(data.get("address", "")).strip()
    method = data.get("payment_method")
    items = data.get("items") or []

    if not name or not address:
        raise ValueError("Name and address are required.")
    if not re.fullmatch(r"\d{10}", phone):
        raise ValueError("Phone must be 10 digits.")
    if method not in PAYMENT_METHODS:
        raise ValueError("Choose a payment method.")
    if not items:
        raise ValueError("Your cart is empty.")

    with connect() as con:  # one transaction: all rows saved, or none
        lines = []
        for it in items:
            qty = int(it.get("qty", 0))
            if not 1 <= qty <= 50:
                raise ValueError("Invalid quantity.")
            # price comes from the database, never from the browser
            row = con.execute(
                "SELECT id, price FROM menu WHERE id = ? AND available = 1", (int(it.get("id")),)
            ).fetchone()
            if row is None:
                raise ValueError("An item in your cart is no longer available.")
            lines.append((row["id"], qty, row["price"]))

        total = sum(q * p for _, q, p in lines)
        cur = con.execute(
            "INSERT INTO orders (customer_name, phone, address, payment_method, status, total) "
            "VALUES (?, ?, ?, ?, ?, ?)",
            (name, phone, address, method, PAYMENT_METHODS[method], total),
        )
        order_id = cur.lastrowid
        con.executemany(
            "INSERT INTO order_items (order_id, menu_id, quantity, price) VALUES (?, ?, ?, ?)",
            [(order_id, mid, q, p) for mid, q, p in lines],
        )
    return order_id, total


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=os.path.join(HERE, "public"), **kwargs)

    def send_json(self, status, obj):
        body = json.dumps(obj).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path == "/api/menu":
            with connect() as con:
                rows = con.execute(
                    "SELECT id, name, category, description, price FROM menu "
                    "WHERE available = 1 ORDER BY id"
                ).fetchall()
            return self.send_json(200, [dict(r) for r in rows])
        super().do_GET()

    def do_POST(self):
        if self.path != "/api/orders":
            return self.send_json(404, {"error": "Not found"})
        try:
            length = min(int(self.headers.get("Content-Length", 0)), 100_000)
            order_id, total = place_order(json.loads(self.rfile.read(length)))
            self.send_json(200, {"order_id": order_id, "total": total})
        except (ValueError, TypeError, json.JSONDecodeError) as e:
            self.send_json(400, {"error": str(e) or "Invalid order."})


if __name__ == "__main__":
    init_db()
    print(f"Spice Garden running at http://localhost:{PORT}  (Ctrl+C to stop)")
    ThreadingHTTPServer(("127.0.0.1", PORT), Handler).serve_forever()
