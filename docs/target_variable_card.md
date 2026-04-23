# Target Variable Card: AIE323 Survey Analysis

## Overview

This document defines the target variables for the cat food packaging survey analysis pipeline.

---

## TV-01: Primary Brand Preference

| Property | Value |
|----------|-------|
| **Variable Name** | `Primary_Brand` |
| **Type** | Categorical (Nominal) |
| **Source Column** | Primary_Brand |
| **Encoding** | One-hot (one-hot encoded as `Food_Brand_*`) |
| **Cardinality** | 15+ unique brands |
| **Missing Handling** | Rows with empty Primary_Brand filtered |

### Standardized Values
| Raw Input | Normalized |
|-----------|------------|
| King cat, KingCat, king cat | King Cat |
| Purino Neo, purino neo | Purino Neo |
| You-O, Youo | You-O |
| Whiskas, Wiskus | Whiskas |

### Use Cases
- Brand preference classification
- Market share estimation
- Brand loyalty analysis

---

## TV-02: Likert Scale Satisfaction Score

| Property | Value |
|----------|-------|
| **Variable Name** | `Likert_Score` |
| **Type** | Numeric (Ordinal) |
| **Source Column** | Derived from Open_Reason (Option selections) |
| **Range** | 1-5 |
| **Default** | 3 (neutral) if not specified |

### Thai → Numeric Mapping
| Thai Text | Numeric | Interpretation |
|-----------|---------|----------------|
| มากที่สุด | 5 | Most/Strongest agreement |
| มาก | 4 | Much/Strong agreement |
| ปานกลาง | 3 | Moderate/Neutral |
| น้อย | 2 | Little/Weak agreement |
| น้อยที่สุด | 1 | Least/Weakest agreement |

### Parsing Logic
```javascript
// Extract highest option number as primary score
const values = parseLikertValues(Open_Reason);
// Option 5 → 5, Option 3 → 3, etc.
Likert_Score = Math.max(...values) || 3;
```

---

## TV-03: Cat Breed Category

| Property | Value |
|----------|-------|
| **Variable Name** | `Cat_Breed` |
| **Type** | Categorical (Nominal) |
| **Source Column** | Cat_Breed |
| **Encoding** | One-hot (one-hot encoded as `Cat_Breed_*`) |
| **Cardinality** | 10+ breed categories |

### Categories
| Breed | One-Hot Column |
|-------|----------------|
| British Shorthair | `Cat_Breed_British_Shorthair` |
| Scottish Fold | `Cat_Breed_Scottish_Fold` |
| Ragdoll | `Cat_Breed_Ragdoll` |
| Persian | `Cat_Breed_Persian` |
| Munchkin | `Cat_Breed_Munchkin` |
| Siamese | `Cat_Breed_Siamese` |
| Exotic Shorthair | `Cat_Breed_Exotic_Shorthair` |
| Thai | `Cat_Breed_Thai` |
| American Shorthair | `Cat_Breed_American_Shorthair` |
| Mixed | `Cat_Breed_Mixed` |

### Multi-Breed Handling
Rows with multiple breeds separated by commas are expanded:
- "British Shorthair, Scottish Fold" → Both `Cat_Breed_British_Shorthair=1` and `Cat_Breed_Scottish_Fold=1`

---

## TV-04: Age Demographic Group

| Property | Value |
|----------|-------|
| **Variable Name** | `Age_Demo` |
| **Type** | Categorical (Ordinal) |
| **Source Column** | Age_Demo, Age_Range |
| **Encoding** | One-hot (one-hot encoded as `Age_Demo_*`) |
| **Cardinality** | 6 groups |

### Categories
| Group | Range | One-Hot Column |
|-------|-------|----------------|
| Under 20 | < 20 | `Age_Demo_Under_20` |
| Young Adult | 20-29 | `Age_Demo_20-29` |
| Adult | 30-39 | `Age_Demo_30-39` |
| Middle Age | 40-49 | `Age_Demo_40-49` |
| Senior | 50-59 | `Age_Demo_50-59` |
| Elderly | 60+ | `Age_Demo_60+` |

---

## TV-05: Gender

| Property | Value |
|----------|-------|
| **Variable Name** | `Gender` |
| **Type** | Categorical (Nominal) |
| **Source Column** | Gender (if present) |
| **Encoding** | One-hot |
| **Cardinality** | 4 categories |

### Categories
| Value | One-Hot Column |
|-------|----------------|
| Male | `Gender_Male` |
| Female | `Gender_Female` |
| Other | `Gender_Other` |
| Prefer not to say | `Gender_Prefer_not_to_say` |

---

## TV-06: Option Selection Score

| Property | Value |
|----------|-------|
| **Variable Name** | `Option_Score` |
| **Type** | Numeric (Count) |
| **Source Column** | Open_Reason |
| **Range** | 0-10 (count of options selected) |

### Calculation
```javascript
const options = Open_Reason.match(/Option\s*(\d+)/gi);
Option_Score = options ? options.length : 0;
```

---

## Feature Engineering Rules

### 1. Empty Row Filtering
```javascript
if (isEmptyRow(row)) {
  // Skip row - no meaningful data beyond timestamp
}
```

### 2. Brand Name Normalization
```javascript
function normalizeBrand(brand) {
  const lower = brand.toLowerCase().trim();
  return BRAND_MAPPING[lower] || titleCase(brand);
}
```

### 3. Likert Extraction
```javascript
function getPrimaryLikert(text) {
  const values = parseLikertValues(text);
  return values.length > 0 ? Math.max(...values) : null;
}
```

---

## Output Schema

### Final CSV Columns
```
Timestamp, Age_Range, Cat_Breed, Food_Brand, Primary_Brand, 
Open_Reason, Open_Suggestion, Age_Demo, Likert_Score
```

### Encoded CSV Columns
```
Timestamp, Likert_Score, Option_Score,
Cat_Breed_*, Food_Brand_*, Age_Demo_*, Gender_*
```

---

## Data Quality Gates

| Gate | Condition | Action |
|------|-----------|--------|
| Timestamp Valid | Matches `\d{1,2}\/\d{1,2}\/\d{4}` | Keep/Reject |
| Non-Empty Row | Has data beyond timestamp | Keep/Filter |
| Brand Normalized | In BRAND_MAPPING | Normalize |
| Likert Valid | 1-5 range | Keep/Default 3 |
