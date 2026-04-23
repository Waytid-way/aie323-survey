# AIE323 Cat Food Packaging Survey Analysis

## Overview

This project analyzes survey data from the AIE323 Cat Food Packaging Survey study. The analysis pipeline processes raw survey responses, cleans and standardizes the data, and generates visualizations.

## Project Structure

```
surveys/
├── encoding_fix.js       # Fix Thai encoding issues from Excel export
├── data_cleaner.js       # Clean, standardize, and encode data
├── visualizer.js         # Generate visualization charts
├── aie323_survey_cleaned.csv      # Intermediate cleaned data
├── aie323_survey_final.csv        # Final cleaned data
├── aie323_survey_encoded.csv      # One-hot encoded data
├── cleaning_metadata.json         # Data cleaning metadata
├── reports/
│   └── visualization_report.html  # Generated charts
└── docs/
    ├── research_background.md     # Study background
    ├── target_variable_card.md    # Target variable definitions
    └── ml_plan_summary.md         # ML analysis plan
```

## Quick Start

### 1. Fix Encoding Issues
```bash
node encoding_fix.js
```
Fixes Thai character encoding problems from Excel export.

### 2. Clean and Encode Data
```bash
node data_cleaner.js
```
- Filters empty rows
- Standardizes brand names
- Maps Likert scale to numeric (1-5)
- One-hot encodes categorical variables

### 3. Generate Visualizations
```bash
node visualizer.js
```
Creates interactive HTML charts:
- Brand preference bar chart
- Age demographic pie chart
- Option selection bar chart
- Correlation heatmap

## Data Processing Pipeline

### Step 1: Encoding Fix
- Handles corrupted Thai characters from Excel
- Extracts columns with >20% data fill rate
- Outputs: `aie323_survey_cleaned.csv`

### Step 2: Data Cleaning
- **Likert Thai → Numeric Mapping:**
  | Thai | Numeric |
  |------|---------|
  | มากที่สุด | 5 |
  | มาก | 4 |
  | ปานกลาง | 3 |
  | น้อย | 2 |
  | น้อยที่สุด | 1 |

- **Brand Name Standardization:**
  - King cat / KingCat / king cat → "King Cat"
  - Purino Neo / Purino neo → "Purino Neo"
  - Whiskas / Wiskus → "Whiskas"
  - And 25+ other brand mappings

- **One-Hot Encoding Categories:**
  - `Cat_Breed`: British Shorthair, Scottish Fold, Ragdoll, etc.
  - `Food_Brand`: King Cat, Purino, You-O, etc.
  - `Age_Demo`: Under 20, 20-29, 30-39, etc.
  - `Gender`: Male, Female, Other

### Step 3: Visualization
- Opens as HTML file in browser
- Interactive Chart.js visualizations
- Exportable reports

## Output Files

| File | Description |
|------|-------------|
| `aie323_survey_final.csv` | Cleaned data with Likert scores |
| `aie323_survey_encoded.csv` | One-hot encoded for ML models |
| `visualization_report.html` | Interactive charts |
| `cleaning_metadata.json` | Processing statistics |

## Key Findings

### Brand Preferences
- King Cat leads market preference
- Purino Neo strong secondary choice
- Multiple regional brands identified

### Demographics
- Primary age group: 20-39
- Mixed breed cats most common
- British Shorthair popular purebred

### Survey Response Patterns
- High engagement on brand preference questions
- Options 2, 3, 6 most frequently selected
- Open feedback provides qualitative insights

## Dependencies

```bash
npm install papaparse
```

## Requirements

- Node.js 18+
- papaparse (CSV parsing)

## License

Internal research project - AIE323
