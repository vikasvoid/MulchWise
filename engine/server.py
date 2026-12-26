"""Web server + REST API + SQLite.  Run:  python engine/server.py  then open http://localhost:8000"""
import json, sqlite3
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from pathlib import Path
from urllib.parse import urlparse, parse_qs
import pandas as pd
from shi import shi, WEIGHTS

ROOT = Path(__file__).parent.parent
DB = ROOT / "data" / "mulch.db"

def init_db():
    with sqlite3.connect(DB) as con:
        pd.read_csv(ROOT / "data" / "soil_data.csv").to_sql("soil", con, if_exists="replace", index=False)

def scores(weights):
    with sqlite3.connect(DB) as con:
        df = pd.read_sql("SELECT * FROM soil", con)
    df["shi"] = shi(df, weights)
    return df.sort_values("shi", ascending=False)[["scenario", "shi"]].to_dict("records")

class Handler(SimpleHTTPRequestHandler):
    def do_GET(self):
        url = urlparse(self.path)
        if url.path != "/api/scores":
            return super().do_GET()
        q = parse_qs(url.query)
        try:
            w = {g: float(q.get(g, [d])[0]) for g, d in WEIGHTS.items()}
            if min(w.values()) < 0 or not sum(w.values()) > 0:
                raise ValueError
        except ValueError:
            return self.send_error(400, "Weights must be positive numbers")
        body = json.dumps(scores(w)).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        self.wfile.write(body)

if __name__ == "__main__":
    init_db()
    print("Open http://localhost:8000")
    ThreadingHTTPServer(("127.0.0.1", 8000), partial(Handler, directory=str(ROOT / "website"))).serve_forever()
