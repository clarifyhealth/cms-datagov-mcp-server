# CMS Data.gov MCP Server - Testing Checklist

Comprehensive testing guide to ensure the CMS MCP server is working correctly before production use.

## Pre-Installation Checks

### Environment Verification

- [ ] Node.js version 18 or higher installed
  ```bash
  node --version
  ```

- [ ] npm version 8 or higher installed
  ```bash
  npm --version
  ```

- [ ] Internet connection active (required for CMS API)
  ```bash
  curl https://data.cms.gov/data.json | head -n 5
  ```

- [ ] Claude Desktop installed (if using with Claude)
  ```bash
  # Check application exists
  # macOS: /Applications/Claude.app
  # Windows: C:\Program Files\Claude\Claude.exe
  ```

## Installation Verification

### Build Process

- [ ] Dependencies install without errors
  ```bash
  npm install
  # Should complete without ERR! messages
  ```

- [ ] TypeScript compiles successfully
  ```bash
  npm run build
  # Should create build/ directory
  # Should show no compilation errors
  ```

- [ ] Build directory contains expected files
  ```bash
  ls build/
  # Should show: index.js, index.d.ts, index.js.map
  ```

- [ ] Global link succeeds
  ```bash
  npm link
  # Should create global symlink
  ```

- [ ] Command is globally available
  ```bash
  which cms-datagov-mcp-server  # macOS/Linux
  where cms-datagov-mcp-server  # Windows
  # Should show path to command
  ```

### Validation Script

- [ ] Validation tests pass
  ```bash
  node test-validation.mjs
  ```

  Expected output:
  ```
  ✓ CMS Catalog loads successfully
  ✓ Catalog has datasets
  ✓ Can search datasets
  ✓ Can find dataset by ID
  ✓ API endpoints extract correctly
  ✓ CSV links work
  ✓ Theme filtering works
  All tests passed!
  ```

## Claude Desktop Integration

### Configuration

- [ ] Configuration file exists
  - macOS: `~/Library/Application Support/Claude/claude_desktop_config.json`
  - Windows: `%APPDATA%\Claude\claude_desktop_config.json`
  - Linux: `~/.config/Claude/claude_desktop_config.json`

- [ ] Configuration syntax is valid JSON
  ```bash
  # Test with: cat config.json | python -m json.tool
  ```

- [ ] Server entry added correctly
  ```json
  {
    "mcpServers": {
      "cms-datagov": {
        "command": "cms-datagov-mcp-server",
        "args": [],
        "env": {}
      }
    }
  }
  ```

- [ ] Claude Desktop restarted after configuration

### Server Recognition

- [ ] Open Claude Desktop
- [ ] Look for server indicator (usually in settings or debug info)
- [ ] Server should show as "connected" or "running"

## Functional Testing in Claude Desktop

### Test 1: Search Datasets

**Prompt:**
```
Search CMS datasets for "TEAM"
```

**Expected Behavior:**
- [ ] Claude recognizes the request
- [ ] Uses `cms_search_datasets` tool
- [ ] Returns list of datasets
- [ ] Shows dataset IDs (UUIDs)
- [ ] Shows titles and descriptions
- [ ] Response time < 10 seconds

**Verify:**
- [ ] At least one TEAM-related dataset appears
- [ ] Dataset IDs are in UUID format
- [ ] Descriptions are meaningful

### Test 2: Get Dataset Details

**Prompt:**
```
Get details for dataset [UUID from test 1]
```

**Expected Behavior:**
- [ ] Claude uses `cms_get_dataset` tool
- [ ] Returns comprehensive metadata
- [ ] Shows API endpoint
- [ ] Shows CSV download URL
- [ ] Shows themes and keywords
- [ ] Response time < 5 seconds

**Verify:**
- [ ] API endpoint is valid URL
- [ ] CSV URL is valid URL
- [ ] Modified date is present
- [ ] Title matches search result

### Test 3: Query Dataset

**Prompt:**
```
Query dataset [UUID] with size=5
```

**Expected Behavior:**
- [ ] Claude uses `cms_query_dataset` tool
- [ ] Returns exactly 5 rows (or fewer if dataset is small)
- [ ] Data is in JSON format
- [ ] Column names are clear
- [ ] Response time < 30 seconds

**Verify:**
- [ ] Data structure is consistent
- [ ] Values are reasonable
- [ ] No error messages

### Test 4: Get Dataset Statistics

**Prompt:**
```
Get statistics for dataset [UUID]
```

**Expected Behavior:**
- [ ] Claude uses `cms_get_dataset_stats` tool
- [ ] Returns column information
- [ ] Shows dataset metadata
- [ ] Response time < 10 seconds

**Verify:**
- [ ] Column names listed
- [ ] Last modified date shown
- [ ] Response is informative

### Test 5: Get CSV Link

**Prompt:**
```
Get CSV link for dataset [UUID]
```

**Expected Behavior:**
- [ ] Claude uses `cms_get_csv_link` tool
- [ ] Returns valid CSV URL
- [ ] Includes usage instructions
- [ ] Response time < 5 seconds

**Verify:**
- [ ] URL starts with https://
- [ ] URL ends with .csv or similar
- [ ] URL is accessible (test in browser)

### Test 6: Multi-Step Workflow

**Prompt:**
```
Search for provider enrollment datasets, get details for the first one, and query it for 10 rows
```

**Expected Behavior:**
- [ ] Claude performs all three steps
- [ ] Uses multiple tools in sequence
- [ ] Maintains context between steps
- [ ] Total time < 60 seconds

**Verify:**
- [ ] Search returns results
- [ ] Details match selected dataset
- [ ] Query returns data from correct dataset

## Error Handling Tests

### Test 7: Invalid Dataset ID

**Prompt:**
```
Get details for dataset invalid-uuid-12345
```

**Expected Behavior:**
- [ ] Claude attempts the request
- [ ] Server returns error message
- [ ] Error is informative
- [ ] Claude explains error to user
- [ ] No server crash

### Test 8: Large Query

**Prompt:**
```
Query dataset [UUID] with size=10000
```

**Expected Behavior:**
- [ ] Server limits to 5000 rows
- [ ] Returns maximum allowed
- [ ] Suggests CSV download for larger datasets
- [ ] No timeout error

### Test 9: Non-Existent Search

**Prompt:**
```
Search CMS datasets for "xyzabc123impossible"
```

**Expected Behavior:**
- [ ] Returns empty or minimal results
- [ ] No error messages
- [ ] Claude suggests trying different search terms

## Performance Tests

### Test 10: Response Times

Test each tool and record response time:

- [ ] `cms_search_datasets`: < 5 seconds
- [ ] `cms_get_dataset`: < 3 seconds
- [ ] `cms_query_dataset` (100 rows): < 15 seconds
- [ ] `cms_get_dataset_stats`: < 5 seconds
- [ ] `cms_get_csv_link`: < 2 seconds

### Test 11: Concurrent Requests

**Prompt:**
```
Get details for dataset [UUID1] and dataset [UUID2]
```

**Expected Behavior:**
- [ ] Both requests complete
- [ ] Results are correct for each
- [ ] No interference between requests

### Test 12: Catalog Caching

**Test A - First Request:**
```
Search CMS datasets for "Medicare"
```
Record time: _____ seconds

**Test B - Second Request (< 1 hour later):**
```
Search CMS datasets for "Medicaid"
```
Record time: _____ seconds

**Verify:**
- [ ] Second request is faster (cache hit)
- [ ] Both return valid results

## Integration Testing

### Test 13: CSV Download Workflow

**Steps:**
1. [ ] Get CSV link via MCP
2. [ ] Download CSV in browser
3. [ ] Verify CSV opens in Excel/text editor
4. [ ] Check CSV has header row
5. [ ] Check CSV has data rows
6. [ ] Verify data quality

### Test 14: Athena Integration

**Steps:**
1. [ ] Get CSV link via MCP
2. [ ] Download CSV to S3 bucket
3. [ ] Create Athena EXTERNAL TABLE
4. [ ] Run test query in Athena
5. [ ] Verify results match MCP query

### Test 15: Theme Filtering

**Prompt:**
```
Search CMS datasets with theme "Medicare"
```

**Expected Behavior:**
- [ ] Returns only Medicare-themed datasets
- [ ] All results have "Medicare" in theme list
- [ ] Results are relevant

## Edge Cases

### Test 16: Empty Results

- [ ] Search with no matches returns gracefully
- [ ] Query with no results returns empty array
- [ ] Appropriate messaging to user

### Test 17: Special Characters

**Prompt:**
```
Search CMS datasets for "O'Brien & Associates"
```

**Expected Behavior:**
- [ ] Handles apostrophes correctly
- [ ] Handles ampersands correctly
- [ ] Returns relevant results or empty

### Test 18: Very Large Datasets

- [ ] Query large dataset doesn't timeout
- [ ] Server enforces 5000 row limit
- [ ] Suggests CSV download for full dataset

## Team Onboarding

### Test 19: New User Setup

Have a team member follow SETUP.md:

- [ ] Can install without assistance
- [ ] Can configure Claude Desktop
- [ ] Can run first test query
- [ ] Can find documentation
- [ ] Time to first query < 10 minutes

### Test 20: Documentation Clarity

- [ ] README.md is clear and complete
- [ ] SETUP.md has correct paths
- [ ] EXAMPLES.md workflows work as described
- [ ] No broken links or references

## Production Readiness

### Final Checklist

- [ ] All functional tests pass
- [ ] Error handling works correctly
- [ ] Performance is acceptable
- [ ] Documentation is complete
- [ ] Team members can use independently
- [ ] CSV downloads work reliably
- [ ] Athena integration tested
- [ ] Common workflows documented

### Sign-Off

**Tested by:** ___________________

**Date:** ___________________

**Environment:**
- OS: ___________________
- Node.js version: ___________________
- Claude Desktop version: ___________________

**Overall Status:**
- [ ] Ready for production use
- [ ] Needs fixes (list below)
- [ ] Needs additional testing

**Issues Found:**
```
1.
2.
3.
```

**Notes:**
```


```

## Troubleshooting Common Issues

### Issue: Server not recognized by Claude

**Steps:**
1. [ ] Verify npm link succeeded
2. [ ] Check config file path
3. [ ] Validate JSON syntax
4. [ ] Restart Claude Desktop
5. [ ] Check Claude logs

### Issue: Slow responses

**Steps:**
1. [ ] Test internet connection
2. [ ] Check CMS API status
3. [ ] Try smaller queries
4. [ ] Clear catalog cache (restart server)

### Issue: Query errors

**Steps:**
1. [ ] Verify dataset ID is correct
2. [ ] Check filter syntax
3. [ ] Reduce query size
4. [ ] Try different dataset

## Continuous Testing

### Weekly
- [ ] Test search functionality
- [ ] Verify CSV links still work
- [ ] Check catalog loads

### Monthly
- [ ] Run full test suite
- [ ] Review error logs
- [ ] Update documentation if needed

### Quarterly
- [ ] Test with new CMS datasets
- [ ] Verify Athena integration
- [ ] Update examples if API changes

---

**Testing Complete!**

Date: ___________________

All tests passed: [ ] Yes [ ] No

Ready for team use: [ ] Yes [ ] No
