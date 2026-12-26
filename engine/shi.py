"""Soil Health Index engine. Run:  python engine/shi.py"""
from pathlib import Path
from math import isfinite
import pandas as pd

# column: (group, rule, low, high)
RULES = {
    "bulk_density": ("phys", "less", 1.1, 1.7),
    "porosity": ("phys", "more", 35, 60),
    "organic_carbon": ("chem", "more", 0.2, 1.0),
    "ph": ("chem", "optimum", 6.75, 1.75),   # ideal, tolerance
    "microbial_biomass": ("bio", "more", 100, 450),
    "earthworms": ("bio", "more", 0, 18),
}
WEIGHTS = {"phys": 0.34, "chem": 0.33, "bio": 0.33}

def normalise(v, rule, a, b):
    if rule == "optimum":
        s = 1 - abs(v - a) / b
    else:
        s = (v - a) / (b - a)
        if rule == "less":
            s = 1 - s
    return max(0.0, min(1.0, s))

def validate_soil_data(df):
    if df.empty:
        raise ValueError("Soil dataset is empty")

    missing = [c for c in RULES if c not in df.columns]
    if missing:
        raise ValueError(f"Missing soil indicators: {', '.join(missing)}")

    clean = df.copy()

    for c in RULES:
        values = pd.to_numeric(clean[c], errors="coerce")

        if values.isna().any() or not values.map(isfinite).all():
            raise ValueError(f"Invalid or missing measurement: {c}")

        if (values < 0).any():
            raise ValueError(f"Negative measurement: {c}")

        clean[c] = values

    if (clean["ph"] > 14).any():
        raise ValueError("pH must be between 0 and 14")

    if (clean["porosity"] > 100).any():
        raise ValueError("Porosity must be between 0 and 100")

    return clean

def shi(df, weights):
    df = validate_soil_data(df)
    total = sum(weights.values())
    score = 0
    for g, w in weights.items():
        cols = [c for c, r in RULES.items() if r[0] == g]
        group = sum(df[c].apply(normalise, args=RULES[c][1:]) for c in cols) / len(cols)
        score += group * w / total
    return (score * 100).round(1)

if __name__ == "__main__":
    df = pd.read_csv(Path(__file__).parent.parent / "data" / "soil_data.csv")
    df["SHI"] = shi(df, WEIGHTS)
    print(df.sort_values("SHI", ascending=False)[["scenario", "SHI"]].to_string(index=False))
    # sensitivity test: does the winner change when each weight moves +/-50%?
    winners = set()
    for g in WEIGHTS:
        for f in (0.5, 1.5):
            w = dict(WEIGHTS, **{g: WEIGHTS[g] * f})
            winners.add(df.loc[shi(df, w).idxmax(), "scenario"])
    print("Ranking winner stable:", len(winners) == 1, winners)
