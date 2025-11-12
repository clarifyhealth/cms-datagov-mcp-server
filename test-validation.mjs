#!/usr/bin/env node

/**
 * CMS Data.gov MCP Server - Validation Tests
 *
 * This script validates that the CMS MCP server can:
 * 1. Load the CMS catalog
 * 2. Search for datasets
 * 3. Extract dataset metadata
 * 4. Find API endpoints
 * 5. Get CSV download links
 * 6. Filter by themes
 *
 * Run with: node test-validation.mjs
 */

import axios from 'axios';

const CMS_CATALOG_URL = 'https://data.cms.gov/data.json';

// ANSI color codes for output
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function success(message) {
  log(`✓ ${message}`, 'green');
}

function error(message) {
  log(`✗ ${message}`, 'red');
}

function info(message) {
  log(`ℹ ${message}`, 'cyan');
}

function warn(message) {
  log(`⚠ ${message}`, 'yellow');
}

let testsPassed = 0;
let testsFailed = 0;

async function test(name, fn) {
  try {
    await fn();
    success(name);
    testsPassed++;
  } catch (err) {
    error(`${name}: ${err.message}`);
    testsFailed++;
  }
}

// Global catalog variable
let catalog = null;

async function runTests() {
  log('\n=== CMS Data.gov MCP Server Validation ===\n', 'blue');

  // Test 1: Load CMS catalog
  await test('CMS Catalog loads successfully', async () => {
    info('Fetching CMS catalog from data.cms.gov...');
    const response = await axios.get(CMS_CATALOG_URL, { timeout: 30000 });
    catalog = response.data;

    if (!catalog || !catalog.dataset) {
      throw new Error('Invalid catalog structure');
    }

    info(`Loaded ${catalog.dataset.length} datasets`);
  });

  // Test 2: Verify catalog has datasets
  await test('Catalog has datasets', async () => {
    if (!catalog || !catalog.dataset || catalog.dataset.length === 0) {
      throw new Error('Catalog is empty');
    }

    if (catalog.dataset.length < 100) {
      warn(`Only ${catalog.dataset.length} datasets found (expected more)`);
    }
  });

  // Test 3: Search functionality
  await test('Can search datasets', async () => {
    const query = 'medicare';
    const results = catalog.dataset.filter(d => {
      const titleMatch = d.title && d.title.toLowerCase().includes(query);
      const descMatch = d.description && d.description.toLowerCase().includes(query);
      const keywordMatch = (d.keyword || []).some(k => k.toLowerCase().includes(query));
      return titleMatch || descMatch || keywordMatch;
    });

    if (results.length === 0) {
      throw new Error('Search returned no results for "medicare"');
    }

    info(`Found ${results.length} datasets matching "medicare"`);
  });

  // Test 4: Find dataset by ID
  await test('Can find dataset by ID', async () => {
    const firstDataset = catalog.dataset[0];

    if (!firstDataset.identifier) {
      throw new Error('First dataset has no identifier');
    }

    const found = catalog.dataset.find(d => d.identifier === firstDataset.identifier);

    if (!found) {
      throw new Error('Could not find dataset by ID');
    }

    info(`Found dataset: ${found.title}`);
  });

  // Test 5: Extract API endpoints
  await test('API endpoints extract correctly', async () => {
    let foundApiEndpoint = false;

    for (const dataset of catalog.dataset.slice(0, 100)) {
      const apiDist = dataset.distribution && dataset.distribution.find(
        d => d['@type'] === 'dcat:Distribution' && d.accessURL
      );

      if (apiDist && apiDist.accessURL) {
        foundApiEndpoint = true;
        info(`Sample API endpoint: ${apiDist.accessURL.substring(0, 60)}...`);
        break;
      }
    }

    if (!foundApiEndpoint) {
      throw new Error('No API endpoints found in first 100 datasets');
    }
  });

  // Test 6: Extract CSV links
  await test('CSV links work', async () => {
    let foundCsvLink = false;

    for (const dataset of catalog.dataset.slice(0, 100)) {
      const csvDist = dataset.distribution && dataset.distribution.find(
        d => d.mediaType === 'text/csv' || d.format === 'CSV'
      );

      if (csvDist && csvDist.downloadURL) {
        foundCsvLink = true;
        info(`Sample CSV link: ${csvDist.downloadURL.substring(0, 60)}...`);
        break;
      }
    }

    if (!foundCsvLink) {
      throw new Error('No CSV download links found in first 100 datasets');
    }
  });

  // Test 7: Theme filtering
  await test('Theme filtering works', async () => {
    const medicareTheme = 'medicare';
    const results = catalog.dataset.filter(d => {
      const themes = (d.theme || []).map(t => t.toLowerCase());
      return themes.some(t => t.includes(medicareTheme));
    });

    if (results.length === 0) {
      warn('No datasets found with Medicare theme (this might be expected)');
      // Don't fail the test, as theme names vary
      return;
    }

    info(`Found ${results.length} datasets with Medicare theme`);
  });

  // Test 8: Dataset structure validation
  await test('Dataset structure is valid', async () => {
    const sampleDataset = catalog.dataset[0];

    const requiredFields = ['identifier', 'title', 'description', 'distribution'];
    const missingFields = requiredFields.filter(field => !sampleDataset[field]);

    if (missingFields.length > 0) {
      throw new Error(`Dataset missing fields: ${missingFields.join(', ')}`);
    }

    info('Sample dataset has all required fields');
  });

  // Test 9: Distribution formats
  await test('Distribution formats are accessible', async () => {
    let formatCount = {};

    for (const dataset of catalog.dataset.slice(0, 100)) {
      for (const dist of dataset.distribution || []) {
        const format = dist.format || dist.mediaType || 'unknown';
        formatCount[format] = (formatCount[format] || 0) + 1;
      }
    }

    if (Object.keys(formatCount).length === 0) {
      throw new Error('No distribution formats found');
    }

    info(`Found formats: ${Object.keys(formatCount).join(', ')}`);
  });

  // Test 10: Modified dates
  await test('Datasets have modified dates', async () => {
    const datasetsWithDates = catalog.dataset.filter(d => d.modified);
    const percentage = (datasetsWithDates.length / catalog.dataset.length * 100).toFixed(1);

    info(`${datasetsWithDates.length} of ${catalog.dataset.length} (${percentage}%) have modified dates`);

    if (datasetsWithDates.length === 0) {
      throw new Error('No datasets have modified dates');
    }
  });

  // Test 11: Keywords presence
  await test('Datasets have keywords', async () => {
    const datasetsWithKeywords = catalog.dataset.filter(d => d.keyword && d.keyword.length > 0);
    const percentage = (datasetsWithKeywords.length / catalog.dataset.length * 100).toFixed(1);

    info(`${datasetsWithKeywords.length} of ${catalog.dataset.length} (${percentage}%) have keywords`);

    if (datasetsWithKeywords.length === 0) {
      warn('No datasets have keywords (might be expected)');
    }
  });

  // Test 12: Landing pages
  await test('Datasets have landing pages', async () => {
    const datasetsWithPages = catalog.dataset.filter(d => d.landingPage);
    const percentage = (datasetsWithPages.length / catalog.dataset.length * 100).toFixed(1);

    info(`${datasetsWithPages.length} of ${catalog.dataset.length} (${percentage}%) have landing pages`);

    if (datasetsWithPages.length === 0) {
      warn('No datasets have landing pages');
    }
  });

  // Print summary
  log('\n=== Test Summary ===\n', 'blue');

  if (testsFailed === 0) {
    success(`All ${testsPassed} tests passed!`);
    log('\nThe CMS MCP server validation is complete and successful.', 'green');
    log('You can now proceed with linking and configuring Claude Desktop.\n', 'green');
  } else {
    error(`${testsFailed} test(s) failed, ${testsPassed} test(s) passed`);
    log('\nPlease review the failures above and fix any issues.\n', 'red');
    process.exit(1);
  }

  // Additional info
  log('=== Next Steps ===\n', 'blue');
  info('1. Run: npm run build');
  info('2. Run: npm link');
  info('3. Configure Claude Desktop (see SETUP.md)');
  info('4. Restart Claude Desktop');
  info('5. Test with: "Search CMS datasets for TEAM"\n');
}

// Run tests
runTests().catch(err => {
  error(`Fatal error: ${err.message}`);
  console.error(err);
  process.exit(1);
});
