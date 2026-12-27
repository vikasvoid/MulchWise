"""Unit and integration tests for the MulchWise soil-health software.

Run from the repository root with:
    python engine/test_shi.py

These tests verify the current implementation. They do not change the SHI
algorithm or claim that the illustrative CSV values are scientific findings.
"""

import json
import tempfile
import threading
import unittest
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import urlopen
from http.server import ThreadingHTTPServer
from unittest.mock import patch

import pandas as pd

from shi import RULES, WEIGHTS, normalise, shi, validate_soil_data, validate_weights
from sensitivity import sensitivity_analysis
import server


PROJECT_ROOT = Path(__file__).resolve().parent.parent
CSV_PATH = PROJECT_ROOT / "data" / "soil_data.csv"


def sample_soil_data():
    """Return a small valid dataset matching the current project schema."""
    return pd.DataFrame(
        [
            {
                "scenario": "Example A",
                "bulk_density": 1.30,
                "porosity": 50,
                "organic_carbon": 0.70,
                "ph": 6.8,
                "microbial_biomass": 300,
                "earthworms": 10,
            },
            {
                "scenario": "Example B",
                "bulk_density": 1.50,
                "porosity": 42,
                "organic_carbon": 0.40,
                "ph": 6.2,
                "microbial_biomass": 180,
                "earthworms": 4,
            },
        ]
    )


class TestNormalise(unittest.TestCase):
    def test_more_is_better_is_limited_to_zero_and_one(self):
        self.assertEqual(normalise(99, "more", 0, 10), 1.0)
        self.assertEqual(normalise(-5, "more", 0, 10), 0.0)

    def test_less_is_better_is_limited_to_zero_and_one(self):
        self.assertEqual(normalise(99, "less", 0, 10), 0.0)
        self.assertEqual(normalise(-5, "less", 0, 10), 1.0)

    def test_optimum_value_gets_full_score(self):
        self.assertEqual(normalise(6.75, "optimum", 6.75, 1.75), 1.0)


class TestSoilDataValidation(unittest.TestCase):
    def test_valid_dataset_is_returned_with_numeric_measurements(self):
        clean = validate_soil_data(sample_soil_data())
        self.assertEqual(len(clean), 2)
        for column in RULES:
            self.assertTrue(pd.api.types.is_numeric_dtype(clean[column]))

    def test_empty_dataset_is_rejected(self):
        with self.assertRaisesRegex(ValueError, "empty"):
            validate_soil_data(pd.DataFrame(columns=list(RULES)))

    def test_missing_indicator_column_is_rejected(self):
        data = sample_soil_data().drop(columns=["porosity"])
        with self.assertRaisesRegex(ValueError, "porosity"):
            validate_soil_data(data)

    def test_non_numeric_measurement_is_rejected(self):
        data = sample_soil_data()
        data["organic_carbon"] = data["organic_carbon"].astype("object")
        data.loc[0, "organic_carbon"] = "not-a-number"
        with self.assertRaisesRegex(ValueError, "organic_carbon"):
            validate_soil_data(data)

    def test_missing_measurement_is_rejected(self):
        data = sample_soil_data()
        data.loc[0, "microbial_biomass"] = float("nan")
        with self.assertRaisesRegex(ValueError, "microbial_biomass"):
            validate_soil_data(data)

    def test_negative_measurement_is_rejected(self):
        data = sample_soil_data()
        data.loc[0, "earthworms"] = -1
        with self.assertRaisesRegex(ValueError, "Negative measurement"):
            validate_soil_data(data)

    def test_pH_above_fourteen_is_rejected(self):
        data = sample_soil_data()
        data.loc[0, "ph"] = 14.1
        with self.assertRaisesRegex(ValueError, "pH"):
            validate_soil_data(data)

    def test_porosity_above_one_hundred_is_rejected(self):
        data = sample_soil_data()
        data.loc[0, "porosity"] = 101
        with self.assertRaisesRegex(ValueError, "Porosity"):
            validate_soil_data(data)


class TestWeightValidation(unittest.TestCase):
    def test_default_weights_are_valid(self):
        clean = validate_weights(WEIGHTS)
        self.assertEqual(set(clean), {"phys", "chem", "bio"})

    def test_all_zero_weights_are_rejected(self):
        with self.assertRaisesRegex(ValueError, "positive"):
            validate_weights({"phys": 0, "chem": 0, "bio": 0})

    def test_negative_weight_is_rejected(self):
        with self.assertRaisesRegex(ValueError, "Invalid weight"):
            validate_weights({"phys": -1, "chem": 1, "bio": 1})

    def test_non_finite_weight_is_rejected(self):
        with self.assertRaisesRegex(ValueError, "Invalid weight"):
            validate_weights({"phys": float("inf"), "chem": 1, "bio": 1})

    def test_missing_or_extra_weight_group_is_rejected(self):
        with self.assertRaisesRegex(ValueError, "phys, chem and bio"):
            validate_weights({"phys": 1, "chem": 1})
        with self.assertRaisesRegex(ValueError, "phys, chem and bio"):
            validate_weights({"phys": 1, "chem": 1, "bio": 1, "extra": 1})


class TestSoilHealthIndex(unittest.TestCase):
    def test_best_possible_indicator_values_score_one_hundred(self):
        best = {
            column: (rule[2] if rule[1] in ("optimum", "less") else rule[3])
            for column, rule in RULES.items()
        }
        result = shi(pd.DataFrame([best]), WEIGHTS)
        self.assertAlmostEqual(float(result.iloc[0]), 100.0, places=1)

    def test_scores_are_numeric_and_between_zero_and_one_hundred(self):
        result = shi(sample_soil_data(), WEIGHTS)
        self.assertEqual(len(result), 2)
        self.assertTrue(result.between(0, 100).all())

    def test_weight_scaling_does_not_change_relative_weight_result(self):
        data = sample_soil_data()
        scaled = {group: value * 10 for group, value in WEIGHTS.items()}
        normal_result = shi(data, WEIGHTS)
        scaled_result = shi(data, scaled)
        pd.testing.assert_series_equal(normal_result, scaled_result)


class TestSensitivityAnalysis(unittest.TestCase):
    def test_all_twenty_seven_weight_combinations_are_tested(self):
        report, combination_count = sensitivity_analysis(sample_soil_data())
        self.assertEqual(combination_count, 27)
        self.assertEqual(len(report), 2)
        self.assertTrue(
            {"scenario", "baseline", "min_shi", "max_shi", "best_rank",
             "worst_rank", "top_finishes", "top_pct"}.issubset(report.columns)
        )

    def test_duplicate_scenario_names_are_rejected(self):
        data = sample_soil_data()
        data.loc[1, "scenario"] = data.loc[0, "scenario"]
        with self.assertRaisesRegex(ValueError, "unique"):
            sensitivity_analysis(data)

    def test_missing_scenario_column_is_rejected(self):
        data = sample_soil_data().drop(columns=["scenario"])
        with self.assertRaisesRegex(ValueError, "scenario"):
            sensitivity_analysis(data)


class TestDatabaseAndAPI(unittest.TestCase):
    """Exercise SQLite and the real HTTP handler using a temporary database."""

    @classmethod
    def setUpClass(cls):
        cls.temp_dir = tempfile.TemporaryDirectory()
        cls.temp_path = Path(cls.temp_dir.name)
        cls.database_path = cls.temp_path / "test_mulch.db"

        cls.db_patch = patch.object(server, "DB", cls.database_path)
        cls.db_patch.start()
        cls.csv_patch = patch.object(server, "CSV", CSV_PATH)
        cls.csv_patch.start()

        server.init_db()
        cls.httpd = ThreadingHTTPServer(("127.0.0.1", 0), server.Handler)
        cls.port = cls.httpd.server_address[1]
        cls.thread = threading.Thread(target=cls.httpd.serve_forever, daemon=True)
        cls.thread.start()
        cls.base_url = f"http://127.0.0.1:{cls.port}"

    @classmethod
    def tearDownClass(cls):
        cls.httpd.shutdown()
        cls.httpd.server_close()
        cls.thread.join(timeout=2)
        cls.csv_patch.stop()
        cls.db_patch.stop()
        cls.temp_dir.cleanup()

    def get_json(self, path):
        with urlopen(self.base_url + path, timeout=5) as response:
            return response.status, json.loads(response.read().decode("utf-8"))

    def get_error_json(self, path):
        with self.assertRaises(HTTPError) as context:
            urlopen(self.base_url + path, timeout=5)
        body = context.exception.read().decode("utf-8")
        return context.exception.code, json.loads(body)

    def test_database_contains_all_four_current_scenarios(self):
        data = server.load_soil()
        self.assertEqual(len(data), 4)
        self.assertEqual(data["scenario"].nunique(), 4)

    def test_scores_api_returns_ranked_scenarios(self):
        status, payload = self.get_json("/api/scores")
        self.assertEqual(status, 200)
        self.assertEqual(len(payload), 4)
        self.assertTrue(all("scenario" in row and "shi" in row for row in payload))
        values = [row["shi"] for row in payload]
        self.assertEqual(values, sorted(values, reverse=True))

    def test_health_api_reports_database_record_count(self):
        status, payload = self.get_json("/api/health")
        self.assertEqual(status, 200)
        self.assertEqual(payload["status"], "ok")
        self.assertEqual(payload["soil_records"], 4)

    def test_sensitivity_api_reports_twenty_seven_combinations(self):
        status, payload = self.get_json("/api/sensitivity")
        self.assertEqual(status, 200)
        self.assertEqual(payload["weight_combinations"], 27)
        self.assertEqual(len(payload["results"]), 4)

    def test_invalid_weight_parameter_returns_bad_request(self):
        status, payload = self.get_error_json("/api/scores?phys=-1")
        self.assertEqual(status, 400)
        self.assertIn("error", payload)

    def test_unknown_api_endpoint_returns_not_found(self):
        status, payload = self.get_error_json("/api/not-a-real-endpoint")
        self.assertEqual(status, 404)
        self.assertIn("error", payload)


if __name__ == "__main__":
    unittest.main(verbosity=2)
