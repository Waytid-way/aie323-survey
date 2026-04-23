/**
 * encoding_fix.js - Fix Thai text encoding for AIE323 Cat Food Packaging Survey
 * 
 * Purpose: Handle encoding issues in the survey CSV from Excel export
 * The file has Thai characters that were corrupted during Excel export
 * 
 * Analysis findings:
 * - File has 76 columns but data is sparse
 * - Position 0: Timestamp (100% filled)
 * - Positions 2-4: Some demographic data (25-69% filled)
 * - Position 20: Food brand (77% filled)
 * - Positions 72-73: Open-ended questions (88% filled)
 * - Many middle columns are empty or have encoding issues
 * 
 * Strategy: 
 * - Extract rows with valid timestamps
 * - Map only the columns that have actual data
 * - Clean and standardize the extracted data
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

const SOURCE_FILE = '/storage/emulated/0/Friday_Inbox/BU Data from Survey Cases_final(5).csv';
const OUTPUT_DIR = __dirname; // Output in the same directory as the script
const OUTPUT_FILE = path.join(OUTPUT_DIR, 'aie323_survey_cleaned.csv');
const LOG_FILE = path.join(OUTPUT_DIR, 'encoding_fix.log');

// Column mapping based on data analysis
// Only mapping columns that have actual data (>20% filled)
const COLUMN_MAPPING = {
    0: 'Timestamp',      // 100% filled
    2: 'Age_Range',      // 25% filled - contains age ranges like "?????? ???"
    3: 'Cat_Breed',      // 38% filled - cat breed info
    4: 'Food_Brand',     // 69% filled - cat food brand
    20: 'Primary_Brand', // 77% filled - primary brand used
    72: 'Open_Reason',   // 88% filled - reason for choice
    73: 'Open_Suggestion', // 88% filled - suggestions
    75: 'Age_Demo'       // 33% filled - demographic age
};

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
// DATA EXTRACTION
// ============================================================================

/**
 * Extract data from the CSV file
 */
function extractSurveyData(rawContent) {
    log.info('Extracting survey data from raw content');
    
    const lines = rawContent.split(/\r?\n/).filter(line => line.trim());
    const dataLines = lines.slice(4).filter(line => {
        const firstField = line.split(',')[0];
        return firstField && firstField.match(/\d+\/\d+\/\d{4}/);
    });
    
    log.info(`Total lines found: ${lines.length}`);
    log.info(`Data lines with timestamps: ${dataLines.length}`);
    
    // Parse all data rows
    const parsedRows = dataLines.map(line => {
        const result = Papa.parse(line + '\n', { skipEmptyLines: true });
        return result.data[0] || [];
    });
    
    // Analyze which columns have data
    const columnStats = {};
    parsedRows.forEach(row => {
        row.forEach((val, i) => {
            if (!columnStats[i]) {
                columnStats[i] = { total: 0, nonEmpty: 0, samples: [] };
            }
            columnStats[i].total++;
            if (val && val.trim() && !val.match(/^\?+$/)) {
                columnStats[i].nonEmpty++;
                if (columnStats[i].samples.length < 5) {
                    columnStats[i].samples.push(val.trim());
                }
            }
        });
    });
    
    // Find columns with significant data (>20% filled)
    const activeColumns = Object.entries(columnStats)
        .filter(([_, stats]) => stats.nonEmpty / stats.total > 0.2)
        .map(([pos, stats]) => ({
            position: parseInt(pos),
            fillRate: (stats.nonEmpty / stats.total * 100).toFixed(0),
            sample: stats.samples[0] || '(empty)'
        }))
        .sort((a, b) => b.fillRate - a.fillRate);
    
    log.info('Active columns (20%+ filled):', activeColumns);
    
    // Build output data with standardized column names
    const headers = ['Timestamp', 'Age_Range', 'Cat_Breed', 'Food_Brand', 
                     'Primary_Brand', 'Open_Reason', 'Open_Suggestion', 'Age_Demo'];
    
    const outputData = parsedRows.map(row => {
        const newRow = {};
        headers.forEach((header, i) => {
            // Map headers to actual positions
            const positions = [0, 2, 3, 4, 20, 72, 73, 75];
            const pos = positions[i];
            const value = row[pos] || '';
            newRow[header] = String(value).trim();
        });
        return newRow;
    });
    
    return {
        data: outputData,
        headers,
        columnStats
    };
}

// ============================================================================
// DATA CLEANING
// ============================================================================

/**
 * Clean individual data values
 */
function cleanValue(value) {
    if (value === null || value === undefined) return '';
    
    const strVal = String(value);
    if (!strVal || strVal === 'NA' || strVal === 'N/A') return '';
    
    return strVal
        .replace(/^\?+$/, '')      // Replace sequences of ? with empty
        .replace(/\s+/g, ' ')       // Normalize whitespace
        .replace(/^["']|["']$/g, '') // Remove quote wrappers
        .trim();
}

/**
 * Clean the extracted data
 */
function processData(data) {
    log.info('Processing and cleaning data');
    
    const cleaned = data.map(row => {
        const newRow = {};
        Object.keys(row).forEach(key => {
            newRow[key] = cleanValue(row[key]);
        });
        
        // Validate timestamp
        if (newRow.Timestamp && !newRow.Timestamp.match(/\d+\/\d+\/\d{4}/)) {
            newRow.Timestamp = '';
        }
        
        return newRow;
    }).filter(row => row.Timestamp);
    
    log.info(`After cleaning: ${cleaned.length} valid rows`);
    return cleaned;
}

// ============================================================================
// STATISTICS
// ============================================================================

/**
 * Generate data statistics
 */
function generateStats(data) {
    const stats = {
        totalResponses: data.length,
        dateRange: { min: null, max: null },
        columnFills: {}
    };
    
    const timestamps = data.map(r => r.Timestamp).filter(t => t).sort();
    if (timestamps.length > 0) {
        stats.dateRange.min = timestamps[0];
        stats.dateRange.max = timestamps[timestamps.length - 1];
    }
    
    Object.keys(data[0] || {}).forEach(col => {
        const values = data.map(r => r[col]).filter(v => v);
        stats.columnFills[col] = {
            filled: values.length,
            percentage: (values.length / data.length * 100).toFixed(1) + '%'
        };
    });
    
    return stats;
}

// ============================================================================
// MAIN PROCESSING
// ============================================================================

async function processFile() {
    log.info('='.repeat(60));
    log.info('ENCODING FIX - AIE323 Cat Food Packaging Survey');
    log.info('='.repeat(60));
    
    try {
        // Step 1: Verify source file
        log.info('Step 1: Verifying source file');
        if (!fs.existsSync(SOURCE_FILE)) {
            throw new Error(`Source file not found: ${SOURCE_FILE}`);
        }
        log.info('Source file found');
        
        // Step 2: Read file
        log.info('Step 2: Reading file');
        const buffer = fs.readFileSync(SOURCE_FILE);
        const fileStats = fs.statSync(SOURCE_FILE);
        log.info(`File size: ${(fileStats.size / 1024).toFixed(1)} KB`);
        
        // Step 3: Decode content
        log.info('Step 3: Decoding content');
        const content = buffer.toString('utf8');
        log.info('Decoded as UTF-8');
        
        // Step 4: Extract survey data
        log.info('Step 4: Extracting survey data');
        const { data, headers, columnStats } = extractSurveyData(content);
        
        // Step 5: Process and clean
        log.info('Step 5: Processing and cleaning');
        const cleanedData = processData(data);
        
        // Step 6: Generate statistics
        log.info('Step 6: Generating statistics');
        const dataStats = generateStats(cleanedData);
        
        // Step 7: Prepare output
        log.info('Step 7: Preparing output');
        if (!fs.existsSync(OUTPUT_DIR)) {
            fs.mkdirSync(OUTPUT_DIR, { recursive: true });
        }
        
        // Step 8: Save cleaned CSV
        log.info('Step 8: Saving cleaned CSV');
        const outputCsv = Papa.unparse(cleanedData, { columns: headers });
        fs.writeFileSync(OUTPUT_FILE, outputCsv, 'utf8');
        log.info('Cleaned CSV saved', { 
            path: OUTPUT_FILE, 
            size: `${(outputCsv.length / 1024).toFixed(1)} KB`,
            rows: cleanedData.length,
            columns: headers.length
        });
        
        // Step 9: Save metadata
        const metadata = {
            source: SOURCE_FILE,
            output: OUTPUT_FILE,
            encoding: 'UTF-8 (with Thai encoding limitations)',
            totalResponses: dataStats.totalResponses,
            dateRange: dataStats.dateRange,
            columns: headers,
            encodingNotes: {
                issue: 'Thai characters show as "?" due to Excel encoding limitation',
                affected: ['Column headers', 'Text responses'],
                preserved: 'Timestamps and numeric values are intact',
                recommendation: 'Re-export original Excel as UTF-8 CSV for full Thai support'
            },
            processedAt: new Date().toISOString()
        };
        
        const metadataFile = path.join(OUTPUT_DIR, 'encoding_metadata.json');
        fs.writeFileSync(metadataFile, JSON.stringify(metadata, null, 2), 'utf8');
        log.info('Metadata saved');
        
        // Step 10: Sample output
        log.info('Step 10: Sample data preview');
        console.log('\n' + '='.repeat(60));
        console.log('SAMPLE ROWS');
        console.log('='.repeat(60));
        
        cleanedData.slice(0, 5).forEach((row, i) => {
            console.log(`\n--- Row ${i + 1} ---`);
            headers.forEach(h => {
                const val = row[h] || '(empty)';
                console.log(`${h}: ${val}`);
            });
        });
        
        console.log('\n' + '='.repeat(60));
        console.log('SUMMARY');
        console.log('='.repeat(60));
        console.log(`Total responses: ${dataStats.totalResponses}`);
        console.log(`Date range: ${dataStats.dateRange.min} to ${dataStats.dateRange.max}`);
        console.log(`Output file: ${OUTPUT_FILE}`);
        
        log.info('='.repeat(60));
        log.info('ENCODING FIX COMPLETE');
        log.info('='.repeat(60));
        
    } catch (error) {
        log.error('Processing failed', { error: error.message });
        throw error;
    } finally {
        log.save();
    }
}

// ============================================================================
// RUN
// ============================================================================

processFile()
    .then(() => {
        console.log('\n✓ Encoding fix complete');
        process.exit(0);
    })
    .catch((error) => {
        console.error('\n✗ Encoding fix failed:', error.message);
        process.exit(1);
    });
