import unittest
import pandas as pd
from shi import normalise, shi, WEIGHTS, RULES
from server import init_db, scores

class TestSHI(unittest.TestCase):
    def test_limits(self):
        self.assertEqual(normalise(99, "more", 0, 10), 1.0)
        self.assertEqual(normalise(99, "less", 0, 10), 0.0)
        self.assertEqual(normalise(6.75, "optimum", 6.75, 1.75), 1.0)

    def test_best_possible_soil_scores_100(self):
        best = {c: (r[2] if r[1] in ("optimum", "less") else r[3]) for c, r in RULES.items()}
        self.assertEqual(shi(pd.DataFrame([best]), WEIGHTS)[0], 100)

    def test_database_ranking(self):
        init_db()
        self.assertEqual(len(scores(WEIGHTS)), 4)

if __name__ == "__main__":
    unittest.main()
