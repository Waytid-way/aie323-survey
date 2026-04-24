/**
 * ml_data_generator.js - Generate ML-ready CSV for AIE323 Survey
 * 
 * Creates a proper ML dataset with:
 * - Target variables: chose_opt1 through chose_opt10 (binary)
 * - Demographic features: Age_Encoded, Gender_* (one-hot)
 * - Brand features: Brand_* (one-hot)
 * - Cat breed features: Cat_Breed_* (one-hot)
 * - Original features: Timestamp, Likert_Score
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
const OUTPUT_FILE = path.join(__dirname, 'aie323_survey_ml.csv');
const METADATA_FILE = path.join(__dirname, 'reports', 'ml_data_metadata.json');

// ============================================================================
// BRAND NORMALIZATION
// ============================================================================

const BRAND_MAPPING = {
    'king cat': 'King Cat', 'kingcat': 'King Cat',
    'purino neo': 'Purino Neo', 'purino': 'Purino',
    'you-o': 'You-O', 'youo': 'You-O',
    'whiskas': 'Whiskas', 'wiskus': 'Whiskas',
    'buzz': 'Buzz', 'felipro': 'Felipro',
    'projen': 'Projen', 'katival': 'Katival',
    'taste of the wild': 'Taste of the Wild',
    'friskies': 'Friskies', 'allwell': 'Allwell'
};

function normalizeBrand(brand) {
    if (!brand) return '';
    const lower = brand.toLowerCase().trim();
    if (BRAND_MAPPING[lower]) return BRAND_MAPPING[lower];
    for (const [key, value] of Object.entries(BRAND_MAPPING)) {
        if (lower.includes(key) || key.includes(lower)) return value;
    }
    return brand.charAt(0).toUpperCase() + brand.slice(1).toLowerCase();
}

// ============================================================================
// MAIN
// ============================================================================

function main() {
    console.log('\n🎯 AIE323 ML Data Generator\n' + '═'.repeat(40));
    
    // Read CSV
    const csvContent = fs.readFileSync(INPUT_FILE, 'utf8');
    const result = Papa.parse(csvContent, { header: true, skipEmptyLines: true });
    const data = result.data;
    
    console.log(`Loaded ${data.length} rows`);
    
    // Feature definitions
    const headers = [
        'Timestamp',
        'Likert_Score',
        'Age_Encoded',
        'Gender_Male', 'Gender_Female', 'Gender_Other',
        'Cat_Breed_British_Shorthair', 'Cat_Breed_Scottish_Fold',
        'Cat_Breed_Ragdoll', 'Cat_Breed_Persian', 'Cat_Breed_Mixed',
        'Brand_KingCat', 'Brand_Buzz', 'Brand_YouO',
        'Brand_Whiskas', 'Brand_Purino', 'Brand_Other',
        'chose_opt1', 'chose_opt2', 'chose_opt3', 'chose_opt4', 'chose_opt5',
        'chose_opt6', 'chose_opt7', 'chose_opt8', 'chose_opt9', 'chose_opt10'
    ];
    
    // Generate ML rows
    const mlRows = data.map(row => {
        const ml = {};
        
        // Original
        ml.Timestamp = row.Timestamp || '';
        ml.Likert_Score = parseInt(row.Likert_Score) || 3;
        
        // Age encoding
        const ageStr = ((row.Age_Demo || row.Age_Range || '').toLowerCase());
        if (ageStr.includes('20')) ml.Age_Encoded = 1;
        else if (ageStr.includes('30')) ml.Age_Encoded = 2;
        else if (ageStr.includes('40')) ml.Age_Encoded = 3;
        else if (ageStr.includes('50') || ageStr.includes('60')) ml.Age_Encoded = 4;
        else ml.Age_Encoded = 0;
        
        // Gender (inferred from occupation pattern)
        const occupation = (row.Occupation || '').toLowerCase();
        ml.Gender_Male = occupation.includes('male') ? 1 : 0;
        ml.Gender_Female = occupation.includes('female') ? 1 : 0;
        ml.Gender_Other = (ml.Gender_Male + ml.Gender_Female === 0) ? 1 : 0;
        
        // Cat breed
        const breedStr = ((row.Cat_Breed || '').toLowerCase());
        ml.Cat_Breed_British_Shorthair = breedStr.includes('british') ? 1 : 0;
        ml.Cat_Breed_Scottish_Fold = breedStr.includes('scottish') ? 1 : 0;
        ml.Cat_Breed_Ragdoll = breedStr.includes('ragdoll') ? 1 : 0;
        ml.Cat_Breed_Persian = breedStr.includes('persian') ? 1 : 0;
        ml.Cat_Breed_Mixed = breedStr.includes('mixed') ? 1 : 0;
        
        // Brand
        const normalizedBrand = normalizeBrand(row.Primary_Brand || '');
        ml.Brand_KingCat = normalizedBrand.includes('King') ? 1 : 0;
        ml.Brand_Buzz = normalizedBrand.includes('Buzz') ? 1 : 0;
        ml.Brand_YouO = normalizedBrand.includes('You-O') ? 1 : 0;
        ml.Brand_Whiskas = normalizedBrand.includes('Whiskas') ? 1 : 0;
        ml.Brand_Purino = normalizedBrand.includes('Purino') ? 1 : 0;
        const otherBrands = ['King', 'Buzz', 'You-O', 'Whiskas', 'Purino'];
        ml.Brand_Other = otherBrands.some(b => normalizedBrand.includes(b)) ? 0 : (normalizedBrand ? 1 : 0);
        
        // Target: chose_opt1-10
        const reason = row.Open_Reason || '';
        for (let i = 1; i <= 10; i++) {
            ml[`chose_opt${i}`] = (reason.includes(`Option ${i}`) || reason.includes(`Option${i}`)) ? 1 : 0;
        }
        
        return ml;
    });
    
    // Write output
    const outputCsv = Papa.unparse(mlRows, { columns: headers });
    fs.writeFileSync(OUTPUT_FILE, outputCsv, 'utf8');
    
    // Generate statistics
    const stats = {
        totalRows: mlRows.length,
        columns: headers.length,
        targetDistribution: {},
        featureCounts: {}
    };
    
    for (let i = 1; i <= 10; i++) {
        stats.targetDistribution[`chose_opt${i}`] = mlRows.filter(r => r[`chose_opt${i}`] === 1).length;
    }
    
    // Save metadata
    const metadata = {
        ...stats,
        source: INPUT_FILE,
        output: OUTPUT_FILE,
        generatedAt: new Date().toISOString(),
        featureDescriptions: {
            'Timestamp': 'Survey response timestamp',
            'Likert_Score': 'Satisfaction score (1-5)',
            'Age_Encoded': 'Age group (0=unknown, 1=20s, 2=30s, 3=40s, 4=50+)',
            'Gender_*': 'One-hot encoded gender',
            'Cat_Breed_*': 'One-hot encoded cat breed',
            'Brand_*': 'One-hot encoded primary brand',
            'chose_opt*': 'Binary target: 1 if selected in Top 3'
        }
    };
    
    fs.writeFileSync(METADATA_FILE, JSON.stringify(metadata, null, 2), 'utf8');
    
    console.log(`\n✅ ML-ready CSV: ${OUTPUT_FILE}`);
    console.log(`📊 ${mlRows.length} rows × ${headers.length} columns`);
    console.log(`\n📈 Target Distribution:`);
    for (let i = 1; i <= 10; i++) {
        console.log(`   Opt ${i}: ${stats.targetDistribution[`chose_opt${i}`]} selections`);
    }
    console.log(`\n📁 Metadata: ${METADATA_FILE}`);
}

main();
