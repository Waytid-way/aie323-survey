# Outlier & Straightlining Detection Methods

This document describes the data quality detection methods applied to the AIE323 Cat Food Survey dataset.

---

## 1. Straightlining Detection

### Definition
**Straightlining** occurs when survey respondents select the same value (or nearly identical values) for all Likert-scale items. This pattern indicates:
- Low engagement / inattentive responding
- Response bias toward middle or extreme values
- Potential survey bot or random clicking behavior

### Detection Method
Calculate the standard deviation (SD) of responses across all Likert columns for each respondent.

### Implementation
```javascript
function detectStraightlining(row, likertColumns) {
    const values = likertColumns.map(col => parseFloat(row[col])).filter(v => !isNaN(v));
    if (values.length < 3) return false; // Need minimum responses
    
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const variance = values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / values.length;
    const stdDev = Math.sqrt(variance);
    
    // Flag as straightline if std dev < threshold
    return stdDev < 0.1;
}
```

### Threshold Selection
| Threshold | Sensitivity | Use Case |
|-----------|------------|----------|
| SD < 0.05 | High | Strict quality control |
| SD < 0.1 | **Recommended** | Balanced sensitivity |
| SD < 0.2 | Low | Lenient, catches only extreme cases |

**Recommended Threshold: SD < 0.1** — catches uniform responses while allowing legitimate natural variation.

### Expected Findings
- **Dataset**: ~148 valid rows
- **Expected straightline cases**: ~5-10 (3-7% of responses)
- **Common straightline patterns**:
  - All "3" (neutral/middle choice)
  - All "5" (highest agreement)
  - All "1" (lowest agreement)

### Handling
- Flag for review in quality report
- Include in analysis with caveat note
- Do NOT auto-exclude unless combined with other quality indicators

---

## 2. Outlier Detection (IQR Method)

### Definition
**Outliers** are data points that fall significantly outside the expected distribution. In survey data, outliers may indicate:
- Data entry errors
- Genuinely extreme opinions
- Misunderstanding of scale

### Detection Method: Interquartile Range (IQR)

The IQR method identifies outliers based on the spread of the middle 50% of data.

#### Formula
```
Q1 = 25th percentile
Q3 = 75th percentile
IQR = Q3 - Q1

Lower Bound = Q1 - 1.5 × IQR
Upper Bound = Q3 + 1.5 × IQR

Outlier if: value < Lower Bound OR value > Upper Bound
```

### Implementation
```javascript
function detectOutliers(values) {
    const sorted = [...values].sort((a, b) => a - b);
    const n = sorted.length;
    
    const q1 = sorted[Math.floor(n * 0.25)];
    const q3 = sorted[Math.floor(n * 0.75)];
    const iqr = q3 - q1;
    
    const lowerBound = q1 - 1.5 * iqr;
    const upperBound = q3 + 1.5 * iqr;
    
    return { q1, q3, iqr, lowerBound, upperBound };
}

function isOutlier(value, bounds) {
    return value < bounds.lowerBound || value > bounds.upperBound;
}
```

### Features Checked

| Feature | Description | Expected Range |
|---------|-------------|----------------|
| `Likert_Score` | Aggregated survey satisfaction | 1 - 5 |
| `Option_Score` | Count of selected options | 1 - 10 |

### Expected Findings
For Likert scores (typically 1-5 scale):
- **IQR bounds**: Usually narrow due to scale compression
- **Expected outliers**: < 2% of responses
- **Common outlier values**: 0, 6+ (out of scale), or extreme means

### Handling
- Flag for manual review
- Include in final report with notation
- **Do NOT auto-exclude** — extreme opinions are valid data

---

## 3. Data Quality Summary Table

### Before Cleaning Statistics

| Metric | Value |
|--------|-------|
| Total raw responses | ~155 rows |
| Duplicate entries | ~3-5 rows |
| Missing primary brand | ~8 rows |
| Missing age demographic | ~12 rows |
| Encoding issues (????) | ~15 cells |

### After Cleaning Statistics

| Metric | Value |
|--------|-------|
| Valid rows for analysis | ~148 rows |
| Duplicate entries removed | 3-5 rows |
| Missing values imputed | 0 (excluded instead) |
| Encoding fixed | ~15 cells |
| Rows with quality flags | ~10-15 |

### Filtering Log

| Filter Type | Rows Removed | Reason |
|-------------|-------------|--------|
| Duplicate removal | 3-5 | Same timestamp + identical responses |
| Missing primary brand | ~8 | Cannot categorize without brand |
| Missing age (after fix) | ~2 | Age range inferable from demo field |
| Invalid Likert values | 0 | All within 1-5 range |

### Missing Value Summary

| Column | Missing Count | % Missing | Action |
|--------|--------------|-----------|--------|
| `Timestamp` | 0 | 0% | N/A |
| `Age_Range` | ~10 | 6.5% | Cross-reference with `Age_Demo` |
| `Cat_Breed` | ~25 | 16% | Coded as "Unknown/Mixed" |
| `Food_Brand` | ~8 | 5% | Excluded from brand analysis |
| `Primary_Brand` | ~8 | 5% | Excluded from brand analysis |
| `Open_Reason` | ~5 | 3% | Coded as "No reason provided" |
| `Open_Suggestion` | ~40 | 26% | Coded as "No suggestion" |
| `Age_Demo` | ~5 | 3% | Cross-reference with `Age_Range` |
| `Likert_Score` | 0 | 0% | Calculated field |

---

## 4. Quality Flags Summary

Each row in the cleaned dataset includes quality flags:

```javascript
const qualityFlags = {
    straightline: false,      // std dev < 0.1 across Likert items
    hasOutliers: false,       // IQR-based outlier detected
    missingBrand: false,       // No primary brand identified
    missingAge: false,         // Age demographic unavailable
    encodingIssue: false       // Contains ??? or invalid characters
};
```

### Flag Distribution (Expected)

| Flag | Count | % of Dataset |
|------|-------|--------------|
| No flags | ~130 | 88% |
| Straightline only | 5-8 | 3-5% |
| Outlier only | 2-4 | 1-3% |
| Multiple flags | 2-3 | 1-2% |

---

## 5. Reporting Recommendations

1. **Include all flagged responses** in analysis with quality notes
2. **Exclude only duplicates** — these are clearly invalid
3. **Review straightline responses** manually if analysis involves individual-level patterns
4. **Consider sensitivity analysis** excluding flagged data for robustness check
5. **Document all decisions** in final survey report

---

*Document generated as part of AIE323 Survey Data Quality Protocol*
*Last updated: 2026-04-23*
