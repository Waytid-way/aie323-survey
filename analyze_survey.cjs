const fs = require('fs');
const data = fs.readFileSync('aie323_survey_final.csv', 'utf8');
const lines = data.split('\n');

function parseCSVLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current.trim());
  return result;
}

const stats = { totalRows: 0, ageDemographics: {}, optionCounts: {}, catBreeds: {}, genderDistribution: {} };

lines.slice(1).forEach(line => {
  if (!line.trim()) return;
  stats.totalRows++;
  
  const cols = parseCSVLine(line);
  const ageDemo = cols[6] || '';  // Open_Suggestion column (contains age range like "30-39??")
  const openReason = cols[5] || '';  // Open_Reason
  const catBreed = cols[2] || '';  // Cat_Breed
  const ageRange = cols[1] || '';  // Age_Range (for gender info)
  
  // Age group detection
  if (/20/.test(ageDemo) && !/30/.test(ageDemo)) stats.ageDemographics['20-29'] = (stats.ageDemographics['20-29'] || 0) + 1;
  else if (/30/.test(ageDemo)) stats.ageDemographics['30-39'] = (stats.ageDemographics['30-39'] || 0) + 1;
  else if (/40/.test(ageDemo)) stats.ageDemographics['40-49'] = (stats.ageDemographics['40-49'] || 0) + 1;
  else if (/50/.test(ageDemo)) stats.ageDemographics['50+'] = (stats.ageDemographics['50+'] || 0) + 1;
  
  // Options
  const options = openReason.match(/Option\s*(\d+)/g) || [];
  options.forEach(opt => {
    const n = parseInt(opt.replace('Option ', ''));
    stats.optionCounts[n] = (stats.optionCounts[n] || 0) + 1;
  });
  
  // Cat breeds
  const lower = catBreed.toLowerCase();
  if (/british/i.test(lower)) stats.catBreeds['British Shorthair'] = (stats.catBreeds['British Shorthair'] || 0) + 1;
  else if (/scottish/i.test(lower)) stats.catBreeds['Scottish Fold'] = (stats.catBreeds['Scottish Fold'] || 0) + 1;
  else if (/persian/i.test(lower)) stats.catBreeds['Persian'] = (stats.catBreeds['Persian'] || 0) + 1;
  else if (/thai/i.test(lower)) stats.catBreeds['Thai'] = (stats.catBreeds['Thai'] || 0) + 1;
  else if (/ragdoll/i.test(lower)) stats.catBreeds['Ragdoll'] = (stats.catBreeds['Ragdoll'] || 0) + 1;
  else if (/exotic/i.test(lower)) stats.catBreeds['Exotic Shorthair'] = (stats.catBreeds['Exotic Shorthair'] || 0) + 1;
  else if (/siamese/i.test(lower)) stats.catBreeds['Siamese'] = (stats.catBreeds['Siamese'] || 0) + 1;
  else if (/ragdoll/i.test(lower)) stats.catBreeds['Ragdoll'] = (stats.catBreeds['Ragdoll'] || 0) + 1;
  else if (catBreed) stats.catBreeds['Other/Unknown'] = (stats.catBreeds['Other/Unknown'] || 0) + 1;
  
  // Gender from Age_Range (if non-empty and not Thai text)
  if (ageRange && !/ตัวเลข|อายุ|ปี/.test(ageRange) && ageRange.length < 30) {
    stats.genderDistribution[ageRange] = (stats.genderDistribution[ageRange] || 0) + 1;
  }
});

const topOptions = Object.entries(stats.optionCounts)
  .map(([k, v]) => ({ option: parseInt(k), count: v }))
  .sort((a, b) => b.count - a.count);

const result = {
  totalResponses: stats.totalRows,
  ageDemographics: stats.ageDemographics,
  top3Options: topOptions.slice(0, 3),
  allOptionCounts: Object.fromEntries(Object.entries(stats.optionCounts).sort((a,b) => parseInt(a[0]) - parseInt(b[0]))),
  catBreedDistribution: Object.fromEntries(Object.entries(stats.catBreeds).sort((a,b) => b[1] - a[1])),
  genderDistribution: stats.genderDistribution
};

console.log(JSON.stringify(result, null, 2));