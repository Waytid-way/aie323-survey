import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Chi-Square test implementation
function chiSquareTest(contingencyTable) {
  const rows = contingencyTable.length;
  const cols = contingencyTable[0].length;
  
  // Calculate row and column totals
  const rowTotals = contingencyTable.map(row => row.reduce((a, b) => a + b, 0));
  const colTotals = [];
  for (let j = 0; j < cols; j++) {
    let sum = 0;
    for (let i = 0; i < rows; i++) {
      sum += contingencyTable[i][j];
    }
    colTotals.push(sum);
  }
  const total = rowTotals.reduce((a, b) => a + b, 0);
  
  if (total === 0) return { chi2: 0, pValue: 1 };
  
  // Calculate expected frequencies and chi-square statistic
  let chi2 = 0;
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      const expected = (rowTotals[i] * colTotals[j]) / total;
      if (expected > 0) {
        chi2 += Math.pow(contingencyTable[i][j] - expected, 2) / expected;
      }
    }
  }
  
  // Degrees of freedom
  const df = (rows - 1) * (cols - 1);
  
  // Calculate p-value using chi-square distribution approximation
  const pValue = chiSquarePValue(chi2, df);
  
  return { chi2, pValue, df };
}

// Chi-square p-value approximation using incomplete gamma function
function chiSquarePValue(x, df) {
  if (x <= 0 || df <= 0) return 1;
  return incompleteGamma(df / 2, x / 2);
}

// Regularized incomplete gamma function (lower)
function incompleteGamma(s, x) {
  if (x < 0) return 0;
  if (x === 0) return 0;
  
  let sum = 0;
  let term = 1 / s;
  sum = term;
  
  for (let n = 1; n < 200; n++) {
    term *= x / (s + n);
    sum += term;
    if (Math.abs(term) < 1e-10) break;
  }
  
  const logGammaS = logGamma(s);
  const logResult = s * Math.log(x) - x - logGammaS + Math.log(sum);
  
  // Use series expansion for small x, otherwise use asymptotic
  if (x < s + 1) {
    return Math.exp(logResult);
  } else {
    // Use complement for large x
    const lgamSer = logGamma(s);
    const f = a => {
      let sumVal = 1 / s;
      let termVal = 1 / s;
      for (let n = 1; n < 200; n++) {
        termVal *= x * n / ((s - n) * (s + n));
        sumVal += termVal;
        if (Math.abs(termVal) < 1e-10) break;
      }
      return sumVal;
    };
    const gammser = Math.exp(s * Math.log(x) - x - lgamSer) * f(s);
    return 1 - gammser;
  }
}

function logGamma(z) {
  const c = [76.18009172947146, -86.50532032941677, 24.01409824083091,
             -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
  let sum = 1.000000000190015;
  for (let i = 1; i <= 6; i++) {
    sum += c[i - 1] / (z + i);
  }
  return (z + 0.5) * Math.log(z + 5.5) - (z + 5.5) + Math.log(2.5066282746310005 * sum / z);
}

// Point-Biserial correlation implementation
function pointBiserialCorrelation(continuous, binary) {
  const n = continuous.length;
  if (n !== binary.length) return { r: 0, pValue: 1 };
  
  // Separate groups
  const group0 = [];
  const group1 = [];
  for (let i = 0; i < n; i++) {
    if (!isNaN(continuous[i]) && !isNaN(binary[i])) {
      if (binary[i] === 0) group0.push(continuous[i]);
      else group1.push(continuous[i]);
    }
  }
  
  if (group0.length === 0 || group1.length === 0) {
    return { r: 0, pValue: 1 };
  }
  
  // Calculate means
  const mean0 = group0.reduce((a, b) => a + b, 0) / group0.length;
  const mean1 = group1.reduce((a, b) => a + b, 0) / group1.length;
  const overallMean = continuous.filter(v => !isNaN(v)).reduce((a, b) => a + b, 0) / 
                      continuous.filter(v => !isNaN(v)).length;
  
  // Calculate standard deviations
  const std0 = Math.sqrt(group0.reduce((a, b) => a + Math.pow(b - mean0, 2), 0) / group0.length);
  const std1 = Math.sqrt(group1.reduce((a, b) => a + Math.pow(b - mean1, 2), 0) / group1.length);
  const allVals = [...group0, ...group1];
  const pooledStd = Math.sqrt(allVals.reduce((a, b) => a + Math.pow(b - overallMean, 2), 0) / allVals.length);
  
  if (pooledStd === 0) return { r: 0, pValue: 1 };
  
  // Calculate point-biserial correlation
  const n0 = group0.length;
  const n1 = group1.length;
  const r = ((mean1 - mean0) / pooledStd) * Math.sqrt(n0 * n1 / (n0 + n1) / (n - 1)) * Math.sqrt(n - 2) / Math.sqrt(n0 * n1 / (n0 + n1));
  
  // T-test for significance
  const t = r * Math.sqrt((n - 2) / (1 - r * r));
  const pValue = tDistPValue(Math.abs(t), n - 2);
  
  return { r: Math.max(-1, Math.min(1, r)), pValue };
}

// T-distribution p-value approximation
function tDistPValue(t, df) {
  if (df <= 0 || t < 0) return 1;
  
  // Use incomplete beta function approximation
  const x = df / (df + t * t);
  return betaIncomplete(df / 2, 0.5, x);
}

function betaIncomplete(a, b, x) {
  if (x < 0 || x > 1) return NaN;
  if (x === 0 || x === 1) return x;
  
  // Use continued fraction approximation
  const lbeta = logGamma(a) + logGamma(b) - logGamma(a + b);
  const front = Math.exp(Math.log(x) * a + Math.log(1 - x) * b - lbeta) / a;
  
  // Simple series for small x
  if (x < (a + 1) / (a + b + 2)) {
    let sum = 1;
    let term = 1;
    for (let n = 1; n < 200; n++) {
      term *= (n - b) * x / n;
      sum += term;
      if (Math.abs(term) < 1e-10) break;
    }
    return front * sum;
  } else {
    // Use complement
    return 1 - betaIncomplete(b, a, 1 - x);
  }
}

// Main execution
function main() {
  const csvPath = path.join(__dirname, 'aie323_survey_final.csv');
  const outputPath = path.join(__dirname, 'reports', 'feature_selection_results.json');
  
  // Read CSV
  const content = fs.readFileSync(csvPath, 'utf-8');
  const lines = content.split('\n').filter(line => line.trim());
  
  if (lines.length < 2) {
    console.error('CSV file is empty or has no data rows');
    return;
  }
  
  // Parse header
  const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
  
  // Parse rows
  const data = [];
  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(',').map(v => v.trim().replace(/^"|"$/g, ''));
    const row = {};
    headers.forEach((h, idx) => {
      row[h] = values[idx] || '';
    });
    data.push(row);
  }
  
  console.log(`Loaded ${data.length} records with ${headers.length} columns`);
  
  // Extract option_chosen from Open_Reason (first option number)
  function extractOption(optionString) {
    if (!optionString) return null;
    const match = optionString.match(/Option\s*(\d+)/i);
    return match ? parseInt(match[1]) : null;
  }
  
  // Get valid rows (with option_chosen)
  const validData = data.filter(d => extractOption(d.Open_Reason) !== null);
  console.log(`Valid records with Open_Reason: ${validData.length}`);
  
  // Convert option_chosen to binary for correlation (using median as threshold)
  const options = validData.map(d => extractOption(d.Open_Reason));
  const medianOption = getMedian(options);
  const binaryTarget = options.map(o => o >= medianOption ? 1 : 0);
  
  console.log(`Median option: ${medianOption}`);
  
  const results = {
    timestamp: new Date().toISOString(),
    totalRecords: data.length,
    validRecords: validData.length,
    medianThreshold: medianOption,
    chiSquareTests: [],
    pointBiserialCorrelations: [],
    significantFeatures: []
  };
  
  // Define feature types
  const categoricalFeatures = ['Age_Range', 'Cat_Breed', 'Food_Brand', 'Primary_Brand', 'Age_Demo'];
  const likertFeatures = ['Likert_Score'];
  
  // Chi-Square tests for categorical features
  console.log('\n=== Chi-Square Tests (Categorical vs Target) ===');
  
  for (const feature of categoricalFeatures) {
    const featureValues = validData.map(d => d[feature] || '');
    const uniqueValues = [...new Set(featureValues)].filter(v => v !== '');
    
    if (uniqueValues.length < 2) {
      console.log(`${feature}: Not enough unique values`);
      continue;
    }
    
    // Build contingency table
    const uniqueTargets = [...new Set(options)].sort((a, b) => a - b);
    const contingencyTable = uniqueValues.map(fv => {
      return uniqueTargets.map(tv => {
        return validData.filter((d, i) => 
          (d[feature] || '') === fv && extractOption(d.Open_Reason) === tv
        ).length;
      });
    });
    
    const testResult = chiSquareTest(contingencyTable);
    results.chiSquareTests.push({
      feature,
      chi2: testResult.chi2.toFixed(4),
      df: testResult.df,
      pValue: testResult.pValue
    });
    
    console.log(`${feature}: χ²=${testResult.chi2.toFixed(4)}, df=${testResult.df}, p=${testResult.pValue.toFixed(6)}`);
  }
  
  // Point-Biserial correlation for Likert features
  console.log('\n=== Point-Biserial Correlations (Likert vs Target) ===');
  
  for (const feature of likertFeatures) {
    const featureValues = validData.map(d => {
      const val = d[feature];
      return val !== '' && !isNaN(parseInt(val)) ? parseInt(val) : NaN;
    });
    
    // Filter out NaN values
    const validIndices = featureValues.map((v, i) => !isNaN(v) ? i : -1).filter(i => i >= 0);
    const filteredValues = validIndices.map(i => featureValues[i]);
    const filteredTarget = validIndices.map(i => binaryTarget[i]);
    
    if (filteredValues.length < 10) {
      console.log(`${feature}: Not enough valid values`);
      continue;
    }
    
    const corrResult = pointBiserialCorrelation(filteredValues, filteredTarget);
    results.pointBiserialCorrelations.push({
      feature,
      correlation: corrResult.r.toFixed(4),
      pValue: corrResult.pValue
    });
    
    console.log(`${feature}: r=${corrResult.r.toFixed(4)}, p=${corrResult.pValue.toFixed(6)}`);
  }
  
  // Combine all results and find top 10 significant (p < 0.05)
  const allResults = [
    ...results.chiSquareTests.map(r => ({ ...r, testType: 'chi-square', significant: r.pValue < 0.05 })),
    ...results.pointBiserialCorrelations.map(r => ({ ...r, testType: 'point-biserial', significant: r.pValue < 0.05 }))
  ];
  
  // Sort by p-value
  allResults.sort((a, b) => a.pValue - b.pValue);
  
  results.allFeatures = allResults;
  results.significantFeatures = allResults.filter(f => f.pValue < 0.05).slice(0, 10);
  
  console.log('\n=== Top 10 Significant Features (p < 0.05) ===');
  results.significantFeatures.forEach((f, i) => {
    const statStr = f.testType === 'chi-square' ? 
      `χ²=${f.chi2}` : `r=${f.correlation}`;
    console.log(`${i + 1}. ${f.feature}: ${statStr}, p=${f.pValue.toFixed(6)} [${f.testType}]`);
  });
  
  // Save results
  fs.writeFileSync(outputPath, JSON.stringify(results, null, 2));
  console.log(`\nResults saved to: ${outputPath}`);
}

function getMedian(arr) {
  const sorted = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

main();