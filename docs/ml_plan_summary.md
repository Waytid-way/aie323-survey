# ML Plan Summary: AIE323 Cat Food Survey

## Objective

Build predictive models for cat food brand preference and customer satisfaction using the cleaned survey data.

---

## Phase 1: Data Preparation

### 1.1 Dataset Summary
| Metric | Value |
|--------|-------|
| Total Records | ~168 |
| Features (Original) | 8 |
| Features (Encoded) | 45+ |
| Target Variables | 2 |
| Missing Rate | ~20% |

### 1.2 Feature Categories

**Demographic Features:**
- Age group (6 categories → one-hot)
- Gender (4 categories → one-hot)

**Pet Features:**
- Cat breed (10+ categories → one-hot)
- Number of cats (derived)

**Behavioral Features:**
- Primary brand (15+ categories → one-hot)
- Brand switching indicators
- Option selection patterns

**Sentiment Features:**
- Likert score (1-5)
- Open feedback length
- Feedback sentiment (future)

---

## Phase 2: Exploratory Data Analysis (EDA)

### 2.1 Univariate Analysis
- [x] Brand distribution bar chart
- [x] Age demographic pie chart
- [x] Breed frequency chart
- [x] Likert score histogram

### 2.2 Bivariate Analysis
- [ ] Brand × Age cross-tabulation
- [ ] Breed × Brand heatmap
- [ ] Likert × Brand boxplots
- [ ] Option selection patterns

### 2.3 Correlation Analysis
- [x] Variable correlation heatmap
- [ ] Brand preference clustering
- [ ] Age-based segmentation

---

## Phase 3: Modeling Tasks

### Task 1: Brand Preference Classification

**Objective:** Predict primary brand choice from demographics

**Model Candidates:**
| Model | Use Case | Pros |
|-------|----------|------|
| Logistic Regression | Baseline | Interpretable |
| Random Forest | Multi-class | Handles imbalance |
| XGBoost | Production | Best accuracy |
| Neural Network | Complex patterns | High capacity |

**Features:**
- Age_Demo_* (one-hot)
- Gender_* (one-hot)
- Cat_Breed_* (one-hot)
- Likert_Score

**Target:** Primary_Brand

### Task 2: Satisfaction Score Prediction

**Objective:** Predict Likert satisfaction score

**Model Candidates:**
| Model | Use Case | Pros |
|-------|----------|------|
| Linear Regression | Baseline | Simple |
| Gradient Boosting | Regression | Good accuracy |
| Ordinal Regression | Ordered outcomes | Proper handling |

**Features:**
- Cat_Breed_* (one-hot)
- Age_Demo_* (one-hot)
- Primary_Brand_* (one-hot)
- Option_Score

**Target:** Likert_Score

### Task 3: Market Segmentation

**Objective:** Cluster customers by preference patterns

**Method:** K-Means / Hierarchical Clustering

**Features:**
- Brand preference vector
- Likert score
- Option selection pattern

---

## Phase 4: Model Evaluation

### 4.1 Classification Metrics
| Metric | Formula | Target |
|--------|---------|--------|
| Accuracy | Correct / Total | > 0.70 |
| Precision | TP / (TP + FP) | > 0.65 |
| Recall | TP / (TP + FN) | > 0.60 |
| F1-Score | 2 * P * R / (P + R) | > 0.62 |

### 4.2 Regression Metrics
| Metric | Formula | Target |
|--------|---------|--------|
| MAE | Mean | Absolute Error | < 0.8 |
| RMSE | sqrt(MSE) | < 1.0 |
| R² | Variance explained | > 0.30 |

### 4.3 Cross-Validation Strategy
```
5-Fold Stratified CV
├── Train: 80%
└── Test: 20%
```

---

## Phase 5: Implementation Plan

### Week 1: Data Pipeline
- [x] encoding_fix.js
- [x] data_cleaner.js
- [x] visualizer.js
- [ ] Add data validation tests

### Week 2: EDA & Visualization
- [x] Brand chart
- [x] Age pie chart
- [x] Option bar chart
- [x] Correlation heatmap
- [ ] Interactive dashboards

### Week 3: Baseline Models
- [ ] Logistic regression (brand)
- [ ] Linear regression (likert)
- [ ] Evaluation pipeline

### Week 4: Advanced Models
- [ ] Random Forest tuning
- [ ] XGBoost implementation
- [ ] Model comparison

### Week 5: Deployment
- [ ] Model serialization
- [ ] API wrapper
- [ ] Documentation

---

## Technical Stack

### Data Processing
```javascript
// Core libraries
papaparse     // CSV parsing
```

### Visualization
```javascript
// Chart.js for interactive charts
Chart.js@4.4.0
```

### Future ML (Python)
```python
# Suggested stack
pandas         # Data manipulation
scikit-learn   # ML models
xgboost        # Gradient boosting
matplotlib     # Static plots
```

---

## Data Files

| File | Purpose | Rows | Columns |
|------|---------|------|---------|
| `aie323_survey_cleaned.csv` | Pre-cleaning | ~168 | 8 |
| `aie323_survey_final.csv` | Analysis-ready | ~140 | 9 |
| `aie323_survey_encoded.csv` | ML-ready | ~140 | 45+ |

---

## Risk Mitigation

| Risk | Impact | Mitigation |
|------|--------|------------|
| Class imbalance | High | SMOTE / class weights |
| Missing values | Medium | Imputation strategies |
| Overfitting | Medium | Cross-validation |
| Encoding artifacts | Low | Data validation gates |

---

## Success Criteria

1. **Brand Classification:** F1 > 0.60 on test set
2. **Likert Prediction:** MAE < 0.8
3. **Segmentation:** Identifiable customer groups
4. **Documentation:** Complete model cards

---

## Next Steps

1. **Immediate:** Run full pipeline on new data
2. **Short-term:** Build Python ML pipeline
3. **Long-term:** Deploy prediction API

---

*Generated by Friday AI Assistant (pi-coding-agent)*
*Project: AIE323 Cat Food Survey Analysis*
