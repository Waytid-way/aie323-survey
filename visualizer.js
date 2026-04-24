/**
 * visualizer.js - Generate Beautiful Charts for AIE323 Cat Food Survey
 * 
 * Charts:
 * - Brand preference bar chart
 * - Age demographic pie chart  
 * - Option selection bar chart
 * - Cross-tab heatmap
 * 
 * Design: Modern Tailwind CSS with glass-morphism cards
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
const OUTPUT_HTML = path.join(__dirname, 'reports', 'visualization_report.html');

// ============================================================================
// BRAND NORMALIZATION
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
    return BRAND_MAPPING[lower] || (brand.charAt(0).toUpperCase() + brand.slice(1).toLowerCase());
}

// ============================================================================
// DATA LOADING & PROCESSING
// ============================================================================

function loadData() {
    console.log('📂 Loading data from:', INPUT_FILE);
    const csvContent = fs.readFileSync(INPUT_FILE, 'utf8');
    const parseResult = Papa.parse(csvContent, { header: true, skipEmptyLines: true });
    console.log(`✅ Loaded ${parseResult.data.length} rows`);
    return parseResult.data;
}

function processData(data) {
    const brandCounts = {};
    const ageCounts = {};
    const optionCounts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0, 10: 0 };
    const breedCounts = {};
    const crossTab = {};
    let topBrand = { name: 'N/A', count: 0 };

    data.forEach(row => {
        // Brand counts
        const brands = row.Primary_Brand || row.Food_Brand || '';
        if (brands) {
            brands.split(/[,;]/).forEach(b => {
                const normalized = normalizeBrand(b.trim());
                if (normalized && normalized !== 'Unknown') {
                    brandCounts[normalized] = (brandCounts[normalized] || 0) + 1;
                }
            });
        }
        
        // Age counts
        const age = row.Age_Demo || row.Age_Range || '';
        if (age) {
            let normalizedAge = age.replace(/[?]/g, '').trim();
            normalizedAge = normalizedAge.replace(/ปี.*$/, '').trim();
            if (normalizedAge && normalizedAge !== 'Unknown') {
                ageCounts[normalizedAge] = (ageCounts[normalizedAge] || 0) + 1;
            }
        }
        
        // Option counts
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
            breed.trim().split(/[,;]/).forEach(b => {
                const normalizedBreed = b.trim();
                if (normalizedBreed) {
                    breedCounts[normalizedBreed] = (breedCounts[normalizedBreed] || 0) + 1;
                }
            });
        }
        
        // Cross-tab: Age × Brand
        const rowAge = (row.Age_Demo || row.Age_Range || 'Unknown').replace(/[?]/g, '').trim() || 'Unknown';
        const rowBrand = normalizeBrand(row.Primary_Brand || row.Food_Brand || '');
        if (rowBrand !== 'Unknown' && rowAge !== 'Unknown') {
            if (!crossTab[rowAge]) crossTab[rowAge] = {};
            crossTab[rowAge][rowBrand] = (crossTab[rowAge][rowBrand] || 0) + 1;
        }
    });

    // Find top brand
    for (const [brand, count] of Object.entries(brandCounts)) {
        if (count > topBrand.count) {
            topBrand = { name: brand, count };
        }
    }

    // Sort for charts
    const sortedBrands = Object.entries(brandCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10);

    return { 
        brandCounts: Object.fromEntries(sortedBrands),
        allBrandCounts: brandCounts,
        ageCounts,
        optionCounts,
        breedCounts,
        crossTab,
        topBrand,
        totalResponses: data.length,
        uniqueBrands: Object.keys(brandCounts).length
    };
}

// ============================================================================
// CHART DATA PREPARATION
// ============================================================================

function getChartJSData(stats) {
    // Brand colors
    const brandColors = [
        '#667eea', '#f56565', '#48bb78', '#ed8936', '#9f7aea',
        '#38b2ac', '#ed64a6', '#4fd1c5', '#fc8181', '#68d391'
    ];

    return {
        brandChart: {
            labels: Object.keys(stats.brandCounts),
            data: Object.values(stats.brandCounts),
            colors: brandColors.slice(0, Object.keys(stats.brandCounts).length)
        },
        ageChart: {
            labels: Object.keys(stats.ageCounts),
            data: Object.values(stats.ageCounts),
            colors: ['#667eea', '#f56565', '#48bb78', '#ed8936', '#9f7aea', '#38b2ac']
        },
        optionChart: {
            labels: Object.keys(stats.optionCounts).map(k => `Option ${k}`),
            data: Object.values(stats.optionCounts),
            colors: brandColors.slice(0, 10)
        }
    };
}

// ============================================================================
// CROSS-TAB HTML GENERATION
// ============================================================================

function generateCrossTabHTML(crossTab) {
    // Get all unique ages and brands
    const ages = Object.keys(crossTab).sort();
    const brandSet = new Set();
    ages.forEach(age => {
        Object.keys(crossTab[age]).forEach(brand => brandSet.add(brand));
    });
    const brands = Array.from(brandSet).sort();
    
    if (ages.length === 0 || brands.length === 0) {
        return '<p class="text-slate-500">No cross-tabulation data available.</p>';
    }

    // Find max for color intensity
    let maxVal = 0;
    ages.forEach(age => {
        Object.values(crossTab[age]).forEach(v => {
            if (v > maxVal) maxVal = v;
        });
    });

    let html = `<div class="overflow-x-auto custom-scrollbar">
        <table class="w-full text-sm">
            <thead>
                <tr class="bg-slate-100">
                    <th class="px-4 py-3 text-left font-semibold text-slate-600">Age \\ Brand</th>`;
    
    brands.forEach(brand => {
        html += `<th class="px-3 py-3 text-center font-semibold text-slate-600 whitespace-nowrap">${brand}</th>`;
    });
    html += `<th class="px-4 py-3 text-center font-semibold text-slate-600 bg-slate-200">Total</th></tr></thead><tbody>`;

    ages.forEach(age => {
        let rowTotal = 0;
        html += `<tr class="border-b border-slate-100 hover:bg-indigo-50 transition-colors">
            <td class="px-4 py-3 font-medium text-slate-700">${age}</td>`;
        
        brands.forEach(brand => {
            const val = crossTab[age][brand] || 0;
            rowTotal += val;
            const intensity = maxVal > 0 ? val / maxVal : 0;
            const bgColor = val > 0 
                ? `rgba(102, 126, 234, ${0.2 + intensity * 0.8})` 
                : 'rgba(241, 245, 249, 1)';
            const textColor = intensity > 0.6 ? 'text-white' : 'text-slate-700';
            html += `<td class="px-3 py-3 text-center ${textColor} font-medium" style="background: ${bgColor}">${val || '-'}</td>`;
        });
        
        html += `<td class="px-4 py-3 text-center font-bold text-slate-800 bg-slate-100">${rowTotal}</td></tr>`;
    });

    // Total row
    html += `<tr class="bg-slate-200 font-bold">
        <td class="px-4 py-3 text-slate-800">Total</td>`;
    let grandTotal = 0;
    brands.forEach(brand => {
        let colTotal = 0;
        ages.forEach(age => {
            colTotal += crossTab[age][brand] || 0;
        });
        grandTotal += colTotal;
        html += `<td class="px-3 py-3 text-center text-slate-800">${colTotal}</td>`;
    });
    html += `<td class="px-4 py-3 text-center text-indigo-700 bg-indigo-100">${grandTotal}</td>`;
    html += `</tr></tbody></table></div>`;

    return html;
}

// ============================================================================
// HTML GENERATION
// ============================================================================

function generateHTML(stats, chartData) {
    const cd = chartData;
    
    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>AIE323 Cat Food Survey - Visualization Report</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js"></script>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    
    <script>
        tailwind.config = {
            theme: {
                extend: {
                    fontFamily: { sans: ['Inter', 'sans-serif'] },
                    colors: {
                        brand: { 50: '#f0f5ff', 100: '#e5edff', 500: '#667eea', 600: '#5a67d8', 900: '#2d3748' }
                    }
                }
            }
        }
    </script>
    <style>
        body {
            background-color: #f8fafc;
            background-image: radial-gradient(#e2e8f0 1px, transparent 1px);
            background-size: 20px 20px;
        }
        .glass-card {
            background: rgba(255, 255, 255, 0.95);
            backdrop-filter: blur(10px);
            border: 1px solid rgba(255, 255, 255, 0.2);
            box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.03);
            border-radius: 1rem;
        }
        .chart-container { position: relative; height: 320px; width: 100%; }
        .custom-scrollbar::-webkit-scrollbar { height: 8px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: #f1f5f9; border-radius: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #94a3b8; }
        .fade-in { animation: fadeIn 0.6s ease-out; }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
    </style>
</head>
<body class="text-slate-800 antialiased min-h-screen pb-12">

    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <!-- Header -->
        <header class="glass-card p-8 mb-8 text-center relative overflow-hidden fade-in">
            <div class="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500"></div>
            <h1 class="text-3xl md:text-4xl font-bold text-slate-900 mb-2 flex items-center justify-center gap-3">
                <i class="fa-solid fa-cat text-indigo-500"></i>
                Cat Food Packaging Survey
            </h1>
            <p class="text-slate-500 text-lg">AIE323 Market Research Analysis</p>
        </header>
        
        <!-- KPI Cards -->
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <div class="glass-card p-6 flex items-center gap-4 transition-all hover:-translate-y-1 hover:shadow-lg fade-in">
                <div class="w-14 h-14 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 text-2xl">
                    <i class="fa-solid fa-users"></i>
                </div>
                <div>
                    <div class="text-3xl font-bold text-slate-800">${stats.totalResponses}</div>
                    <div class="text-sm text-slate-500 font-medium">Total Responses</div>
                </div>
            </div>
            
            <div class="glass-card p-6 flex items-center gap-4 transition-all hover:-translate-y-1 hover:shadow-lg fade-in" style="animation-delay: 0.1s">
                <div class="w-14 h-14 rounded-full bg-purple-100 flex items-center justify-center text-purple-600 text-2xl">
                    <i class="fa-solid fa-tags"></i>
                </div>
                <div>
                    <div class="text-3xl font-bold text-slate-800">${stats.uniqueBrands}</div>
                    <div class="text-sm text-slate-500 font-medium">Brands Identified</div>
                </div>
            </div>
            
            <div class="glass-card p-6 flex items-center gap-4 transition-all hover:-translate-y-1 hover:shadow-lg fade-in" style="animation-delay: 0.2s">
                <div class="w-14 h-14 rounded-full bg-pink-100 flex items-center justify-center text-pink-600 text-2xl">
                    <i class="fa-solid fa-heart"></i>
                </div>
                <div>
                    <div class="text-xl font-bold text-slate-800">${stats.topBrand.name}</div>
                    <div class="text-sm text-slate-500 font-medium">Top Brand (${stats.topBrand.count})</div>
                </div>
            </div>
            
            <div class="glass-card p-6 flex items-center gap-4 transition-all hover:-translate-y-1 hover:shadow-lg fade-in" style="animation-delay: 0.3s">
                <div class="w-14 h-14 rounded-full bg-green-100 flex items-center justify-center text-green-600 text-2xl">
                    <i class="fa-solid fa-chart-pie"></i>
                </div>
                <div>
                    <div class="text-3xl font-bold text-slate-800">${Object.keys(stats.breedCounts).length}</div>
                    <div class="text-sm text-slate-500 font-medium">Cat Breeds</div>
                </div>
            </div>
        </div>
        
        <!-- Charts Grid -->
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
            <!-- Brand Preference Chart -->
            <div class="glass-card p-6 fade-in" style="animation-delay: 0.4s">
                <h2 class="text-xl font-bold text-slate-800 mb-4 flex items-center gap-2">
                    <i class="fa-solid fa-ranking-star text-indigo-500"></i>
                    Brand Preference
                </h2>
                <div class="chart-container">
                    <canvas id="brandChart"></canvas>
                </div>
            </div>
            
            <!-- Age Distribution Chart -->
            <div class="glass-card p-6 fade-in" style="animation-delay: 0.5s">
                <h2 class="text-xl font-bold text-slate-800 mb-4 flex items-center gap-2">
                    <i class="fa-solid fa-users-gear text-purple-500"></i>
                    Age Demographics
                </h2>
                <div class="chart-container">
                    <canvas id="ageChart"></canvas>
                </div>
            </div>
            
            <!-- Option Selection Chart -->
            <div class="glass-card p-6 fade-in" style="animation-delay: 0.6s">
                <h2 class="text-xl font-bold text-slate-800 mb-4 flex items-center gap-2">
                    <i class="fa-solid fa-list-check text-pink-500"></i>
                    Option Selection
                </h2>
                <div class="chart-container">
                    <canvas id="optionChart"></canvas>
                </div>
            </div>
            
            <!-- Cat Breeds Chart -->
            <div class="glass-card p-6 fade-in" style="animation-delay: 0.7s">
                <h2 class="text-xl font-bold text-slate-800 mb-4 flex items-center gap-2">
                    <i class="fa-solid fa-cat text-green-500"></i>
                    Cat Breeds
                </h2>
                <div class="chart-container">
                    <canvas id="breedChart"></canvas>
                </div>
            </div>
        </div>
        
        <!-- Cross-tab Section -->
        <div class="glass-card p-6 mb-8 fade-in" style="animation-delay: 0.8s">
            <h2 class="text-xl font-bold text-slate-800 mb-4 flex items-center gap-2">
                <i class="fa-solid fa-table-cells text-orange-500"></i>
                Age × Brand Cross-tabulation
            </h2>
            ${generateCrossTabHTML(stats.crossTab)}
        </div>
        
        <!-- Footer -->
        <footer class="text-center text-slate-500 text-sm">
            <p>Generated by Friday AI Assistant | AIE323 Cat Food Survey Analysis</p>
            <p class="mt-1">${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
        </footer>
    </div>

    <script>
        // Chart.js Initialization
        const brandCtx = document.getElementById('brandChart').getContext('2d');
        new Chart(brandCtx, {
            type: 'bar',
            data: {
                labels: ${JSON.stringify(cd.brandChart.labels)},
                datasets: [{
                    label: 'Responses',
                    data: ${JSON.stringify(cd.brandChart.data)},
                    backgroundColor: ${JSON.stringify(cd.brandChart.colors)},
                    borderRadius: 8,
                    borderSkipped: false,
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: 'rgba(0,0,0,0.8)',
                        padding: 12,
                        borderRadius: 8,
                    }
                },
                scales: {
                    y: { beginAtZero: true, grid: { color: 'rgba(0,0,0,0.05)' } },
                    x: { grid: { display: false } }
                }
            }
        });

        const ageCtx = document.getElementById('ageChart').getContext('2d');
        new Chart(ageCtx, {
            type: 'doughnut',
            data: {
                labels: ${JSON.stringify(cd.ageChart.labels)},
                datasets: [{
                    data: ${JSON.stringify(cd.ageChart.data)},
                    backgroundColor: ${JSON.stringify(cd.ageChart.colors)},
                    borderWidth: 0,
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { position: 'right', labels: { padding: 15, usePointStyle: true } }
                }
            }
        });

        const optionCtx = document.getElementById('optionChart').getContext('2d');
        new Chart(optionCtx, {
            type: 'bar',
            data: {
                labels: ${JSON.stringify(cd.optionChart.labels)},
                datasets: [{
                    label: 'Selections',
                    data: ${JSON.stringify(cd.optionChart.data)},
                    backgroundColor: 'rgba(102, 126, 234, 0.7)',
                    borderRadius: 6,
                    borderSkipped: false,
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                    y: { beginAtZero: true, grid: { color: 'rgba(0,0,0,0.05)' } },
                    x: { grid: { display: false } }
                }
            }
        });

        // Breed Chart
        const breedData = ${JSON.stringify(Object.entries(stats.breedCounts).sort((a,b) => b[1]-a[1]).slice(0, 8))};
        const breedCtx = document.getElementById('breedChart').getContext('2d');
        new Chart(breedCtx, {
            type: 'polarArea',
            data: {
                labels: breedData.map(b => b[0]),
                datasets: [{
                    data: breedData.map(b => b[1]),
                    backgroundColor: [
                        'rgba(102, 126, 234, 0.8)',
                        'rgba(245, 101, 101, 0.8)',
                        'rgba(72, 187, 120, 0.8)',
                        'rgba(237, 137, 54, 0.8)',
                        'rgba(159, 122, 234, 0.8)',
                        'rgba(56, 178, 172, 0.8)',
                        'rgba(237, 100, 166, 0.8)',
                        'rgba(79, 209, 197, 0.8)',
                    ],
                    borderWidth: 0,
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { position: 'right', labels: { padding: 10, font: { size: 10 } } } }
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
    console.log('\n🎨 AIE323 Visualization Generator\n' + '═'.repeat(40));
    
    // Load and process data
    const data = loadData();
    const stats = processData(data);
    const chartData = getChartJSData(stats);
    
    // Generate HTML
    console.log('📝 Generating HTML...');
    const html = generateHTML(stats, chartData);
    
    // Write output
    fs.writeFileSync(OUTPUT_HTML, html, 'utf8');
    console.log(`\n✅ Output: ${OUTPUT_HTML}`);
    console.log(`📊 Stats: ${stats.totalResponses} responses, ${stats.uniqueBrands} brands\n`);
}

main();
