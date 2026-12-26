"""Compare SHI rankings under different category weights."""

from itertools import product
from pathlib import Path

import pandas as pd
from shi import WEIGHTS, shi, validate_soil_data


def sensitivity_analysis(df):
    df = validate_soil_data(df)

    if "scenario" not in df.columns:
        raise ValueError("Missing scenario column")

    names = df["scenario"].astype("string").str.strip()

    if names.isna().any() or names.eq("").any() or names.duplicated().any():
        raise ValueError("Scenario names must be nonempty and unique")

    groups = list(WEIGHTS)
    baseline = shi(df, WEIGHTS)

    summary = pd.DataFrame({
        "scenario": names,
        "baseline": baseline
    })

    trials = []

    # Test all 27 weight combinations
    for factors in product((0.5, 1.0, 1.5), repeat=len(groups)):
        weights = {
            g: WEIGHTS[g] * f
            for g, f in zip(groups, factors)
        }

        trials.append(shi(df, weights))

    results = pd.concat(trials, axis=1)

    ranks = results.rank(
        axis=0,
        ascending=False,
        method="min"
    )

    summary["min_shi"] = results.min(axis=1)
    summary["max_shi"] = results.max(axis=1)

    summary["best_rank"] = ranks.min(axis=1).astype(int)
    summary["worst_rank"] = ranks.max(axis=1).astype(int)

    summary["top_finishes"] = ranks.eq(1).sum(axis=1)

    summary["top_pct"] = (
        100 * summary["top_finishes"] / len(trials)
    ).round(1)

    return summary.sort_values(
        "baseline", ascending=False
    ), len(trials)


if __name__ == "__main__":
    path = (
        Path(__file__).resolve().parent.parent
        / "data"
        / "soil_data.csv"
    )

    report, count = sensitivity_analysis(pd.read_csv(path))

    print(f"Weight combinations tested: {count}")
    print(report.to_string(index=False))

    print("\nTop finishes include ties; percentages are not probabilities.")
    print("Results describe the supplied dataset and tested weights only.")