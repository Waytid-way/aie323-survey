/**
 * visualizer.js - Generate charts and visualizations for AIE323 Cat Food Survey
 * 
 * Charts:
 * - Brand preference bar chart
 * - Age demographic pie chart
 * - Option selection bar chart
 * - Correlation heatmap
 * 
 * Dependencies: 
 * - papaparse (for CSV parsing)
 * - Node.js built-in modules (fs, path)
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import Papa from 'papaparse';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ============================================================================
// CONFIGURATION
// ============================================================================

const INPUT_FILE = path.join(__dirname, 'aie323_survey_final.csv');
const OUTPUT_DIR = path.join(__dirname, 'reports');
const OUTPUT_HTML = path.join(OUTPUT_DIR, 'visualization_report.html');

// ============================================================================
// BRAND NORMALIZATION (same as data_cleaner.js)
// ============================================================================

const BRAND_MAPPING = {
    'king cat': 'King Cat', 'kingcat': 'King Cat', 'king cot': 'King Cat',
    'purino': 'Purino', 'purino neo': 'Purino Neo',
    'you-o': 'You-O', 'youo': 'You-O',
    'katival': 'Katival', 'whiskas': 'Whiskas', 'wiskus': 'Whiskas',
    'wills': 'Wills', 's-mellow': 'S-Mellow', 'allwell': 'Allwell',
    'friskies': 'Friskies', 'felipro': 'Felipro', 'buzz': 'Buzz',
    'cativo': 'Cativo', 'cativa': 'Cativo'
};

function normalizeBrand(brand) {
    if (!brand) return 'Unknown';
    const lower = brand.toLowerCase().trim();
    return BRAND_MAPPING[lower] || brand.charAt(0).toUpperCase() + brand.slice(1).toLowerCase();
}

// ============================================================================
// DATA LOADING & PROCESSING
// ============================================================================

function loadData() {
    console.log('Loading data from:', INPUT_FILE);
    const csvContent = fs.readFileSync(INPUT_FILE, 'utf8');
    const parseResult = Papa.parse(csvContent, { header: true, skipEmptyLines: true });
    
    console.log(`Loaded ${parseResult.data.length} rows`);
    return parseResult.data;
}

function processData(data) {
    const brandCounts = {};
    const ageCounts = {};
    const optionCounts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0, 10: 0 };
    const likertCounts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    const breedCounts = {};
    
    data.forEach(row => {
        // Brand counts
        const brands = row.Primary_Brand || row.Food_Brand || '';
        if (brands) {
            brands.split(/[,;]/).forEach(b => {
                const normalized = normalizeBrand(b.trim());
                brandCounts[normalized] = (brandCounts[normalized] || 0) + 1;
            });
        }
        
        // Age counts
        const age = row.Age_Demo || row.Age_Range || '';
        if (age) {
            // Normalize age format
            let normalizedAge = age.replace(/[?]/g, '').trim();
            if (normalizedAge.match(/^\d{2}-\d{2}/)) {
                normalizedAge = normalizedAge.replace(/ปี.*$/, '').trim();
            }
            if (normalizedAge) {
                ageCounts[normalizedAge] = (ageCounts[normalizedAge] || 0) + 1;
            }
        }
        
        // Option counts (from Open_Reason column)
        const reasons = row.Open_Reason || '';
        const optionPattern = /option\s*(\d+)/gi;
        let match;
        while ((match = optionPattern.exec(reasons)) !== null) {
            const opt = parseInt(match[1], 10);
            if (opt >= 1 && opt <= 10) {
                optionCounts[opt]++;
            }
        }
        
        // Breed counts
        const breed = row.Cat_Breed || '';
        if (breed && !breed.match(/^\?+$/) && breed.trim()) {
            const normalizedBreed = breed.trim();
            breedCounts[normalizedBreed] = (breedCounts[normalizedBreed] || 0) + 1;
        }
    });
    
    // Build Age_Demo × Food_Brand cross-tabulation
    const crossTab = {};
    data.forEach(row => {
        const age = row.Age_Demo || row.Age_Range || 'Unknown';
        const normalizedAge = age.replace(/[?]/g, '').trim() || 'Unknown';
        const brand = normalizeBrand(row.Primary_Brand || row.Food_Brand || '');
        
        if (!crossTab[normalizedAge]) {
            crossTab[normalizedAge] = {};
        }
        crossTab[normalizedAge][brand] = (crossTab[normalizedAge][brand] || 0) + 1;
    });
    
    return { brandCounts, ageCounts, optionCounts, likertCounts, breedCounts, crossTab };
}

// ============================================================================
// CHART GENERATORS
// ============================================================================

function generateBarChart(data, title, xLabel, yLabel, filename) {
    const labels = Object.keys(data).filter(k => k && k !== 'Unknown');
    const values = labels.map(k => data[k]);
    const maxVal = Math.max(...values, 1);
    
    const chartId = filename.replace('.json', '');
    
    return `
    <div class="chart-container">
        <h3>${title}</h3>
        <div class="chart-wrapper">
            <canvas id="${chartId}"></canvas>
        </div>
        <div class="chart-data">
            <table>
                <thead>
                    <tr><th>${xLabel}</th><th>${yLabel}</th></tr>
                </thead>
                <tbody>
                    ${labels.map((l, i) => `<tr><td>${l}</td><td>${values[i]}</td></tr>`).join('')}
                </tbody>
            </table>
        </div>
    </div>
    `;
}

function generatePieChart(data, title) {
    const labels = Object.keys(data).filter(k => k && k !== 'Unknown');
    const values = labels.map(k => data[k]);
    const total = values.reduce((a, b) => a + b, 0);
    
    const chartId = 'agePie';
    const colors = ['#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF', '#FF9F40', '#FF6384', '#C9CBCF'];
    
    return `
    <div class="chart-container">
        <h3>${title}</h3>
        <div class="chart-wrapper pie-wrapper">
            <canvas id="${chartId}"></canvas>
        </div>
        <div class="chart-legend">
            ${labels.map((l, i) => `
                <div class="legend-item">
                    <span class="legend-color" style="background: ${colors[i % colors.length]}"></span>
                    <span class="legend-label">${l}</span>
                    <span class="legend-value">${values[i]} (${((values[i]/total)*100).toFixed(1)}%)</span>
                </div>
            `).join('')}
        </div>
    </div>
    `;
}

function generateHeatmap(correlationMatrix, labels) {
    return `
    <div class="chart-container heatmap-container">
        <h3>Correlation Heatmap</h3>
        <div class="heatmap-wrapper">
            <table class="heatmap">
                <thead>
                    <tr><th></th>${labels.map(l => `<th>${l}</th>`).join('')}</tr>
                </thead>
                <tbody>
                    ${labels.map((rowLabel, i) => `
                        <tr>
                            <th>${rowLabel}</th>
                            ${labels.map((colLabel, j) => {
                                const val = correlationMatrix[i][j];
                                const intensity = Math.abs(val);
                                const color = val > 0 ? `rgba(46, 204, 113, ${intensity})` : `rgba(231, 76, 60, ${intensity})`;
                                return `<td style="background: ${color}">${val.toFixed(2)}</td>`;
                            }).join('')}
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
        <div class="heatmap-legend">
            <span class="negative">-1.0 ← Negative</span>
            <span class="neutral">0.0</span>
            <span class="positive">Positive → +1.0</span>
        </div>
    </div>
    `;
}

// ============================================================================
// CORRELATION MATRIX CALCULATION
// ============================================================================

function calculateCorrelation(data, col1, col2) {
    const pairs = data
        .map(r => [r[col1], r[col2]])
        .filter(p => p[0] !== null && p[1] !== null && !isNaN(p[0]) && !isNaN(p[1]));
    
    if (pairs.length < 3) return 0;
    
    const n = pairs.length;
    const mean1 = pairs.reduce((a, p) => a + p[0], 0) / n;
    const mean2 = pairs.reduce((a, p) => a + p[1], 0) / n;
    
    let num = 0, denom1 = 0, denom2 = 0;
    pairs.forEach(([v1, v2]) => {
        num += (v1 - mean1) * (v2 - mean2);
        denom1 += (v1 - mean1) ** 2;
        denom2 += (v2 - mean2) ** 2;
    });
    
    const denom = Math.sqrt(denom1 * denom2);
    return denom === 0 ? 0 : num / denom;
}

function generateCorrelationMatrix(data) {
    // Create numeric encodings for correlation
    const brandEncoder = {};
    const breedEncoder = {};
    const ageEncoder = {};
    
    let brandIdx = 0;
    let breedIdx = 0;
    let ageIdx = 0;
    
    const numericData = data.map(row => {
        // Encode brand
        const brand = row.Primary_Brand || '';
        if (!brandEncoder[brand] && brand) {
            brandEncoder[brand] = ++brandIdx;
        }
        
        // Encode breed
        const breed = row.Cat_Breed || '';
        if (!breedEncoder[breed] && breed) {
            breedEncoder[breed] = ++breedIdx;
        }
        
        // Encode age
        const age = row.Age_Demo || row.Age_Range || '';
        if (!ageEncoder[age] && age) {
            ageEncoder[age] = ++ageIdx;
        }
        
        return {
            brand: brandEncoder[brand] || 0,
            breed: breedEncoder[breed] || 0,
            age: ageEncoder[age] || 0,
            likert: row.Likert_Score || 3
        };
    });
    
    const cols = ['brand', 'breed', 'age', 'likert'];
    const matrix = cols.map((_, i) => cols.map((_, j) => calculateCorrelation(numericData, cols[i], cols[j])));
    
    return { matrix, labels: ['Brand', 'Breed', 'Age', 'Likert'] };
}

// ============================================================================
// CROSS-TAB VISUALIZATION
// ============================================================================

function generateCrossTabHeatmap(crossTab) {
    // Get unique ages and brands
    const ages = Object.keys(crossTab).filter(a => a !== 'Unknown').sort();
    const allBrands = new Set();
    ages.forEach(age => {
        Object.keys(crossTab[age]).forEach(brand => {
            if (brand !== 'Unknown') allBrands.add(brand);
        });
    });
    const brands = Array.from(allBrands).slice(0, 8); // Limit to top 8 brands for readability
    
    // Find max value for color scaling
    let maxVal = 0;
    ages.forEach(age => {
        brands.forEach(brand => {
            if (crossTab[age] && crossTab[age][brand]) {
                maxVal = Math.max(maxVal, crossTab[age][brand]);
            }
        });
    });
    
    if (ages.length === 0 || brands.length === 0) {
        return '<div class="chart-container"><h3>Age × Brand Cross-tabulation</h3><p>No data available for cross-tabulation.</p></div>';
    }
    
    return `
    <div class="chart-container heatmap-container">
        <h3>📊 Age Group × Food Brand Cross-tabulation</h3>
        <p class="crosstab-description">Count of respondents by age group and primary brand preference</p>
        <div class="heatmap-wrapper crosstab-wrapper">
            <table class="heatmap crosstab">
                <thead>
                    <tr>
                        <th>Age \ Brand</th>
                        ${brands.map(b => `<th>${b}</th>`).join('')}
                        <th>Total</th>
                    </tr>
                </thead>
                <tbody>
                    ${ages.map(age => {
                        const rowTotal = brands.reduce((sum, brand) => 
                            sum + (crossTab[age] ? (crossTab[age][brand] || 0) : 0), 0);
                        return `
                        <tr>
                            <th>${age}</th>
                            ${brands.map(brand => {
                                const val = crossTab[age] ? (crossTab[age][brand] || 0) : 0;
                                const intensity = maxVal > 0 ? val / maxVal : 0;
                                const bgColor = val > 0 
                                    ? `rgba(102, 126, 234, ${0.2 + intensity * 0.8})`
                                    : '#f7fafc';
                                return `<td style="background: ${bgColor}; font-weight: ${val > 0 ? '600' : '400'}">${val > 0 ? val : '-'}</td>`;
                            }).join('')}
                            <td class="row-total">${rowTotal}</td>
                        </tr>
                        `;
                    }).join('')}
                </tbody>
                <tfoot>
                    <tr>
                        <th>Total</th>
                        ${brands.map(brand => {
                            const colTotal = ages.reduce((sum, age) => 
                                sum + (crossTab[age] ? (crossTab[age][brand] || 0) : 0), 0);
                            return `<td class="col-total">${colTotal}</td>`;
                        }).join('')}
                        <td class="grand-total">${ages.reduce((sum, age) => 
                            sum + brands.reduce((s, b) => s + (crossTab[age] ? (crossTab[age][b] || 0) : 0), 0), 0)}</td>
                    </tr>
                </tfoot>
            </table>
        </div>
        <div class="heatmap-legend">
            <span class="low">0 ← Low</span>
            <span class="neutral">Frequency</span>
            <span class="high">High → ${maxVal}</span>
        </div>
    </div>
    `;
}

// ============================================================================
// HTML REPORT GENERATOR
// ============================================================================

function generateHTMLReport(stats, correlationData) {
    const totalResponses = stats.brandCounts ? 
        Object.values(stats.brandCounts).reduce((a, b) => a + b, 0) : 0;
    
    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>AIE323 Cat Food Survey - Visualization Report</title>
    <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js"></script>
    <style>
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            padding: 20px;
        }
        .container {
            max-width: 1400px;
            margin: 0 auto;
        }
        header {
            background: white;
            border-radius: 16px;
            padding: 30px;
            margin-bottom: 30px;
            box-shadow: 0 10px 40px rgba(0,0,0,0.1);
            text-align: center;
        }
        h1 {
            color: #2d3748;
            font-size: 2rem;
            margin-bottom: 10px;
        }
        .subtitle {
            color: #718096;
            font-size: 1.1rem;
        }
        .stats-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 20px;
            margin-bottom: 30px;
        }
        .stat-card {
            background: white;
            border-radius: 12px;
            padding: 20px;
            text-align: center;
            box-shadow: 0 4px 20px rgba(0,0,0,0.08);
        }
        .stat-value {
            font-size: 2.5rem;
            font-weight: 700;
            color: #667eea;
        }
        .stat-label {
            color: #718096;
            font-size: 0.9rem;
            margin-top: 5px;
        }
        .charts-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(450px, 1fr));
            gap: 30px;
        }
        .chart-container {
            background: white;
            border-radius: 16px;
            padding: 25px;
            box-shadow: 0 10px 40px rgba(0,0,0,0.1);
        }
        .chart-container h3 {
            color: #2d3748;
            margin-bottom: 20px;
            font-size: 1.2rem;
            border-bottom: 2px solid #667eea;
            padding-bottom: 10px;
        }
        .chart-wrapper {
            position: relative;
            height: 300px;
            margin-bottom: 20px;
        }
        .pie-wrapper {
            max-width: 350px;
            margin: 0 auto;
        }
        .heatmap-container {
            grid-column: 1 / -1;
        }
        .heatmap-wrapper {
            overflow-x: auto;
        }
        .heatmap table {
            border-collapse: collapse;
            width: 100%;
        }
        .heatmap th, .heatmap td {
            padding: 12px 15px;
            text-align: center;
            font-size: 0.85rem;
            min-width: 60px;
        }
        .heatmap th {
            background: #f7fafc;
            font-weight: 600;
            color: #2d3748;
        }
        .heatmap td {
            color: #1a202c;
            font-weight: 500;
        }
        .heatmap-legend {
            display: flex;
            justify-content: center;
            gap: 30px;
            margin-top: 15px;
            font-size: 0.9rem;
        }
        .heatmap-legend .negative { color: #e74c3c; }
        .heatmap-legend .neutral { color: #95a5a6; }
        .heatmap-legend .positive { color: #2ecc71; }
        .heatmap-legend .low { color: #95a5a6; }
        .heatmap-legend .high { color: #667eea; }
        .crosstab-description {
            color: #718096;
            font-size: 0.9rem;
            margin-bottom: 15px;
            text-align: center;
        }
        .crosstab-wrapper {
            overflow-x: auto;
        }
        .heatmap.crosstab th, .heatmap.crosstab td {
            padding: 10px 12px;
            min-width: 70px;
            text-align: center;
        }
        .heatmap.crosstab th:first-child {
            text-align: left;
            min-width: 100px;
        }
        .heatmap.crosstab .row-total,
        .heatmap.crosstab .col-total {
            background: #edf2f7 !important;
            font-weight: 700;
        }
        .heatmap.crosstab .grand-total {
            background: #667eea !important;
            color: white !important;
            font-weight: 700;
        }
        .chart-legend {
            display: flex;
            flex-wrap: wrap;
            gap: 10px;
            justify-content: center;
        }
        .legend-item {
            display: flex;
            align-items: center;
            gap: 6px;
            font-size: 0.85rem;
        }
        .legend-color {
            width: 14px;
            height: 14px;
            border-radius: 3px;
        }
        .legend-value {
            color: #718096;
        }
        .chart-data {
            max-height: 200px;
            overflow-y: auto;
            margin-top: 15px;
        }
        .chart-data table {
            width: 100%;
            border-collapse: collapse;
            font-size: 0.85rem;
        }
        .chart-data th, .chart-data td {
            padding: 8px 12px;
            text-align: left;
            border-bottom: 1px solid #e2e8f0;
        }
        .chart-data th {
            background: #f7fafc;
            font-weight: 600;
        }
        footer {
            text-align: center;
            color: white;
            margin-top: 30px;
            padding: 20px;
            opacity: 0.9;
        }
        @media (max-width: 768px) {
            .charts-grid {
                grid-template-columns: 1fr;
            }
            h1 { font-size: 1.5rem; }
        }
    </style>
</head>
<body>
    <div class="container">
        <header>
            <h1>🐱 AIE323 Cat Food Packaging Survey Analysis</h1>
            <p class="subtitle">Visualization Report - Brand Preferences & Demographics</p>
        </header>
        
        <div class="stats-grid">
            <div class="stat-card">
                <div class="stat-value">${totalResponses}</div>
                <div class="stat-label">Total Responses</div>
            </div>
            <div class="stat-card">
                <div class="stat-value">${Object.keys(stats.brandCounts || {}).length}</div>
                <div class="stat-label">Brands Identified</div>
            </div>
            <div class="stat-card">
                <div class="stat-value">${Object.keys(stats.ageCounts || {}).length}</div>
                <div class="stat-label">Age Groups</div>
            </div>
            <div class="stat-card">
                <div class="stat-value">${Object.keys(stats.breedCounts || {}).length}</div>
                <div class="stat-label">Cat Breeds</div>
            </div>
        </div>
        
        <div class="charts-grid">
            <div class="chart-container">
                <h3>📊 Brand Preference Distribution</h3>
                <div class="chart-wrapper">
                    <canvas id="brandChart"></canvas>
                </div>
                <div class="chart-legend">
                    ${Object.entries(stats.brandCounts || {})
                        .filter(([k]) => k && k !== 'Unknown')
                        .sort((a, b) => b[1] - a[1])
                        .slice(0, 5)
                        .map(([k, v], i) => `
                            <div class="legend-item">
                                <span class="legend-color" style="background: ${['#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF'][i]}"></span>
                                <span class="legend-label">${k}</span>
                                <span class="legend-value">${v}</span>
                            </div>
                        `).join('')}
                </div>
            </div>
            
            <div class="chart-container">
                <h3>👥 Age Demographic Distribution</h3>
                <div class="chart-wrapper pie-wrapper">
                    <canvas id="agePie"></canvas>
                </div>
            </div>
            
            <div class="chart-container">
                <h3>📋 Option Selection Frequency</h3>
                <div class="chart-wrapper">
                    <canvas id="optionChart"></canvas>
                </div>
            </div>
            
            <div class="chart-container">
                <h3>🐈 Cat Breed Distribution</h3>
                <div class="chart-wrapper">
                    <canvas id="breedChart"></canvas>
                </div>
            </div>
            
            ${generateCrossTabHeatmap(stats.crossTab || {})}
            
            <div class="chart-container heatmap-container">
                ${generateHeatmap(correlationData.matrix, correlationData.labels)}
            </div>
        </div>
        
        <footer>
            <p>Generated by Friday Survey Analysis System</p>
            <p>${new Date().toISOString()}</p>
        </footer>
    </div>
    
    <script>
        // Chart.js default configuration
        Chart.defaults.font.family = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        Chart.defaults.color = '#718096';
        
        // Brand Chart
        const brandCtx = document.getElementById('brandChart').getContext('2d');
        const brandLabels = ${JSON.stringify(Object.keys(stats.brandCounts || {}).filter(k => k && k !== 'Unknown'))};
        const brandValues = ${JSON.stringify(Object.values(stats.brandCounts || {}).filter((_, i) => stats.brandCounts && Object.keys(stats.brandCounts)[i] && Object.keys(stats.brandCounts)[i] !== 'Unknown'))};
        
        new Chart(brandCtx, {
            type: 'bar',
            data: {
                labels: brandLabels,
                datasets: [{
                    label: 'Count',
                    data: brandValues,
                    backgroundColor: [
                        'rgba(102, 126, 234, 0.8)',
                        'rgba(118, 75, 162, 0.8)',
                        'rgba(255, 99, 132, 0.8)',
                        'rgba(54, 162, 235, 0.8)',
                        'rgba(255, 206, 86, 0.8)',
                        'rgba(75, 192, 192, 0.8)'
                    ],
                    borderRadius: 6,
                    borderSkipped: false
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    y: { beginAtZero: true, grid: { color: '#e2e8f0' } },
                    x: { grid: { display: false } }
                }
            }
        });
        
        // Age Pie Chart
        const ageCtx = document.getElementById('agePie').getContext('2d');
        const ageLabels = ${JSON.stringify(Object.keys(stats.ageCounts || {}).filter(k => k && k !== 'Unknown'))};
        const ageValues = ${JSON.stringify(Object.values(stats.ageCounts || {}).filter((_, i) => stats.ageCounts && Object.keys(stats.ageCounts)[i] && Object.keys(stats.ageCounts)[i] !== 'Unknown'))};
        
        new Chart(ageCtx, {
            type: 'doughnut',
            data: {
                labels: ageLabels,
                datasets: [{
                    data: ageValues,
                    backgroundColor: [
                        '#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF', '#FF9F40'
                    ],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                    legend: { display: false }
                }
            }
        });
        
        // Option Chart
        const optionCtx = document.getElementById('optionChart').getContext('2d');
        const optionLabels = ${JSON.stringify(Object.keys(stats.optionCounts || {}))};
        const optionValues = ${JSON.stringify(Object.values(stats.optionCounts || {}))};
        
        new Chart(optionCtx, {
            type: 'bar',
            data: {
                labels: optionLabels.map(l => 'Option ' + l),
                datasets: [{
                    label: 'Selections',
                    data: optionValues,
                    backgroundColor: 'rgba(102, 126, 234, 0.8)',
                    borderRadius: 6,
                    borderSkipped: false
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    y: { beginAtZero: true, grid: { color: '#e2e8f0' } },
                    x: { grid: { display: false } }
                }
            }
        });
        
        // Breed Chart
        const breedCtx = document.getElementById('breedChart').getContext('2d');
        const breedLabels = ${JSON.stringify(Object.keys(stats.breedCounts || {}).filter(k => k && !k.match(/^\?+$/)).slice(0, 10))};
        const breedValues = ${JSON.stringify(Object.values(stats.breedCounts || {}).filter((_, i) => {
            const keys = Object.keys(stats.breedCounts || {}).filter(k => k && !k.match(/^\?+$/));
            return i < 10;
        }))};
        
        new Chart(breedCtx, {
            type: 'bar',
            data: {
                labels: breedLabels,
                datasets: [{
                    label: 'Count',
                    data: breedValues,
                    backgroundColor: 'rgba(118, 75, 162, 0.8)',
                    borderRadius: 6,
                    borderSkipped: false
                }]
            },
            options: {
                indexAxis: 'y',
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    x: { beginAtZero: true, grid: { color: '#e2e8f0' } },
                    y: { grid: { display: false } }
                }
            }
        });
    </script>
</body>
</html>`;
}

// ============================================================================
// MAIN
// ============================================================================

function main() {
    console.log('='.repeat(60));
    console.log('VISUALIZER - AIE323 Cat Food Survey');
    console.log('='.repeat(60));
    
    try {
        // Ensure output directory exists
        if (!fs.existsSync(OUTPUT_DIR)) {
            fs.mkdirSync(OUTPUT_DIR, { recursive: true });
        }
        
        // Load and process data
        console.log('Loading data...');
        const data = loadData();
        const stats = processData(data);
        
        // Generate correlation matrix
        console.log('Calculating correlation matrix...');
        const correlationData = generateCorrelationMatrix(data);
        
        // Generate HTML report
        console.log('Generating HTML report...');
        const html = generateHTMLReport(stats, correlationData);
        fs.writeFileSync(OUTPUT_HTML, html, 'utf8');
        
        console.log('\n' + '='.repeat(60));
        console.log('VISUALIZATION SUMMARY');
        console.log('='.repeat(60));
        console.log(`Total responses: ${Object.values(stats.brandCounts).reduce((a, b) => a + b, 0)}`);
        console.log(`Brands found: ${Object.keys(stats.brandCounts).length}`);
        console.log(`Age groups: ${Object.keys(stats.ageCounts).length}`);
        console.log(`Cat breeds: ${Object.keys(stats.breedCounts).length}`);
        console.log(`\nOutput: ${OUTPUT_HTML}`);
        
        console.log('\n✓ Visualization complete');
        
    } catch (error) {
        console.error('Visualization failed:', error.message);
        process.exit(1);
    }
}

main();
