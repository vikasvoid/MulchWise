"""MulchWise local web server, SQLite storage and JSON API."""

import json
import sqlite3
from contextlib import closing
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

import pandas as pd
from shi import WEIGHTS, shi, validate_soil_data, validate_weights
from sensitivity import sensitivity_analysis

ROOT = Path(__file__).resolve().parent.parent
DB = ROOT / "data" / "mulch.db"
CSV = ROOT / "data" / "soil_data.csv"


def init_db():
    df = validate_soil_data(pd.read_csv(CSV))

    if "scenario" not in df.columns:
        raise ValueError("Missing scenario column")

    names = df["scenario"].astype("string").str.strip()

    if names.isna().any() or names.eq("").any() or names.duplicated().any():
        raise ValueError("Scenario names must be nonempty and unique")

    df["scenario"] = names

    with closing(sqlite3.connect(DB)) as con:
        df.to_sql(
            "soil_next",
            con,
            if_exists="replace",
            index=False
        )

        with con:
            con.execute("BEGIN")
            con.execute("DROP TABLE IF EXISTS soil")
            con.execute("ALTER TABLE soil_next RENAME TO soil")
            con.execute(
                "CREATE UNIQUE INDEX soil_scenario_idx ON soil(scenario)"
            )


def load_soil():
    with closing(sqlite3.connect(DB)) as con:
        return pd.read_sql_query("SELECT * FROM soil", con)


def scores(weights):
    df = load_soil()
    df["shi"] = shi(df, weights)

    return df.sort_values("shi", ascending=False)[
        ["scenario", "shi"]
    ].to_dict("records")


def request_weights(query):
    params = parse_qs(
        query,
        keep_blank_values=True,
        max_num_fields=10
    )

    if set(params) - set(WEIGHTS):
        raise ValueError("Unknown weight parameter")

    if any(len(values) != 1 for values in params.values()):
        raise ValueError("Each weight may appear only once")

    return validate_weights({
        g: params[g][0] if g in params else default
        for g, default in WEIGHTS.items()
    })


class Handler(SimpleHTTPRequestHandler):

    def send_json(self, status, payload):
        body = json.dumps(
            payload,
            allow_nan=False
        ).encode("utf-8")

        self.send_response(status)
        self.send_header(
            "Content-Type",
            "application/json; charset=utf-8"
        )
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        url = urlparse(self.path)

        if not url.path.startswith("/api/"):
            return super().do_GET()

        if url.path == "/api/scores":
            try:
                weights = request_weights(url.query)

            except ValueError as exc:
                return self.send_json(
                    400,
                    {"error": str(exc)}
                )

        elif url.path in ("/api/health", "/api/sensitivity"):
            if url.query:
                return self.send_json(
                    400,
                    {"error": "Unexpected parameters"}
                )

        else:
            return self.send_json(
                404,
                {"error": "API endpoint not found"}
            )

        try:
            if url.path == "/api/scores":
                payload = scores(weights)

            elif url.path == "/api/health":
                payload = {
                    "status": "ok",
                    "soil_records": len(load_soil())
                }

            else:
                report, count = sensitivity_analysis(load_soil())

                payload = {
                    "weight_combinations": count,
                    "results": report.to_dict("records")
                }

        except (sqlite3.Error, pd.errors.DatabaseError, ValueError) as exc:
            self.log_error("Backend error: %s", exc)

            return self.send_json(
                500,
                {"error": "Unable to process soil data"}
            )

        self.send_json(200, payload)


if __name__ == "__main__":
    init_db()

    handler = partial(
        Handler,
        directory=str(ROOT / "website")
    )

    with ThreadingHTTPServer(
        ("127.0.0.1", 8000),
        handler
    ) as server:

        print("MulchWise running at http://localhost:8000")

        try:
            server.serve_forever()

        except KeyboardInterrupt:
            print("Server stopped.")