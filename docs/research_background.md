# Research Background: AIE323 Cat Food Packaging Survey

## Study Overview

**Project Code:** AIE323  
**Title:** Cat Food Packaging Consumer Preferences Study  
**Date:** June 2024  
**Sample Size:** ~168 responses  

## Research Objectives

1. **Primary Objective:** Understand cat owner preferences for cat food packaging attributes
2. **Secondary Objectives:**
   - Identify key factors influencing brand selection
   - Map demographic patterns in packaging preferences
   - Analyze correlation between breed/types and food preferences

## Methodology

### Data Collection
- **Method:** Online survey distributed via Telegram and social media
- **Language:** Thai with Romanized alternatives
- **Duration:** Single submission per respondent

### Survey Structure
| Section | Columns | Purpose |
|---------|---------|---------|
| Demographics | Age_Range, Age_Demo, Gender | Respondent profiling |
| Pet Info | Cat_Breed | Understanding cat population |
| Brand Preferences | Food_Brand, Primary_Brand | Brand choice analysis |
| Packaging Factors | Open_Reason (Options) | What drives decisions |
| Open Feedback | Open_Suggestion | Qualitative insights |

## Key Research Questions

### Q1: What packaging attributes matter most?
Analyzed via Option selection frequency in `Open_Reason` column.

### Q2: Do preferences vary by cat breed?
Cross-tabulated via one-hot encoded breed categories.

### Q3: Are there demographic patterns in brand loyalty?
Correlated via age group and brand preference heatmap.

### Q4: What is the typical Likert scale satisfaction?
Mapped from Thai responses to 1-5 numeric scale.

## Data Quality Notes

### Known Limitations
1. **Encoding Issues:** Thai characters corrupted during Excel export (shows as `?`)
2. **Incomplete Responses:** Many rows have only timestamp
3. **Mixed Languages:** Thai and English in same fields
4. **Duplicate Entries:** Potential duplicate submissions

### Data Cleaning Impact
- ~30 empty rows filtered (no data beyond timestamp)
- Brand names standardized (King Cat variants → "King Cat")
- Likert responses mapped to numeric scale

## Target Population

**Inclusion Criteria:**
- Cat owners in Thailand
- Age 18+
- Active social media/Telegram users

**Exclusion Criteria:**
- Non-cat owners
- Incomplete submissions

## Survey Distribution Channels

1. Telegram cat owner groups
2. Facebook pet communities
3. LINE official accounts
4. Direct messaging

## Data Schema

```
Timestamp          - Submission datetime
Age_Range          - Self-reported age bracket
Cat_Breed          - Primary cat breed(s)
Food_Brand         - Brands currently used
Primary_Brand      - Main brand preference
Open_Reason        - Option selections (1-10)
Open_Suggestion    - Free-text feedback
Age_Demo           - Demographic age group
```

## Expected Analysis Outcomes

1. **Brand Ranking:** Hierarchical preference order
2. **Demographic Segments:** Age-based preference clusters
3. **Packaging Insights:** Most valued attributes
4. **Correlation Matrix:** Relationships between variables

## Research Team

- Survey Design: AIE323 Research Team
- Data Collection: Digital outreach
- Analysis: Friday AI Assistant (pi-coding-agent)

## References

- Original survey instrument: `BU Data from Survey Cases_final(5).csv`
- Cleaning specifications: `cleaning_metadata.json`
