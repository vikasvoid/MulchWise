# MulchWise: Impact of Plastic Mulching on Soil Health

## 1. Project Overview

MulchWise is a software-based project designed to compare the effects of different mulching practices on soil health.

It uses six soil indicators to calculate a Soil Health Index (SHI), compare mulching scenarios, and examine how changes in indicator weights affect the results.

The project also provides a web interface, a 3D visualization component, and a backend for processing soil data.

**Important:** The current dataset contains illustrative placeholder values. These values are not verified experimental measurements and must not be used to make scientific conclusions.

## 2. Project Objectives

1. Organize soil-health indicators for different mulching scenarios.
2. Develop a Soil Health Index to compare soil conditions.
3. Evaluate how changes in indicator weights affect scenario rankings.
4. Develop a web-based dashboard for displaying results.
5. Provide a software-based comparison of mulching practices.

## 3. Mulching Scenarios

The project considers four scenarios:

| Scenario | Description |
|---|---|
| No mulch | Soil without a mulch covering |
| LDPE film | Low-density polyethylene plastic mulch |
| Biodegradable film | Biodegradable plastic mulch |
| Straw mulch | Organic straw-based mulch |

## 4. Soil Health Indicators

The SHI engine considers six indicators:

| Indicator | Description |
|---|---|
| Bulk density | Indicates soil compaction |
| Porosity | Represents the pore space in soil |
| Organic carbon | Indicates organic carbon content |
| pH | Represents soil acidity or alkalinity |
| Microbial biomass | Represents soil microbial biomass |
| Earthworm abundance | Represents earthworm population |

The indicators are grouped into three categories:

- **Physical:** Bulk density and porosity.
- **Chemical:** Organic carbon and pH.
- **Biological:** Microbial biomass and earthworm abundance.

## 5. System Architecture

The project consists of four main components:

1. **Dataset:** Stores soil-health measurements for different scenarios.
2. **Backend engine:** Validates data and calculates Soil Health Index scores.
3. **Sensitivity analysis:** Evaluates the effect of different indicator weights.
4. **Frontend:** Displays comparisons and visualizations through a web interface.

### Technologies Used

- Python
- Pandas
- SQLite
- HTML
- CSS
- JavaScript
- WebGL / 3D visualization

## 6. Project Structure

```text
MulchWise/
│
├── data/
│   └── soil_data.csv
│
├── engine/
│   ├── shi.py
│   ├── sensitivity.py
│   ├── server.py
│   └── test_shi.py
│
├── website/
│   ├── index.html
│   └── scene.js
│
├── requirements.txt
└── README.md
```

## 7. Installation and Execution

### Requirements

- Python 3
- pip
- Modern web browser

### Step 1: Install dependencies

Open a terminal in the project directory and execute:

```bash
python -m pip install -r requirements.txt
```

### Step 2: Run the backend server

```bash
python engine/server.py
```

### Step 3: Open the application

Open the following URL in your browser:

```text
http://localhost:8000
```

### Step 4: Run the tests

```bash
python engine/test_shi.py
```

### Step 5: Run the SHI calculation separately

```bash
python engine/shi.py
```

To stop the backend server, press `Ctrl + C` in the terminal.

## 8. Soil Health Index Methodology

The Soil Health Index (SHI) converts individual soil measurements into normalized scores between 0 and 1.

The normalized scores are combined into three categories:

- Physical health
- Chemical health
- Biological health

The category weights are:

| Category | Weight |
|---|---:|
| Physical | 0.34 |
| Chemical | 0.33 |
| Biological | 0.33 |

The final SHI score is calculated on a scale of 0 to 100.

A higher score represents a better result according to the project's scoring rules.

### Indicator Scoring

The engine considers the direction of each indicator:

- Bulk density: lower values receive higher scores.
- Porosity: higher values receive higher scores.
- Organic carbon: higher values receive higher scores.
- pH: values closer to the defined optimum receive higher scores.
- Microbial biomass: higher values receive higher scores.
- Earthworm abundance: higher values receive higher scores.

The scoring ranges and optimum values are defined in `engine/shi.py`. They are model assumptions and require scientific validation before the results can be interpreted as measured soil health.

## 9. Sensitivity Analysis

Sensitivity analysis examines whether the comparison changes when category weights are modified.

The implementation tests 27 weight combinations by applying three factors to each of the three categories:

- 0.5
- 1.0
- 1.5

The analysis evaluates:

- Minimum SHI score
- Maximum SHI score
- Best ranking
- Worst ranking
- Number of times a scenario achieves a top finish
- Percentage of top finishes

The top-finish percentage is a descriptive result of the tested combinations. It is not a probability that a scenario will perform best in real agricultural conditions.

Because the SHI calculation normalizes weights, proportionally scaling all category weights by the same factor does not change the final scores.

## 10. Backend API

The backend uses Python's HTTP server functionality and SQLite for data storage.

### GET /api/health

Checks whether the backend is running and reports the number of soil records.

Example response:

```json
{
  "status": "ok",
  "soil_records": 4
}
```

### GET /api/scores

Returns the SHI scores for the available scenarios.

Example:

```text
http://localhost:8000/api/scores
```

Optional category weights can be provided:

```text
http://localhost:8000/api/scores?phys=0.34&chem=0.33&bio=0.33
```

### GET /api/sensitivity

Returns the sensitivity analysis results for the 27 weight combinations.

```text
http://localhost:8000/api/sensitivity
```

### Error Responses

The backend returns appropriate HTTP error codes:

- `400`: Invalid request or weight parameters.
- `404`: Unknown API endpoint.
- `500`: Internal server error.

## 11. Dataset

The dataset is stored in:

```text
data/soil_data.csv
```

It contains the following columns:

| Column | Description |
|---|---|
| scenario | Mulching scenario name |
| bulk_density | Soil bulk density |
| porosity | Soil porosity |
| organic_carbon | Soil organic carbon |
| ph | Soil pH |
| microbial_biomass | Soil microbial biomass |
| earthworms | Earthworm abundance |

**Dataset status:** The current values are illustrative placeholders. They have not been established as measurements from published research papers.

Before drawing scientific conclusions, the dataset must be updated using verified published research. Each measurement should have a traceable source, units, experimental conditions, and appropriate references.

Any changes to the dataset structure must also be coordinated with the backend and frontend so that all components use consistent data.

## 12. Plastic Residue Estimation

The project includes a simplified plastic residue estimation approach.

The documented calculation uses:

```text
Plastic residue =
Thickness (µm) × 9.2
× Field cover fraction
× Remaining plastic fraction
× Number of seasons
```

The current documentation assumes a field-cover fraction of 0.7.

This is a model assumption, not a universal formula for all mulch materials. The estimate is intended for LDPE plastic and must not automatically be applied to biodegradable films or straw mulch.

Actual residue depends on material properties, field conditions, degradation, and management practices.

## 13. Testing and Validation

The automated tests are located in:

```text
engine/test_shi.py
```

The test suite covers:

- Soil-data validation
- Missing and invalid measurements
- Negative values
- Invalid weight configurations
- SHI normalization
- SHI score range
- Weight-scaling behaviour
- Sensitivity analysis
- Scenario validation
- SQLite database operations
- API responses and error handling

**Latest recorded local test run:** 28 tests passed successfully.

These are software tests. They do not represent physical soil experiments or independent scientific validation of the scoring model.

## 14. Research and References

### Reference 1

Sintim, H. Y., et al. (2020).
"Four Years of Continuous Use of Soil-biodegradable Plastic Mulch: Impact on Soil and Groundwater Quality."
Geoderma.

https://doi.org/10.1016/j.geoderma.2020.114099

This four-year field study compared polyethylene, two biodegradable
plastic mulches, paper mulch, and no mulch at two locations.
### Reference 2

Baloš, M., Petrović, A., et al. (2024).

"Effects of Polyethylene Microplastics in Agricultural Soil on Eisenia fetida (Annelida: Oligochaeta) Behavior, Biomass, and Mortality."

*Agriculture*, 14, 578.

https://doi.org/10.3390/agriculture14040578

**Relevance:** Investigates earthworm avoidance, biomass changes and mortality under polyethylene microplastic exposure.

**Experimental details:** Three agricultural soil types, polyethylene microplastic concentrations of 0.1%, 0.2% and 0.3%, and laboratory bioassays.

**Limitation:** This study does not measure earthworm abundance under agricultural mulch treatments. Its results must not be directly entered into the current SHI dataset.
### Reference 3

Kong, M., Huang, M.-J., Zhang, Z.-X., Long, J., Siddique, K. H. M., and Zhang, D.-M. (2024).

"Effects of plastic film mulching on soil microbial carbon metabolic activity and functional diversity at different maize growth stages in cool, semi-arid regions."

*Frontiers in Microbiology*, 15, 1492149.

https://doi.org/10.3389/fmicb.2024.1492149

**Relevance:** Measures soil microbial biomass carbon (MBC), microbial biomass nitrogen (MBN), and microbial biomass phosphorus (MBP) under plastic film mulching and no-mulch treatments.

**Experimental conditions:** A long-term field experiment in Gansu, China, using polyethylene film and maize. Soil samples were collected at seedling, flowering, and maturity stages.

**Key finding:** MBC was significantly higher under film mulch at seedling and maturity stages, but lower at flowering.

**Evidence location:** Figure 3, page 6.

**Limitation:** The study compares polyethylene film with no mulch only. Its results cannot represent biodegradable film or straw mulch directly.
### Reference 4

Liu, Z., Zhao, C., Zhang, P., and Jia, Z. (2023).

"Long-term effects of plastic mulching on soil structure, organic carbon and yield of rainfed maize."

*Agricultural Water Management*, 287, 108447.

https://doi.org/10.1016/j.agwat.2023.108447

**Relevance:** Provides field measurements of soil bulk density and porosity under polyethylene film, biodegradable film, partial mulch coverage, and no mulch.

**Experimental conditions:** Nine-year field experiment (2013–2021) in the semi-arid Loess Plateau, China, using rainfed maize.

**Evidence:** Table 1, page 4, reports bulk density in g/cm³ and porosity in percentages at three soil depths.

**Surface soil results (0–20 cm):**

| Treatment | Bulk density (g/cm³) | Porosity (%) |
|---|---:|---:|
| Polyethylene film | 1.38 | 50.42 |
| Partial mulch coverage | 1.34 | 50.98 |
| Biodegradable film | 1.39 | 49.45 |
| No mulch | 1.43 | 47.50 |

**Limitation:** Results come from one location and crop system. They should not be treated as universal values for all agricultural soils.
**Additional limitation:** Table 3 reports organic carbon concentrations (g/kg) separately for different soil aggregate-size classes and soil depths. These values are not directly interchangeable with a single bulk-soil organic-carbon measurement. Do not copy an individual aggregate value into the SHI dataset as the overall organic-carbon value.
Table 1, page 4, provides bulk density and porosity values for polyethylene film, 50% plastic coverage, biodegradable film and no mulch at 0–20 cm soil depth.
### Reference 5

Sintim, H. Y., Bandopadhyay, S., English, M. E., Bary, A. I., DeBruyn, J. M., Schaeffer, S. M., Miles, C. A., Reganold, J. P., and Flury, M. (2019).

"Impacts of biodegradable plastic mulches on soil health."

*Agriculture, Ecosystems & Environment*, 273, 36–49.

https://doi.org/10.1016/j.agee.2018.12.002

**Relevance:** Evaluates soil pH and several physical, chemical and biological soil properties under biodegradable plastic, polyethylene, paper and no-mulch treatments.

**Experimental conditions:** Two-year field experiment (2015–2017) at Knoxville, Tennessee, and Mount Vernon, Washington, under pie pumpkin production.

**Key finding:** Mulching affected soil pH differently across locations and seasons. In spring 2017, polyethylene reduced soil pH by 0.4 units compared with no mulch at Knoxville.

**Evidence:** Soil pH measurements and treatment comparisons are discussed in the Results section and Figure 4, page 8.

**Limitation:** The reported pH changes are relative to baseline. They must not be treated as absolute pH measurements for the dataset.

The project intends to use published research on plastic mulching and its effects on:

- Soil bulk density
- Soil porosity
- Soil organic carbon
- Soil pH
- Soil microbial biomass
- Earthworm abundance

Research values must be included only after checking the original publication and confirming that the measurement units, experimental conditions, and mulch type are comparable.

**Verified research references:** To be added after source verification.

No unverified paper citations or experimental measurements should be presented as established evidence.
### Reference 6

Jin, X. et al. (2017).

"Long-term plastic film mulching and fertilization treatments changed the annual distribution of residual maize straw C in soil aggregates under field conditions: characterization by ¹³C tracing."

*Journal of Soils and Sediments*.

https://doi.org/10.1007/s11368-017-1754-9

**Relevance:** Reports soil organic carbon (SOC) concentration and pH under plastic-film and no-mulch treatments.

**Experimental conditions:** Long-term field experiment in China, with soil measurements from the 0–20 cm layer.

**Limitation:** The reported comparison includes fertilizer-treatment differences. Do not treat the two values as a clean mulch-only comparison.**Important clarification:** Table 1 reports initial soil properties measured at day 0 in 2014. These are baseline measurements, not evidence of changes caused by plastic mulching. Do not use these values as final treatment measurements in `soil_data.csv`.

## 15. Limitations and Assumptions

1. The current soil dataset contains illustrative values.
2. The project does not conduct physical soil experiments.
3. The SHI scoring ranges and category weights are model assumptions.
4. Results depend on the quality and comparability of the input data.
5. Sensitivity analysis evaluates the selected weight combinations, not every possible agricultural condition.
6. Plastic residue estimation uses simplified assumptions.
7. The SHI score is a comparative software index, not a certified soil-health measurement.
8. The project is a weighted-index and rule-based system. It should not be described as an AI model.

## 16. Team Responsibilities

| Team Member | Responsibility |
|---|---|
| Vikas | Core SHI algorithm, backend, database and API |
| Ritesh | Frontend dashboard and UI integration |
| Srujan | 3D visualization |
| Shashidhar | Dataset research, testing and documentation |

## 17. Viva Preparation

**Q1. What is MulchWise?**

MulchWise is a software project that compares different mulching practices using soil-health indicators and a Soil Health Index.

**Q2. What is SHI?**

SHI stands for Soil Health Index. It combines normalized soil-indicator scores into a single comparative score.

**Q3. Which indicators are used?**

Bulk density, porosity, organic carbon, pH, microbial biomass and earthworm abundance.

**Q4. What is sensitivity analysis?**

It evaluates how changes in category weights affect SHI scores and scenario rankings.

**Q5. Does the project conduct actual soil experiments?**

No. The project is designed around secondary research data. The current dataset contains illustrative placeholder values pending verification.

**Q6. Is MulchWise an AI project?**

No. The current implementation uses a weighted scoring algorithm and rule-based logic.

**Q7. Which database is used?**

SQLite is used to store soil data.

**Q8. How is the backend tested?**

The project uses Python automated tests to check data validation, scoring, sensitivity analysis, database operations and API behaviour.

---

**Project:** MulchWise
**Topic:** Impact of Plastic Mulching on Soil Health
**Purpose:** Academic software project and comparative analysis of mulching practices.

## Research Evidence Status

| Soil indicator | Available research evidence | Status |
|---|---|---|
| Bulk density | Liu et al. (2023), field measurements | Treatment values available |
| Porosity | Liu et al. (2023), field measurements | Treatment values available |
| Organic carbon | Liu et al. (2023), carbon measurements | Metric and units require verification |
| pH | Sintim et al. (2019), relative pH changes | Absolute treatment values unavailable |
| Microbial biomass | Kong et al. (2024), microbial biomass measurements | Growth-stage-specific evidence |
| Earthworms | Baloš et al. (2024), laboratory exposure study | Field abundance evidence unavailable |

**Data integrity note:** Research findings from different locations, crops, soil depths, experimental periods and measurement methods must not be combined as though they came from one experiment. Unsupported values must remain clearly identified as illustrative placeholders.
Verified research references: To be added after source verification.
Table 1, page 4, reports bulk density in g/cm³ and porosity in percentages at different soil depths. The values presented below are specifically for the 0–20 cm soil layer.
Do not treat the two values as a clean mulch-only comparison.

**Important clarification:**
**Dataset status:** The dataset contains a mixture of published measurements and illustrative placeholders. Bulk density and porosity values for No mulch, LDPE film, and Biodegradable film are taken from Liu et al. (2023), Table 1, for the 0–20 cm soil layer. The remaining indicator values and Straw mulch measurements are illustrative placeholders, not verified experimental measurements.