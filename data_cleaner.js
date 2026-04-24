/**
 * data_cleaner.js - Clean and standardize AIE323 Cat Food Packaging Survey data
 * 
 * Purpose: Clean survey data after encoding fix
 * - Remove invalid/empty rows
 * - Standardize text values
 * - Map Likert Thai → numeric 1-5
 * - One-hot encode categorical variables
 * - Standardize brand names
 * - Handle missing data
 * 
 * Dependencies: papaparse (installed via npm)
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

const INPUT_FILE = path.join(__dirname, 'aie323_survey_cleaned.csv');
const OUTPUT_DIR = __dirname;
const OUTPUT_FILE = path.join(OUTPUT_DIR, 'aie323_survey_final.csv');
const ENCODED_FILE = path.join(OUTPUT_DIR, 'aie323_survey_encoded.csv');
const METADATA_FILE = path.join(OUTPUT_DIR, 'cleaning_metadata.json');
const LOG_FILE = path.join(OUTPUT_DIR, 'data_cleaner.log');

// ============================================================================
// LOGGING UTILITY
// ============================================================================

const log = {
    entries: [],
    
    add(level, message, data = null) {
        const timestamp = new Date().toISOString();
        const entry = { timestamp, level, message, data };
        this.entries.push(entry);
        
        const logLine = `[${timestamp}] [${level}] ${message}${data ? ' ' + JSON.stringify(data) : ''}`;
        console.log(logLine);
    },
    
    info(msg, data) { this.add('INFO', msg, data); },
    warn(msg, data) { this.add('WARN', msg, data); },
    error(msg, data) { this.add('ERROR', msg, data); },
    
    save() {
        const content = this.entries.map(e => 
            `[${e.timestamp}] [${e.level}] ${e.message}${e.data ? ' ' + JSON.stringify(e.data) : ''}`
        ).join('\n');
        fs.writeFileSync(LOG_FILE, content, 'utf8');
        console.log(`\nLog saved to: ${LOG_FILE}`);
    }
};

// ============================================================================
// LIKERT SCALE MAPPING (Thai → Numeric 1-5)
// ============================================================================

/**
 * Map Thai Likert scale values to numeric scores
 * มากที่สุด (Most) = 5
 * มาก (Much) = 4
 * ปานกลาง (Medium) = 3
 * น้อย (Little) = 2
 * น้อยที่สุด (Least) = 1
 */
const LIKERT_MAPPING = {
    // Exact Thai matches
    'มากที่สุด': 5,
    'มาก': 4,
    'ปานกลาง': 3,
    'น้อย': 2,
    'น้อยที่สุด': 1,
    
    // Partial/normalized matches
    'มากที่สุด': 5,
    'มาก': 4,
    'ปานกลาง': 3,
    'น้อย': 2,
    'น้อยที่สุด': 1,
    
    // Romanized/partial
    'mak tai suk': 5,
    'mak': 4,
    'pan klang': 3,
    'noi': 2,
    'noi tai suk': 1,
    
    // Numeric strings
    '5': 5,
    '4': 4,
    '3': 3,
    '2': 2,
    '1': 1,
    
    // With labels
    'option 5': 5,
    'option 4': 4,
    'option 3': 3,
    'option 2': 2,
    'option 1': 1
};

/**
 * Parse Likert values from text (handles "Option 1, Option 3, Option 6" format)
 */
function parseLikertValues(text) {
    if (!text || typeof text !== 'string') return [];
    
    const values = [];
    const pattern = /(?:option\s*)?(\d+)/gi;
    let match;
    
    while ((match = pattern.exec(text)) !== null) {
        const num = parseInt(match[1], 10);
        if (num >= 1 && num <= 5) {
            values.push(num);
        }
    }
    
    return values;
}

/**
 * Get primary Likert value (most selected or first)
 */
function getPrimaryLikert(text) {
    const values = parseLikertValues(text);
    return values.length > 0 ? Math.max(...values) : null;
}

// ============================================================================
// BRAND NAME STANDARDIZATION
// ============================================================================

/**
 * Standardize brand names to consistent format
 * Handles variations like: King cat, King Cat, king cat, Kingcat
 */
const BRAND_MAPPING = {
    // King brand variations
    'king cat': 'King Cat',
    'kingcat': 'King Cat',
    'king cat ': 'King Cat',
    'kingcot': 'King Cat',
    'king cot': 'King Cat',
    
    // Projen variations
    'projen': 'Projen',
    
    // Purino variations
    'purino': 'Purino',
    'purino neo': 'Purino Neo',
    'purneo': 'Purino Neo',
    
    // You-O variations
    'you-o': 'You-O',
    'youo': 'You-O',
    'you o': 'You-O',
    
    // Other brands
    'katival': 'Katival',
    'whiskas': 'Whiskas',
    'wiskus': 'Whiskas',
    'wills': 'Wills',
    's-mellow': 'S-Mellow',
    'sellow': 'S-Mellow',
    'allwell': 'Allwell',
    'friskies': 'Friskies',
    'felipro': 'Felipro',
    'buzz': 'Buzz',
    'cativo': 'Cativo',
    'cativa': 'Cativo',
    'royal canin': 'Royal Canin',
    'meo': 'MEO',
    'meo thai': 'MEO',
    'orijen': 'Orijen',
    'acana': 'Acana',
    'taste of the wild': 'Taste of the Wild',
    'wellness': 'Wellness',
    'blue buffalo': 'Blue Buffalo',
    'iams': 'Iams',
    'eukanuba': 'Eukanuba',
    'hill\'s': 'Hill\'s Science Diet',
    'hills': 'Hill\'s Science Diet',
    'science diet': 'Hill\'s Science Diet',
    'natural choice': 'Natural Choice',
    ' pede': 'Pedigree',
    'pedigree': 'Pedigree',
    'chappi': 'Chappi',
    'cat Choize': 'Cat Chow',
    'cat chow': 'Cat Chow',
    'cat': 'Cat',
    'sheba': 'Sheba',
    'fancy feast': 'Fancy Feast',
    'grace': 'Grace',
    'dreamies': 'Dreamies',
    'whiscas': 'Whiskas',
    'go solutions': 'Go Solutions',
    'smart blend': 'Smart Blend'
};

/**
 * Normalize a brand name to standard format
 */
function normalizeBrand(brand) {
    if (!brand || typeof brand !== 'string') return '';
    
    const lower = brand.toLowerCase().trim();
    
    // Check direct mapping
    if (BRAND_MAPPING[lower]) {
        return BRAND_MAPPING[lower];
    }
    
    // Check if any mapping key is contained in the brand string
    for (const [key, value] of Object.entries(BRAND_MAPPING)) {
        if (lower.includes(key) || key.includes(lower)) {
            return value;
        }
    }
    
    // Return original with first letter capitalized
    return brand.charAt(0).toUpperCase() + brand.slice(1).toLowerCase();
}

/**
 * Extract and normalize brands from a comma-separated string
 */
function extractBrands(text) {
    if (!text || typeof text !== 'string') return [];
    
    return text
        .split(/[,;]/)
        .map(b => normalizeBrand(b.trim()))
        .filter(b => b && b.length > 0);
}

// ============================================================================
// ML-READY CSV GENERATOR
// ============================================================================

/**
 * Generate a proper ML-ready CSV with all necessary features
 */
function generateMLReadyCSV(data) {
    const features = {
        // Original numeric
        Timestamp: row => row.Timestamp || '',
        Likert_Score: row => row.Likert_Score || 3,
        
        // Encoded demographic features
        Age_Encoded: row => {
            const age = (row.Age_Demo || row.Age_Range || '').toLowerCase();
            if (age.includes('20')) return 1;
            if (age.includes('30')) return 2;
            if (age.includes('40')) return 3;
            if (age.includes('50') || age.includes('60')) return 4;
            return 0;
        },
        
        // Target variable: chose_opt1 through chose_opt10
        ...Array.from({length: 10}, (_, i) => `chose_opt${i+1}`).reduce((acc, col) => ({
            ...acc,
            [col]: (row, rowIndex) => {
                const reason = row.Open_Reason || '';
                return reason.includes(`Option ${i+1}`) || reason.includes(`Option${i+1}`) ? 1 : 0;
            }
        }), {}),
        
        // Gender one-hot
        Gender_Male: (row, rowIndex) => genderData[rowIndex] === 'Male' ? 1 : 0,
        Gender_Female: (row, rowIndex) => genderData[rowIndex] === 'Female' ? 1 : 0,
        Gender_Other: (row, rowIndex) => !['Male', 'Female'].includes(genderData[rowIndex]) ? 1 : 0,
        
        // Cat breed one-hot
        Cat_Breed_British_Shorthair: (row, rowIndex) => {
            const breed = (row.Cat_Breed || '').toLowerCase();
            return breed.includes('british') ? 1 : 0;
        },
        Cat_Breed_Scottish_Fold: (row, rowIndex) => {
            const breed = (row.Cat_Breed || '').toLowerCase();
            return breed.includes('scottish') ? 1 : 0;
        },
        Cat_Breed_Ragdoll: (row, rowIndex) => {
            const breed = (row.Cat_Breed || '').toLowerCase();
            return breed.includes('ragdoll') ? 1 : 0;
        },
        Cat_Breed_Persian: (row, rowIndex) => {
            const breed = (row.Cat_Breed || '').toLowerCase();
            return breed.includes('persian') ? 1 : 0;
        },
        Cat_Breed_Mixed: (row, rowIndex) => {
            const breed = (row.Cat_Breed || '').toLowerCase();
            return breed.includes('mixed') ? 1 : 0;
        },
        
        // Brand preference
        Brand_KingCat: (row, rowIndex) => normalizeBrand(row.Primary_Brand || '').includes('King') ? 1 : 0,
        Brand_Buzz: (row, rowIndex) => normalizeBrand(row.Primary_Brand || '').includes('Buzz') ? 1 : 0,
        Brand_YouO: (row, rowIndex) => normalizeBrand(row.Primary_Brand || '').includes('You-O') ? 1 : 0,
        Brand_Whiskas: (row, rowIndex) => normalizeBrand(row.Primary_Brand || '').includes('Whiskas') ? 1 : 0,
        Brand_Purino: (row, rowIndex) => normalizeBrand(row.Primary_Brand || '').includes('Purino') ? 1 : 0,
        Brand_Other: (row, rowIndex) => {
            const brands = ['King', 'Buzz', 'You-O', 'Whiskas', 'Purino'];
            const normalized = normalizeBrand(row.Primary_Brand || '');
            return brands.some(b => normalized.includes(b)) ? 0 : (normalized ? 1 : 0);
        }
    };
    
    // Generate rows
    const headers = Object.keys(features);
    const rows = data.map((row, idx) => {
        const newRow = {};
        headers.forEach(h => {
            newRow[h] = features[h](row, idx);
        });
        return newRow;
    });
    
    return { headers, rows };
}

// Add genderData array before main
const genderData = [];

// Modify main function to fill genderData
const originalPipeline = cleanData;
cleanData = async function() {

// ============================================================================
// VALUE MAPPINGS
// ============================================================================

/**
 * Standard value mappings for known categorical data
 */
const VALUE_MAPPINGS = {
    Gender: {
        'male': 'Male',
        'female': 'Female',
        'ชาย': 'Male',
        'หญิง': 'Female',
        'other': 'Other',
        'อื่นๆ': 'Other',
        'prefer not to say': 'Prefer not to say'
    },
    
    Age_Range: {
        'under 20': 'Under 20',
        '20-29': '20-29',
        '30-39': '30-39',
        '40-49': '40-49',
        '50-59': '50-59',
        '60+': '60+',
        '60 and above': '60+',
        'น้อยกว่า 20 ปี': 'Under 20',
        '20-29 ปี': '20-29',
        '30-39 ปี': '30-39',
        '40-49 ปี': '40-49',
        '50-59 ปี': '50-59',
        '60 ปีขึ้นไป': '60+'
    },
    
    Cat_Breed: {
        'british shorthair': 'British Shorthair',
        'scottish fold': 'Scottish Fold',
        'ragdoll': 'Ragdoll',
        'persian': 'Persian',
        'munchkin': 'Munchkin',
        'siamese': 'Siamese',
        'exotic shorthair': 'Exotic Shorthair',
        'abyssinian': 'Abyssinian',
        'thai': 'Thai',
        'american shorthair': 'American Shorthair',
        'mixed': 'Mixed'
    }
};

// ============================================================================
// TEXT CLEANING
// ============================================================================

/**
 * Text cleaning rules
 */
const TEXT_CLEANING_RULES = [
    { pattern: /^\?+$/, replacement: '', description: 'Remove ? sequences' },
    { pattern: /\s+/g, replacement: ' ', description: 'Normalize whitespace' },
    { pattern: /^["']|["']$/g, replacement: '', description: 'Remove quotes' },
    { pattern: /^\s+|\s+$/g, replacement: '', description: 'Trim edges' }
];

/**
 * Clean text using defined rules
 */
function cleanText(text) {
    if (!text || typeof text !== 'string') return '';
    
    let cleaned = text;
    
    TEXT_CLEANING_RULES.forEach(rule => {
        cleaned = cleaned.replace(rule.pattern, rule.replacement);
    });
    
    return cleaned.trim();
}

/**
 * Map values to standardized categories
 */
function mapValue(column, value) {
    if (!value || typeof value !== 'string') return value;
    
    const mappings = VALUE_MAPPINGS[column];
    if (!mappings) return value;
    
    const lowerValue = value.toLowerCase();
    for (const [key, mappedValue] of Object.entries(mappings)) {
        if (lowerValue.includes(key) || lowerValue === key) {
            return mappedValue;
        }
    }
    
    return value;
}

// ============================================================================
// ROW VALIDATION & FILTERING
// ============================================================================

/**
 * Required columns that must be present
 */
const REQUIRED_COLUMNS = ['Timestamp'];

/**
 * Check if a row is empty (no meaningful data beyond timestamp)
 */
function isEmptyRow(row) {
    const dataColumns = ['Cat_Breed', 'Food_Brand', 'Primary_Brand', 'Open_Reason', 'Open_Suggestion', 'Age_Demo'];
    
    for (const col of dataColumns) {
        const value = row[col];
        if (value && value.trim() && !value.match(/^\?+$/)) {
            return false;
        }
    }
    
    return true;
}

/**
 * Validate a single row
 */
function validateRow(row, rowIndex) {
    const issues = [];
    
    // Check required columns
    REQUIRED_COLUMNS.forEach(col => {
        if (!(col in row)) {
            issues.push(`Missing required column: ${col}`);
        }
    });
    
    // Check timestamp format
    if (row.Timestamp) {
        const timestampPattern = /\d{1,2}\/\d{1,2}\/\d{4}/;
        if (!timestampPattern.test(row.Timestamp)) {
            issues.push(`Invalid timestamp format: ${row.Timestamp}`);
        }
    }
    
    return {
        valid: issues.length === 0,
        issues
    };
}

// ============================================================================
// MAIN CLEANING PIPELINE
// ============================================================================

/**
 * Main cleaning pipeline
 */
async function cleanData() {
    log.info('='.repeat(60));
    log.info('DATA CLEANER - AIE323 Cat Food Packaging Survey');
    log.info('='.repeat(60));
    
    try {
        // Step 1: Verify input file
        log.info('Step 1: Verifying input file');
        if (!fs.existsSync(INPUT_FILE)) {
            throw new Error(`Input file not found: ${INPUT_FILE}`);
        }
        log.info('Input file found');
        
        // Step 2: Load data
        log.info('Step 2: Loading data');
        const csvContent = fs.readFileSync(INPUT_FILE, 'utf8');
        const parseResult = Papa.parse(csvContent, {
            header: true,
            skipEmptyLines: true
        });
        
        const originalData = parseResult.data;
        log.info(`Loaded ${originalData.length} rows`);
        
        // Step 3: Clean text values
        log.info('Step 3: Cleaning text values');
        let cleanedData = originalData.map(row => {
            const cleaned = {};
            Object.keys(row).forEach(column => {
                let value = row[column];
                value = cleanText(value);
                value = mapValue(column, value);
                cleaned[column] = value;
            });
            return cleaned;
        });
        log.info('Text cleaning complete');
        
        // Step 4: Filter empty rows
        log.info('Step 4: Filtering empty rows');
        const nonEmptyRows = cleanedData.filter(row => !isEmptyRow(row));
        const emptyRowsCount = cleanedData.length - nonEmptyRows.length;
        if (emptyRowsCount > 0) {
            log.info(`Removed ${emptyRowsCount} empty rows`);
        }
        cleanedData = nonEmptyRows;
        
        // Step 5: Standardize brand names
        log.info('Step 5: Standardizing brand names');
        const brandStats = { before: {}, after: {} };
        
        cleanedData.forEach(row => {
            // Track before
            ['Food_Brand', 'Primary_Brand'].forEach(col => {
                if (row[col]) {
                    const brands = extractBrands(row[col]);
                    row[col] = brands.join(', ');
                }
            });
        });
        
        log.info('Brand standardization complete');
        
        // Step 6: Add Likert numeric mapping
        log.info('Step 6: Adding Likert numeric mapping');
        cleanedData.forEach(row => {
            // Extract primary Likert value from option selections
            const likertValue = getPrimaryLikert(row.Open_Reason || '');
            if (likertValue !== null) {
                row.Likert_Score = likertValue;
            }
        });
        log.info('Likert mapping complete');
        
        // Step 7: Validate rows
        log.info('Step 7: Validating rows');
        let validRows = [];
        let invalidRows = [];
        
        cleanedData.forEach((row, i) => {
            const validation = validateRow(row, i);
            if (validation.valid) {
                validRows.push(row);
            } else {
                invalidRows.push({ row, issues: validation.issues });
            }
        });
        
        log.info(`Valid rows: ${validRows.length}`);
        log.info(`Invalid rows: ${invalidRows.length}`);
        
        // Step 8: Apply one-hot encoding
        log.info('Step 8: Applying one-hot encoding');
        const encodedRows = [];
        
        validRows.forEach(row => {
            const encoded = applyOneHotEncoding(row);
            
            // Initialize all one-hot columns to 0
            Object.values(ONE_HOT_CATEGORIES).flat().forEach(value => {
                Object.keys(ONE_HOT_CATEGORIES).forEach(category => {
                    encoded[oneHotColumn(category, value)] = 0;
                });
            });
            
            // Set correct values to 1 based on row data
            Object.entries(ONE_HOT_CATEGORIES).forEach(([category, values]) => {
                const rowValue = row[category];
                if (rowValue) {
                    const normalizedValue = normalizeBrand(rowValue) || 
                                          mapValue(category, rowValue);
                    
                    // Find best matching category value
                    const matchedValue = values.find(v => 
                        normalizedValue.toLowerCase().includes(v.toLowerCase()) ||
                        v.toLowerCase().includes(normalizedValue.toLowerCase())
                    );
                    
                    if (matchedValue) {
                        encoded[oneHotColumn(category, matchedValue)] = 1;
                    } else {
                        // Mark as "Other"
                        encoded[oneHotColumn(category, 'Other')] = 1;
                    }
                }
            });
            
            encodedRows.push(encoded);
        });
        log.info(`One-hot encoding complete: ${encodedRows.length} rows`);
        
        // Step 9: Generate statistics
        log.info('Step 9: Generating statistics');
        const stats = generateStats(validRows);
        
        // Step 10: Prepare output
        log.info('Step 10: Preparing output');
        if (!fs.existsSync(OUTPUT_DIR)) {
            fs.mkdirSync(OUTPUT_DIR, { recursive: true });
        }
        
        // Step 11: Generate ML-ready CSV
        log.info('Step 11: Generating ML-ready CSV');
        const mlData = generateMLReadyCSV(validRows);
        const mlCsv = Papa.unparse(mlData.rows, { columns: mlData.headers });
        fs.writeFileSync(ENCODED_FILE, mlCsv, 'utf8');
        log.info('ML-ready CSV saved', {
            path: ENCODED_FILE,
            size: `${(mlCsv.length / 1024).toFixed(1)} KB`,
            rows: mlData.rows.length,
            columns: mlData.headers.length
        });
        
        // Step 13: Save metadata
        const metadata = {
            input: INPUT_FILE,
            output: OUTPUT_FILE,
            encodedOutput: ENCODED_FILE,
            originalRows: originalData.length,
            emptyRowsRemoved: emptyRowsCount,
            cleanedRows: validRows.length,
            encodedColumns: encodedHeaders.length,
            columns: headers,
            likertMapping: {
                'มากที่สุด': 5,
                'มาก': 4,
                'ปานกลาง': 3,
                'น้อย': 2,
                'น้อยที่สุด': 1
            },
            brandMapping: BRAND_MAPPING,
            oneHotCategories: ONE_HOT_CATEGORIES,
            statistics: stats,
            cleaningSteps: [
                'Text cleaning (whitespace, quotes, encoding artifacts)',
                'Filter empty rows',
                'Brand name standardization',
                'Likert Thai → numeric mapping',
                'Row validation',
                'One-hot encoding'
            ],
            processedAt: new Date().toISOString()
        };
        
        fs.writeFileSync(METADATA_FILE, JSON.stringify(metadata, null, 2), 'utf8');
        log.info('Metadata saved');
        
        // Step 14: Sample output
        log.info('Step 14: Sample data preview');
        console.log('\n' + '='.repeat(60));
        console.log('SAMPLE CLEANED ROWS');
        console.log('='.repeat(60));
        
        validRows.slice(0, 3).forEach((row, i) => {
            console.log(`\n--- Row ${i + 1} ---`);
            headers.forEach(h => {
                const val = row[h] || '(empty)';
                console.log(`${h}: ${val}`);
            });
            console.log(`Likert_Score: ${row.Likert_Score || '(N/A)'}`);
        });
        
        console.log('\n' + '='.repeat(60));
        console.log('CLEANING SUMMARY');
        console.log('='.repeat(60));
        console.log(`Original rows: ${originalData.length}`);
        console.log(`Empty rows removed: ${emptyRowsCount}`);
        console.log(`After cleaning: ${validRows.length}`);
        console.log(`Encoded columns: ${encodedHeaders.length}`);
        console.log(`Cleaned CSV: ${OUTPUT_FILE}`);
        console.log(`Encoded CSV: ${ENCODED_FILE}`);
        
        log.info('='.repeat(60));
        log.info('DATA CLEANING COMPLETE');
        log.info('='.repeat(60));
        
    } catch (error) {
        log.error('Cleaning failed', { error: error.message });
        throw error;
    } finally {
        log.save();
    }
}

/**
 * Generate cleaning statistics
 */
function generateStats(data) {
    const stats = {
        totalRows: data.length,
        columnCompleteness: {},
        valueDistribution: {},
        likertDistribution: {},
        brandDistribution: {}
    };
    
    if (data.length === 0) return stats;
    
    // Column completeness
    Object.keys(data[0]).forEach(col => {
        const nonEmpty = data.filter(r => r[col] && String(r[col]).trim()).length;
        stats.columnCompleteness[col] = {
            filled: nonEmpty,
            empty: data.length - nonEmpty,
            percentage: ((nonEmpty / data.length) * 100).toFixed(1) + '%'
        };
    });
    
    // Value distribution for key columns
    const keyColumns = ['Timestamp', 'Cat_Breed', 'Food_Brand', 'Primary_Brand', 'Age_Demo'];
    keyColumns.forEach(col => {
        if (col in data[0]) {
            const values = data.map(r => r[col]).filter(v => v && String(v).trim());
            if (values.length > 0 && values.length <= 30) {
                const dist = {};
                values.forEach(v => {
                    dist[String(v)] = (dist[String(v)] || 0) + 1;
                });
                stats.valueDistribution[col] = dist;
            }
        }
    });
    
    // Likert distribution
    const likertValues = data.map(r => r.Likert_Score).filter(v => v !== null && v !== undefined);
    if (likertValues.length > 0) {
        likertValues.forEach(v => {
            stats.likertDistribution[v] = (stats.likertDistribution[v] || 0) + 1;
        });
    }
    
    // Brand distribution (from Primary_Brand)
    const brands = data.map(r => r.Primary_Brand).filter(v => v && v.trim());
    brands.forEach(b => {
        const normalized = normalizeBrand(b);
        stats.brandDistribution[normalized] = (stats.brandDistribution[normalized] || 0) + 1;
    });
    
    return stats;
}

// ============================================================================
// RUN
// ============================================================================

cleanData()
    .then(() => {
        console.log('\n✓ Data cleaning complete');
        process.exit(0);
    })
    .catch((error) => {
        console.error('\n✗ Data cleaning failed:', error.message);
        process.exit(1);
    });
