# MulchWise: Impact of Plastic Mulching on Soil Health

## Run
- Website: open website/index.html in Chrome (works offline; only the font needs internet).
- Full app: pip install pandas, python engine/server.py, open http://localhost:8000
- Tests: python engine/test_shi.py
- Scores only: python engine/shi.py

## Revised objectives (software)
1. Build a structured dataset of soil indicators from published studies on mulched and non-mulched soils.
2. Develop a Soil Health Index engine that compares mulch options, with a weight sensitivity test.
3. Build a web tool that forecasts plastic residue and recommends a mulching practice.

## Before submitting
The values in data/soil_data.csv are ILLUSTRATIVE placeholders. Replace them with values from
cited papers (add a source column), paste the same rows into `csv` in index.html, and only
then quote any result. The 70% field cover and index limits are assumptions.

## Viva answers
- Where is the software engineering? Data handling, scoring algorithm, simulation, UI, testing.
- Did you test soil? No. Secondary data only, as stated in our scope.
- Is it AI? No. It is a weighted index and rule based advisor.
- How is residue computed? thickness (um) x 9.2 = kg/ha of LDPE at full cover, x 0.7 cover x fraction left x seasons.
